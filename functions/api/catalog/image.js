import {error} from '../../_utils/http.js';

const ALLOWED_IMAGE_HOSTS = new Set([
  'en.onepiece-cardgame.com',
  'www.onepiece-cardgame.com',
  'asia-en.onepiece-cardgame.com',
  'asia-th.onepiece-cardgame.com',
  'asia-tc.onepiece-cardgame.com',
  'asia-hk.onepiece-cardgame.com',
  'fr.onepiece-cardgame.com',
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
  if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) {
    return null;
  }
  return parsed.toString();
}

export async function onRequestGet({request, waitUntil}) {
  const incomingUrl = new URL(request.url);
  const targetUrl = parseAllowedImageUrl(incomingUrl.searchParams.get('url') || '');
  if (!targetUrl) {
    return error('Invalid or unsupported image URL.', 400);
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(incomingUrl.toString(), {method: 'GET'});
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  let upstream;
  try {
    upstream = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        'User-Agent': 'Mozilla/5.0 (compatible; DCRCardVault/1.0)',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
    });
  } catch {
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
