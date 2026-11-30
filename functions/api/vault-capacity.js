import {currentUser} from '../_utils/sessions.js';
import {json} from '../_utils/http.js';
import {vaultCapacity, vaultOwner} from '../_utils/vault-capacity.js';

export async function onRequestGet({request, env}) {
  const session = await currentUser(request, env);
  if (session.response) return session.response;
  return json({...await vaultCapacity(env.DB, session.user.id), canManageCodes: vaultOwner(session.user)});
}
