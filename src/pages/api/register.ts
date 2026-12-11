import type { APIRoute } from 'astro';
import { serverApi } from '../../lib/api/server';
import { handleRegister } from '../../lib/server/proxy';

export const POST: APIRoute = ({ request }) =>
  handleRegister(request, { createClient: (attribution) => serverApi(attribution) });
