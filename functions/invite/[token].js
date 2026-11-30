import {cookie} from '../_utils/http.js';
import {inviteCookie, inviteLifetime, inviterName, validInvite} from '../_utils/vault-invites.js';

export async function onRequestGet({request, env, params}) {
  const token = String(params.token || '');
  const headers = new Headers({Location: '/login', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'});
  const destination = request.headers.get('Sec-Fetch-Dest');
  const prefetch = [request.headers.get('Sec-Purpose'), request.headers.get('Purpose')].some(value => value?.includes('prefetch'));
  if ((!destination || destination === 'document') && !prefetch && validInvite(token) && await inviterName(env.DB, token)) {
    const expires = Math.floor(Date.now() / 1000) + inviteLifetime;
    headers.append('Set-Cookie', cookie(inviteCookie, `${token}.${expires}`, request, inviteLifetime));
  }
  return new Response(null, {status: 302, headers});
}
