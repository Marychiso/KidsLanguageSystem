const path = require("node:path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

require("dotenv").config({
  path: path.join(__dirname, "..", ".env"),
});

const User = require("../models/User");

async function migrate() {
  if (!process.env.MONGO_URI) {
    throw new Error("Missing MONGO_URI");
  }

  await mongoose.connect(process.env.MONGO_URI, {
    autoIndex: false,
  });

  const users = await User.collection
    .find(
      {
        password: { $exists: true },
      },
      {
        projection: {
          _id: 1,
          password: 1,
          passwordHash: 1,
        },
      }
    )
    .toArray();

  // Check every account before changing any passwords.
  const needsReview = users.filter(
    (user) =>
      user.passwordHash !== undefined ||
      typeof user.password !== "string" ||
      user.password.length === 0 ||
      bcrypt.truncates(user.password) ||
      /^\$(2[aby]\$|argon2)/.test(user.password)
  );

  if (needsReview.length) {
    console.error(
      "No changes made. These user IDs need review:"
    );

    for (const user of needsReview) {
      console.error(String(user._id));
    }

    process.exitCode = 1;
    return;
  }

  console.log(
    `Accounts ready for password migration: ${users.length}`
  );

  // Without --apply, this script only previews the migration.
  if (!process.argv.includes("--apply")) {
    console.log(
      "Preview only. To convert passwords, run again with --apply."
    );
    return;
  }

  let migrated = 0;

  for (const user of users) {
    const passwordHash = await bcrypt.hash(
      user.password,
      12
    );

    const result = await User.collection.updateOne(
      {
        _id: user._id,
        password: user.password,
        passwordHash: { $exists: false },
      },
      {
        $set: { passwordHash },
        $unset: { password: "" },
      }
    );

    if (result.modifiedCount !== 1) {
      throw new Error("Account changed during migration");
    }

    migrated += 1;
  }

  console.log(
    `Migration complete: ${migrated} account(s). User IDs preserved.`
  );
}

migrate()
  .catch(() => {
    console.error(
      "Migration stopped. Check the database connection and stop other backend servers before retrying. Already converted accounts remain converted."
    );

    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());