import {httpsHostnameOrigin} from '../../_utils/origin.js';
import {error} from '../../_utils/http.js';

const ALLOWED_ROOTS = new Set(['health', 'games', 'sets', 'filters', 'cards', 'card']);
const EDGE_CACHE_VERSION = 'v11';

export async function onRequestGet({request, env, params, waitUntil}) {
  const origin = httpsHostnameOrigin(env.ORCL_MEDIA_ORIGIN);
  if (!origin) return error('Catalog origin is not configured.', 503);

  const segments = Array.isArray(params.path) ? params.path : (params.path ? [params.path] : []);
  if (!segments.length || !ALLOWED_ROOTS.has(segments[0])) {
    return error('Catalog endpoint not found.', 404);
  }

  const incomingUrl = new URL(request.url);
  const upstreamParams = new URLSearchParams(incomingUrl.search);
  upstreamParams.delete('_v');
  const upstreamQuery = upstreamParams.toString();
  const upstreamPath = `/catalog/v1/${segments.map(encodeURIComponent).join('/')}${upstreamQuery ? `?${upstreamQuery}` : ''}`;
  const upstreamUrl = `${origin}${upstreamPath}`;

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheUrl = new URL(incomingUrl.toString());
  cacheUrl.searchParams.delete('_v');
  cacheUrl.searchParams.set('_cv', EDGE_CACHE_VERSION);
  const cacheKey = new Request(cacheUrl.toString(), {method: 'GET'});
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  const headers = new Headers({Accept: 'application/json'});
  if (env.DCR_CATALOG_TOKEN) headers.set('X-DCR-Catalog-Token', env.DCR_CATALOG_TOKEN);

  let upstream;
  try {
    upstream = await fetch(upstreamUrl, {
      method: 'GET',
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return error('Catalog service is temporarily unavailable.', 502);
  }

  const body = await upstream.text();
  const responseHeaders = new Headers({
    'Content-Type': upstream.headers.get('Content-Type') || 'application/json; charset=utf-8',
    'Cache-Control': upstream.ok
      ? 'public, max-age=0, must-revalidate, s-maxage=86400'
      : 'no-store',
  });
  const response = new Response(body, {status: upstream.status, headers: responseHeaders});

  if (cache && upstream.ok && segments[0] !== 'health') {
    const cachePut = cache.put(cacheKey, response.clone());
    if (typeof waitUntil === 'function') waitUntil(cachePut);
    else await cachePut;
  }
  return response;
}
