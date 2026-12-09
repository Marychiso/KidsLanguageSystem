import { apiRequest } from './api';

export type StoryLanguage =
  | 'english'
  | 'french'
  | 'turkish'
  | 'spanish'
  | 'chinese'
  | 'russian';

export type StoryCategory =
  | 'alphabet'
  | 'animals'
  | 'colors'
  | 'fruits'
  | 'shapes';

export const storyRoutes = {
  english: {
    alphabet: '/cindy/alphabet-story',
    animals: '/cindy/animal-story',
    colors: '/cindy/color-story',
    fruits: '/cindy/fruit-story',
    shapes: '/cindy/shapes-story',
  },
  french: {
    alphabet: '/cindy/french-alphabet-story',
    animals: '/cindy/french-animal-story',
    colors: '/cindy/french-colors-story',
    fruits: '/cindy/french-fruit-story',
    shapes: '/cindy/french-shapes-story',
  },
  turkish: {
    alphabet: '/cindy/turkish-alphabet-story',
    animals: '/cindy/turkish-animal-story',
    colors: '/cindy/turkish-colors-story',
    fruits: '/cindy/turkish-fruit-story',
    shapes: '/cindy/turkish-shapes-story',
  },
  spanish: {
    alphabet: '/cindy/spanish-alphabet-story',
    animals: '/cindy/spanish-animal-story',
    colors: '/cindy/spanish-colors-story',
    fruits: '/cindy/spanish-fruit-story',
    shapes: '/cindy/spanish-shapes-story',
  },
  chinese: {
    alphabet: '/cindy/chinese-alphabet-story',
    animals: '/cindy/chinese-animal-story',
    colors: '/cindy/chinese-colors-story',
    fruits: '/cindy/chinese-fruit-story',
    shapes: '/cindy/chinese-shapes-story',
  },
  russian: {
    alphabet: '/cindy/russian-alphabet-story',
    animals: '/cindy/russian-animal-story',
    colors: '/cindy/russian-colors-story',
    fruits: '/cindy/russian-fruit-story',
    shapes: '/cindy/russian-shapes-story',
  },
} as const;

export type MobileStory = {
  id: string;
  title: string;
  description: string;
  level: string;
  language: StoryLanguage;
  category: StoryCategory;
  route: (typeof storyRoutes)[StoryLanguage][StoryCategory];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getLanguage(value: unknown): StoryLanguage | null {
  if (!isRecord(value)) return null;

  const aliases: Record<string, StoryLanguage> = {
    en: 'english',
    english: 'english',
    fr: 'french',
    french: 'french',
    tr: 'turkish',
    turkish: 'turkish',
    es: 'spanish',
    spanish: 'spanish',
    zh: 'chinese',
    'zh-cn': 'chinese',
    'zh-hans': 'chinese',
    chinese: 'chinese',
    mandarin: 'chinese',
    ru: 'russian',
    russian: 'russian',
  };

  const code = text(value.code).toLowerCase();
  const name = text(value.name).toLowerCase();

  return aliases[code] ?? aliases[name] ?? null;
}

function getCategory(value: unknown): StoryCategory | null {
  const aliases: Record<string, StoryCategory> = {
    alphabet: 'alphabet',
    pinyin: 'alphabet',
    animal: 'animals',
    animals: 'animals',
    color: 'colors',
    colors: 'colors',
    colour: 'colors',
    colours: 'colors',
    fruit: 'fruits',
    fruits: 'fruits',
    shape: 'shapes',
    shapes: 'shapes',
  };

  return aliases[text(value).toLowerCase()] ?? null;
}

export async function getStories(
  language: StoryLanguage
): Promise<MobileStory[]> {
  const response = await apiRequest<unknown>('/stories');

  if (!Array.isArray(response)) {
    throw new Error('The server returned an invalid story list.');
  }

  const stories: MobileStory[] = [];

  for (const record of response) {
    if (!isRecord(record)) {
      throw new Error('The server returned an invalid story record.');
    }

    const recordLanguage = getLanguage(record.languageId);

    // Only return records for the selected language.
    if (recordLanguage !== language) continue;

    const category = getCategory(record.category);
    if (!category) continue;

    const id = text(record._id);
    const title = text(record.title);

    if (!/^[a-f0-9]{24}$/i.test(id) || !title) {
      throw new Error('A story is missing its ID or title.');
    }

    stories.push({
      id,
      title,
      description: text(record.description),
      level: text(record.level) || 'Beginner',
      language,
      category,
      route: storyRoutes[language][category],
    });
  }

  return stories.sort(
    (a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id)
  );
}