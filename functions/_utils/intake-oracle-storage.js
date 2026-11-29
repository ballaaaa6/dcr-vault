import {imageServiceRequest, randomCapability} from './images.js';
import {tokenHash} from './sessions.js';
import {digestImage} from './intake-images.js';

const types = {jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
const pattern = /^([0-9a-f-]{36})\/([0-9a-f-]{36})\/(front|back|back-top-left|back-top-right|back-bottom-left|back-bottom-right)-([0-9a-f-]{36})\.(jpg|png|webp)$/i;

async function access(env, key, operation, body) {
  const parts = pattern.exec(key);
  if (!parts) throw new Error('Invalid draft image key');
  const [,owner,item,side,,extension] = parts, contentType = types[extension.toLowerCase()];
  const token = randomCapability(), now = Math.floor(Date.now()/1000);
  await env.DB.prepare('DELETE FROM intake_object_capabilities WHERE expires_at <= ?').bind(now).run();
  await env.DB.prepare(`INSERT INTO intake_object_capabilities(token_hash,owner_id,item_id,side,operation,content_type,object_key,expires_at)
    VALUES(?,?,?,?,?,?,?,?)`).bind(await tokenHash(token),owner,item,side,operation,contentType,key,now+120).run();
  const response = await imageServiceRequest(env, `/v1/cards/${item}/${side}`, {method:{put:'PUT',get:'GET',delete:'DELETE'}[operation],
    headers:{'X-DCR-Capability':token,'X-DCR-Operation':operation,'X-DCR-Card':item,'X-DCR-Side':side,'X-DCR-Type':contentType},body});
  if (operation === 'get' && response.status === 404) return null;
  if (!response.ok) throw new Error('Oracle draft storage is unavailable');
  if (operation === 'put') {
    const stored = await response.json();
    if (stored.objectKey !== key || stored.contentType !== contentType || stored.byteSize !== body.byteLength ||
        stored.sha256 !== await digestImage(body)) throw new Error('Invalid Oracle draft metadata');
  }
  return response;
}

export function intakeStorage(env) {
  if (env.INTAKE_IMAGES) return env.INTAKE_IMAGES;
  return {put:(key,body) => access(env,key,'put',body), get:key => access(env,key,'get'), delete:key => access(env,key,'delete')};
}
