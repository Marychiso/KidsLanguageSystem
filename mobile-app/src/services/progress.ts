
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

const CONTENT_TYPES = ['lesson', 'story', 'quiz', 'game'] as const;

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);
}

// Retrieve progress belonging to the currently signed-in learner.
export async function getMyProgress(): Promise<ProgressRecord[]> {
  const response = await apiRequest<unknown>(
    '/progress/me',
    {
      method: 'GET',
      authenticated: true,
    }
  );

  if (!Array.isArray(response)) {
    throw new Error('The server did not return a valid progress list.');
  }

  return response.map((item): ProgressRecord => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('The server returned an invalid progress record.');
    }

    const record = item as Record<string, unknown>;

    const contentType = record.contentType;
    const score = record.score === undefined ? null : record.score;

    if (
      typeof record._id !== 'string' ||
      typeof record.userId !== 'string' ||
      !CONTENT_TYPES.includes(contentType as typeof CONTENT_TYPES[number]) ||
      typeof record.contentId !== 'string' ||
      typeof record.title !== 'string' ||
      typeof record.completed !== 'boolean' ||
      (score !== null &&
        (typeof score !== 'number' || !Number.isFinite(score))) ||
      typeof record.createdAt !== 'string' ||
      typeof record.updatedAt !== 'string'
    ) {
      throw new Error('The server returned an invalid progress record.');
    }

    return {
      _id: record._id,
      userId: record.userId,
      contentType: contentType as ProgressRecord['contentType'],
      contentId: record.contentId,
      title: record.title,
      completed: record.completed,
      score: score as number | null,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  });
}

// User identity comes from the login token.
export async function completeStory(
  storyId: string | undefined
): Promise<ProgressRecord> {
  if (!isObjectId(storyId)) {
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

// Save completed lessons to MongoDB.
export async function completeLesson(
  lessonId: string,
  title: string
): Promise<ProgressRecord> {
  if (!isObjectId(lessonId)) {
    throw new Error('Invalid lesson ID.');
  }

  if (!title || !title.trim()) {
    throw new Error('Lesson title is required.');
  }

  const response = await apiRequest<{ progress?: ProgressRecord }>(
    '/progress/add',
    {
      method: 'POST',
      authenticated: true,
      body: JSON.stringify({
        contentType: 'lesson',
        contentId: lessonId,
        title: title.trim(),
        completed: true,
      }),
    }
  );

  const progress = response?.progress;

  if (
    !progress ||
    progress.contentType !== 'lesson' ||
    progress.contentId?.toLowerCase() !== lessonId.toLowerCase() ||
    progress.completed !== true
  ) {
    throw new Error(
      'The server did not confirm lesson completion. Please try again.'
    );
  }

  return progress;
}

// Save completed quizzes.
export async function completeQuiz(input: {
  quizId: string;
  title: string;
  score: number;
}): Promise<ProgressRecord> {
  if (!isObjectId(input.quizId)) {
    throw new Error('Invalid quiz ID.');
  }

  if (!input.title || !input.title.trim()) {
    throw new Error('Quiz title is required.');
  }

  if (!Number.isFinite(input.score) || input.score < 0) {
    throw new Error('The quiz score is invalid.');
  }

  const response = await apiRequest<{ progress?: ProgressRecord }>(
    '/progress/add',
    {
      method: 'POST',
      authenticated: true,
      body: JSON.stringify({
        contentType: 'quiz',
        contentId: input.quizId,
        title: input.title.trim(),
        completed: true,
        score: input.score,
      }),
    }
  );

  const progress = response?.progress;

  if (
    !progress ||
    progress.contentType !== 'quiz' ||
    progress.contentId?.toLowerCase() !== input.quizId.toLowerCase() ||
    progress.completed !== true ||
    progress.score !== input.score
  ) {
    throw new Error(
      'The server did not confirm the quiz result. Please try again.'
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

  const normalize = (value: string) => value.trim().toLowerCase();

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
    throw new Error('The server did not return the game catalogue.');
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
    !isObjectId(game._id) ||
    typeof game.title !== 'string' ||
    !game.title.trim()
  ) {
    throw new Error('This game has incomplete catalogue details.');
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
    progress.contentId?.toLowerCase() !== game._id.toLowerCase() ||
    progress.completed !== true ||
    progress.score !== input.score
  ) {
    throw new Error(
      'The server did not confirm the game result. Please try again.'
    );
  }

  return progress;
}
