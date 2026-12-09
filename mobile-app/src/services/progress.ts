import { apiRequest } from './api';

export type ProgressRecord = {
  _id: string;
  userId: string;
  contentType: 'lesson' | 'story' | 'quiz' | 'game';
  contentId: string;
  title: string;
  completed: boolean;
  score: number | null;
  createdAt: string;
  updatedAt: string;
};

// User identity comes from the login token.
export async function completeStory(
  storyId: string | undefined
): Promise<ProgressRecord> {
  if (!storyId || !/^[a-f0-9]{24}$/i.test(storyId)) {
    throw new Error(
      'Please go back and open this story from the Stories category page, then try again.'
    );
  }

  const response = await apiRequest<{ progress?: ProgressRecord }>(
    '/progress/add',
    {
      method: 'POST',
      authenticated: true,
      body: JSON.stringify({
        contentType: 'story',
        contentId: storyId,
        completed: true,
      }),
    }
  );

  const progress = response?.progress;

  if (
    !progress ||
    progress.contentType !== 'story' ||
    typeof progress.contentId !== 'string' ||
    progress.contentId.toLowerCase() !== storyId.toLowerCase() ||
    progress.completed !== true
  ) {
    throw new Error(
      'The server did not confirm completion. Please try again.'
    );
  }

  return progress;
}

// Scores represent earned points/stars, not percentages.
export async function completeGame(input: {
  languageCode: string;
  category: string;
  score: number;
}): Promise<ProgressRecord> {
  if (!Number.isFinite(input.score) || input.score < 0) {
    throw new Error('The game score is invalid.');
  }

  const normalize = (value: string) =>
    value.trim().toLowerCase();

  const categoryKey = (value: string) => {
    const aliases: Record<string, string> = {
      animal: 'animals',
      fruit: 'fruits',
      shape: 'shapes',
      color: 'colors',
      colour: 'colors',
      colours: 'colors',
      pinyin: 'alphabet',
    };

    return aliases[normalize(value)] || normalize(value);
  };

  const data = await apiRequest<unknown>('/games');

  if (!Array.isArray(data)) {
    throw new Error(
      'The server did not return the game catalogue.'
    );
  }

  const matches = data.filter((game) => {
    if (!game || typeof game !== 'object') return false;

    const language = game.languageId;

    return (
      language &&
      typeof language === 'object' &&
      typeof language.code === 'string' &&
      normalize(language.code) === normalize(input.languageCode) &&
      typeof game.category === 'string' &&
      categoryKey(game.category) === categoryKey(input.category)
    );
  });

  if (matches.length !== 1) {
    throw new Error(
      'This game could not be uniquely identified in the catalogue. Please try again or contact your teacher.'
    );
  }

  const game = matches[0];

  if (
    typeof game._id !== 'string' ||
    !/^[a-f0-9]{24}$/i.test(game._id) ||
    typeof game.title !== 'string' ||
    !game.title.trim()
  ) {
    throw new Error(
      'This game has incomplete catalogue details.'
    );
  }

  const response = await apiRequest<{ progress?: ProgressRecord }>(
    '/progress/add',
    {
      method: 'POST',
      authenticated: true,
      body: JSON.stringify({
        contentType: 'game',
        contentId: game._id,
        title: game.title,
        completed: true,
        score: input.score,
      }),
    }
  );

  const progress = response?.progress;

  if (
    !progress ||
    progress.contentType !== 'game' ||
    typeof progress.contentId !== 'string' ||
    progress.contentId.toLowerCase() !== game._id.toLowerCase() ||
    progress.completed !== true ||
    progress.score !== input.score
  ) {
    throw new Error(
      'The server did not confirm the game result. Please try again.'
    );
  }

  return progress;
}