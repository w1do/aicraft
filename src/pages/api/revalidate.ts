import type { APIRoute } from 'astro';
import { INDEXNOW_KEY, REVALIDATE_SECRET, SITE_URL } from 'astro:env/server';
import { handleRevalidate, revalidateDeps } from '../../lib/server/revalidate';
import { absoluteUrls, submitIndexNow } from '../../lib/server/indexnow';
import { siteNoindex } from '../../lib/server/seo/noindex';

export const POST: APIRoute = ({ request }) =>
  handleRevalidate(request, {
    ...revalidateDeps(REVALIDATE_SECRET),
    notifyIndexNow: (paths) =>
      submitIndexNow(absoluteUrls(paths, SITE_URL), {
        key: INDEXNOW_KEY,
        siteUrl: SITE_URL,
        disabled: siteNoindex(),
      }).then(() => undefined),
  });
