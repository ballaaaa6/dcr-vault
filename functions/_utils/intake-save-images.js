import {createImageCapability, imageServiceRequest} from './images.js';
import {digestImage} from './intake-images.js';
import {intakeStorage} from './intake-oracle-storage.js';

const extension = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const nowSeconds = () => Math.floor(Date.now() / 1000);

export async function saveIntakeImages(env, item, user, token) {
  const rows = await env.DB.prepare('SELECT side, object_key, content_type, byte_size, sha256 FROM intake_images WHERE item_id = ? AND user_id = ?')
    .bind(item.id, user).all();
  const failed = [];
  for (const image of rows.results || []) {
    try { if (!await transferImage(env, item, user, token, image)) failed.push(image.side); }
    catch { failed.push(image.side); }
  }
  return failed;
}

async function transferImage(env, item, user, token, image) {
  const previous = await env.DB.prepare('SELECT sha256 FROM card_images WHERE card_id = ? AND user_id = ? AND side = ?')
    .bind(item.saved_card_id, user, image.side).first();
  if (previous) return previous.sha256 === image.sha256;
  const object = await intakeStorage(env).get(image.object_key);
  if (!object) return false;
  const bytes = new Uint8Array(await object.arrayBuffer());
  if (bytes.length !== image.byte_size || await digestImage(bytes) !== image.sha256) return false;
  const key = `${user}/${item.saved_card_id}/${image.side}-${crypto.randomUUID()}.${extension[image.content_type]}`;
  const now = nowSeconds();
  await env.DB.prepare(`INSERT INTO intake_media_cleanup(object_key,owner_id,card_id,side,content_type,not_before,retain_until)
    VALUES(?,?,?,?,?,?,?)`).bind(key,user,item.saved_card_id,image.side,image.content_type,now + 3600,now + 86400).run();
  const capability = await createImageCapability(env.DB, {userId:user,cardId:item.saved_card_id,side:image.side,
    operation:'put',contentType:image.content_type,objectKey:key});
  const response = await imageServiceRequest(env, `/v1/cards/${item.saved_card_id}/${image.side}`, {method:'PUT',
    headers:{'X-DCR-Capability':capability,'X-DCR-Operation':'put','X-DCR-Card':item.saved_card_id,
      'X-DCR-Side':image.side,'X-DCR-Type':image.content_type},body:bytes});
  if (!response.ok) return false;
  const stored = await response.json();
  if (stored.objectKey !== key || stored.contentType !== image.content_type || stored.byteSize !== bytes.length || stored.sha256 !== image.sha256) return false;
  const committed = await env.DB.prepare(`INSERT INTO card_images(card_id,user_id,side,object_key,content_type,byte_size,sha256,updated_at)
    SELECT saved_card_id,user_id,?,?,?,?,?,? FROM intake_items WHERE id = ? AND user_id = ? AND save_status = 'images_pending'
    AND deleted_at IS NULL AND save_lease_token = ? AND save_lease_expires_at > ?
    AND EXISTS (SELECT 1 FROM intake_batches b WHERE b.id = intake_items.batch_id AND b.user_id = intake_items.user_id AND b.status = 'active' AND b.expires_at > ?) ON CONFLICT(card_id,side) DO NOTHING`)
    .bind(image.side,key,image.content_type,bytes.length,image.sha256,nowSeconds(),item.id,user,token,nowSeconds(),nowSeconds()).run();
  if (committed.meta?.changes) return true;
  const current = await env.DB.prepare('SELECT sha256 FROM card_images WHERE card_id = ? AND user_id = ? AND side = ?')
    .bind(item.saved_card_id,user,image.side).first();
  return current?.sha256 === image.sha256;
}
