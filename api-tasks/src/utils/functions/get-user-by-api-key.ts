import type { AuthenticatedUser } from '../../types/express.js';

const USERS_BY_API_KEY: Record<string, AuthenticatedUser> = {
  'valid-api-key-1': { id: '1', name: 'User 1' },
  'valid-api-key-2': { id: '2', name: 'User 2' },
  'valid-api-key-3': { id: '3', name: 'User 3' },
};

export const getUserByApiKey = (
  apiKey: string,
): AuthenticatedUser | undefined => USERS_BY_API_KEY[apiKey];
