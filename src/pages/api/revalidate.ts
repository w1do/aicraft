import type { APIRoute } from 'astro';
import { REVALIDATE_SECRET } from 'astro:env/server';
import { handleRevalidate, revalidateDeps } from '../../lib/server/revalidate';

export const POST: APIRoute = ({ request }) => handleRevalidate(request, revalidateDeps(REVALIDATE_SECRET));
