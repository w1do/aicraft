import { ApiError } from '../api/errors';

export async function optionalList<T>(loader: () => Promise<T[]>): Promise<T[]> {
  try {
    return await loader();
  } catch (error) {
    if (error instanceof ApiError) return [];
    throw error;
  }
}
