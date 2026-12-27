import type { AuthenticatedUser } from '../../types/express.js';

export const UserIdCollection = {
  USER1: '01a2b8e6-a00a-762f-bbeb-873fdfcc611b',
  USER2: '01a2b8e6-a00c-7723-8074-1f62d5dfd81b',
  USER3: '01a2b8e6-a00c-7723-8074-21bb02c9d540',
};

const USERS_BY_API_KEY: Record<string, AuthenticatedUser> = {
  'valid-api-key-1': { id: UserIdCollection.USER1, name: 'User 1' },
  'valid-api-key-2': { id: UserIdCollection.USER2, name: 'User 2' },
  'valid-api-key-3': { id: UserIdCollection.USER3, name: 'User 3' },
};

export const getUserByApiKey = (
  apiKey: string,
): AuthenticatedUser | undefined => USERS_BY_API_KEY[apiKey];
