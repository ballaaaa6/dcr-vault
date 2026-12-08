const PROXIED_IMAGE_HOSTS = new Set([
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

export function catalogImageUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && PROXIED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) {
      return `/api/catalog/image?url=${encodeURIComponent(url)}`;
    }
  } catch {
    return url;
  }
  return url;
}
