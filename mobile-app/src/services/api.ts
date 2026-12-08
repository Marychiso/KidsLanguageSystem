import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Each developer can override this using EXPO_PUBLIC_API_URL
// in their own mobile app environment configuration.
export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  'http://192.168.1.102:5000/api'
).replace(/\/+$/, '');

const TOKEN_KEY = 'kids_language_access_token';

// Browser sessions stay in memory.
// Refreshing the browser requires signing in again.
let browserToken: string | null = null;

export type AuthUser = {
  _id: string;
  username: string;
  email: string;
  createdAt: string;
  updatedAt: string;
};

export type AuthResponse = {
  message: string;
  token: string;
  user: AuthUser;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function saveToken(token: string): Promise<void> {
  if (!token || typeof token !== 'string') {
    throw new Error('The server did not return a valid login token.');
  }

  if (Platform.OS === 'web') {
    browserToken = token;
    return;
  }

  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return browserToken;
  }

  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function clearToken(): Promise<void> {
  if (Platform.OS === 'web') {
    browserToken = null;
    return;
  }

  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

type ApiRequestOptions = Omit<RequestInit, 'signal'> & {
  authenticated?: boolean;
};

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  // Requests must stay within our configured backend.
  if (!path.startsWith('/') || path.startsWith('//')) {
    throw new Error('API paths must begin with a single "/".');
  }

  const { authenticated = false, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers);

  headers.set('Accept', 'application/json');

  if (
    typeof requestOptions.body === 'string' &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  let requestToken: string | null = null;

  if (authenticated) {
    requestToken = await getToken();

    if (!requestToken) {
      throw new ApiError('Please sign in to continue.', 401);
    }

    headers.set('Authorization', `Bearer ${requestToken}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestOptions,
      headers,
      signal: controller.signal,
    });

    const responseText = await response.text();
    let data: unknown = null;

    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new ApiError(
          'The server returned an unexpected response.',
          response.status
        );
      }
    }

    if (!response.ok) {
      // Avoid clearing a newer login because an older request failed.
      if (
        response.status === 401 &&
        authenticated &&
        (await getToken()) === requestToken
      ) {
        await clearToken();
      }

      const serverMessage =
        data !== null &&
        typeof data === 'object' &&
        'message' in data &&
        typeof data.message === 'string'
          ? data.message
          : `Request failed (${response.status}). Please try again.`;

      throw new ApiError(serverMessage, response.status);
    }

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (controller.signal.aborted) {
      throw new ApiError(
        'The server took too long to respond. Please try again.',
        0
      );
    }

    throw new ApiError(
      'Could not reach the server. Check your connection and make sure the backend is running.',
      0
    );
  } finally {
    clearTimeout(timeout);
  }
}