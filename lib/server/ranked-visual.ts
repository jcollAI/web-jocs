import 'server-only';

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export function isRankedVisual(path: unknown): path is string {
  return typeof path === 'string' && /^\/(?:flags\/[a-z]{2}|shapes\/[a-z]{3})\.svg$/.test(path);
}

export async function readRankedVisual(path: unknown, requestUrl: URL): Promise<string | null> {
  if (!isRankedVisual(path)) return null;
  let assets: { fetch: typeof fetch } | undefined;
  try {
    const { env } = getCloudflareContext();
    assets = (env as { ASSETS?: typeof assets }).ASSETS;
  } catch {
    // Next.js running locally, not an OpenNext worker.
  }
  try {
    const svg = assets
      ? await (async () => {
          const response = await assets.fetch(new URL(path, requestUrl), { redirect: 'error' });
          return response.ok ? response.text() : null;
        })()
      : await readFile(join(process.cwd(), 'public', path), 'utf8');
    // These are bundled, allowlisted artwork assets, never user-supplied SVG.
    // Avoid trivially disclosing the country via the source's root id/name.
    return svg?.replace(/(<svg\b[^>]*?)\s+id="flag-icons-[a-z]{2}"/i, '$1') ?? null;
  } catch {
    return null;
  }
}
