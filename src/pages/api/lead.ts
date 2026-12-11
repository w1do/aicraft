import type { APIRoute } from 'astro';
import { serverApi } from '../../lib/api/server';
import { handleLead } from '../../lib/server/proxy';

export const POST: APIRoute = ({ request }) => handleLead(request, { createClient: (attribution) => serverApi(attribution) });
