import {httpsHostnameOrigin} from '../../_utils/origin.js';
import {error} from '../../_utils/http.js';

const ORACLE_FIRST_IMAGE_HOSTS = new Set([
  'en.onepiece-cardgame.com',
  'www.onepiece-cardgame.com',
  'asia-en.onepiece-cardgame.com',
  'asia-th.onepiece-cardgame.com',
  'asia-tc.onepiece-cardgame.com',
  'asia-hk.onepiece-cardgame.com',
  'fr.onepiece-cardgame.com',
]);

const ALLOWED_IMAGE_HOSTS = new Set([
  ...ORACLE_FIRST_IMAGE_HOSTS,
  'www.unionarena-tcg.com',
  'www.gundam-gcg.com',
]);

function parseAllowedImageUrl(rawUrl) {
  if (!rawUrl || rawUrl.length > 1000) return null;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_IMAGE_HOSTS.has(host)) {
    return null;
  }
  return {url: parsed.toString(), host};
}

async function fetchViaOracle(env, targetUrl) {
  const origin = httpsHostnameOrigin(env.ORCL_MEDIA_ORIGIN);
  if (!origin) return null;
  const headers = new Headers({Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'});
  if (env.DCR_CATALOG_TOKEN) headers.set('X-DCR-Catalog-Token', env.DCR_CATALOG_TOKEN);
  const proxyUrl = `${origin}/catalog/v1/image?url=${encodeURIComponent(targetUrl)}`;
  try {
    return await fetch(proxyUrl, {
      method: 'GET',
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(14000),
    });
  } catch {
    return null;
  }
}

async function fetchDirect(targetUrl) {
  try {
    return await fetch(targetUrl, {
      method: 'GET',
      headers: {
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return null;
  }
}

export async function onRequestGet({request, env, waitUntil}) {
  const incomingUrl = new URL(request.url);
  const parsed = parseAllowedImageUrl(incomingUrl.searchParams.get('url') || '');
  if (!parsed) {
    return error('Invalid or unsupported image URL.', 400);
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(incomingUrl.toString(), {method: 'GET'});
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  let upstream = null;
  if (ORACLE_FIRST_IMAGE_HOSTS.has(parsed.host)) {
    upstream = await fetchViaOracle(env, parsed.url);
  }
  if (!upstream || (!upstream.ok && upstream.status !== 404)) {
    upstream = await fetchDirect(parsed.url);
  }
  if (!upstream) {
    return error('Upstream image fetch failed.', 502);
  }
  if (!upstream.ok) {
    return error('Image unavailable.', upstream.status === 404 ? 404 : 502);
  }

  const contentType = upstream.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('image/')) {
    return error('Upstream response is not an image.', 502);
  }

  const headers = new Headers({
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=86400, s-maxage=604800',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'X-Content-Type-Options': 'nosniff',
  });

  const response = new Response(upstream.body, {status: 200, headers});
  if (cache) {
    const cachePut = cache.put(cacheKey, response.clone());
    if (typeof waitUntil === 'function') waitUntil(cachePut);
    else await cachePut;
  }
  return response;
}
