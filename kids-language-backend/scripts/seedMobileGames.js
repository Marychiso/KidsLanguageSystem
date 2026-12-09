const path = require("node:path");
const mongoose = require("mongoose");

require("dotenv").config({
  path: path.join(__dirname, "..", ".env")
});

const Language = require("../models/Language");
const Game = require("../models/GameModel");

const APPLY = process.argv.includes("--apply");

const languages = [
  { name: "English", code: "EN", prefix: "" },
  { name: "French", code: "FR", prefix: "french-" },
  { name: "Turkish", code: "TR", prefix: "turkish-" },
  { name: "Spanish", code: "ES", prefix: "spanish-" },
  { name: "Chinese", code: "ZH", prefix: "chinese-" },
  { name: "Russian", code: "RU", prefix: "russian-" }
];

const categories = [
  { category: "Alphabet", file: "alphabet", title: "Alphabet Game" },
  { category: "Animals", file: "animal", title: "Animal Game" },
  { category: "Colors", file: "colors", title: "Colors Game" },
  { category: "Fruits", file: "fruit", title: "Fruit Game" },
  { category: "Shapes", file: "shapes", title: "Shapes Game" }
];

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeCategory(value) {
  const aliases = {
    alphabet: "alphabet",
    pinyin: "alphabet",
    animal: "animals",
    animals: "animals",
    color: "colors",
    colors: "colors",
    colour: "colors",
    colours: "colors",
    fruit: "fruits",
    fruits: "fruits",
    shape: "shapes",
    shapes: "shapes"
  };

  return aliases[normalize(value)] || normalize(value);
}

function matchesLanguage(record, target) {
  const name = normalize(record.name);
  const code = normalize(record.code);

  if (target.code === "ZH") {
    return (
      ["chinese", "mandarin", "mandarin chinese"].includes(name) ||
      ["zh", "zh-cn", "zh-hans"].includes(code)
    );
  }

  return (
    name === normalize(target.name) ||
    code === normalize(target.code)
  );
}

async function main() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from the backend .env file.");
  }

  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 15000
  });

  const existingLanguages = await Language.find().lean();
  const existingGames = await Game.find().lean();

  // Validate all languages and categories before writing anything.
  const plan = languages.map((target) => {
    const matches = existingLanguages.filter((record) =>
      matchesLanguage(record, target)
    );

    if (matches.length !== 1) {
      throw new Error(
        `Expected one language record for ${target.name}, ` +
        `but found ${matches.length}. No games have been added.`
      );
    }

    const language = matches[0];

    const missingCategories = categories.filter((item) => {
      const matchingGames = existingGames.filter(
        (game) =>
          String(game.languageId) === String(language._id) &&
          normalizeCategory(game.category) ===
            normalizeCategory(item.category)
      );

      if (matchingGames.length > 1) {
        throw new Error(
          `Multiple games match ${target.name}/${item.category}. ` +
          "Review them before seeding. No games have been added."
        );
      }

      return matchingGames.length === 0;
    });

    return { target, language, missingCategories };
  });

  console.log("\nPlanned additions:");

  let total = 0;

  for (const item of plan) {
    total += item.missingCategories.length;

    console.log(
      `${item.target.name}: ` +
      `${item.missingCategories.length} new game record(s)`
    );
  }

  console.log(`\nTotal: ${total} new game record(s).`);

  if (!APPLY) {
    console.log("\nPreview only. No database records were changed.");
    console.log("To apply: node scripts/seedMobileGames.js --apply");
    return;
  }

  let added = 0;

  for (const item of plan) {
    for (const category of item.missingCategories) {
      // Recheck so a later rerun can resume after a partial failure.
      const currentGames = await Game.find({
        languageId: item.language._id
      }).lean();

      const alreadyExists = currentGames.some(
        (game) =>
          normalizeCategory(game.category) ===
          normalizeCategory(category.category)
      );

      if (alreadyExists) continue;

      const title =
        item.target.code === "ZH" && category.category === "Alphabet"
          ? "Pinyin Game"
          : category.title;

      await Game.create({
        title,
        level: "Beginner",
        languageId: item.language._id,
        category: category.category,
        page: `/cindy/${item.target.prefix}${category.file}-game`,
        description:
          `Practice ${category.category.toLowerCase()} ` +
          `in ${item.target.name}.`
      });

      added += 1;
      console.log(`Added: ${item.target.name} - ${title}`);
    }
  }

  console.log(`\nFinished. Added ${added} game record(s).`);
  console.log("Existing records and IDs were preserved.");
}

main()
  .catch((error) => {
    console.error(
      "\nScript failed:",
      error instanceof Error
        ? error.message.replace(
            /mongodb(?:\+srv)?:\/\/\S+/gi,
            "[hidden]"
          )
        : "Unknown error"
    );

    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });