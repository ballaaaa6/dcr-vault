import {imageServiceRequest, randomCapability} from './images.js';
import {tokenHash} from './sessions.js';

// A separate, delete-only grant survives deletion of the originating card or user.
async function deleteOrphan(env, row, now) {
  const token = randomCapability();
  await env.DB.prepare(`INSERT INTO intake_media_cleanup_capabilities(token_hash,owner_id,card_id,side,content_type,object_key,expires_at)
    VALUES(?,?,?,?,?,?,?)`).bind(await tokenHash(token),row.owner_id,row.card_id,row.side,row.content_type,row.object_key,now + 120).run();
  const response = await imageServiceRequest(env, `/v1/cards/${row.card_id}/${row.side}`, {method:'DELETE',headers:{
    'X-DCR-Capability':token,'X-DCR-Operation':'delete','X-DCR-Card':row.card_id,'X-DCR-Side':row.side,'X-DCR-Type':row.content_type}});
  return response.ok;
}

export async function collectIntakeMedia(env, now, limit = 25) {
  await env.DB.prepare('DELETE FROM intake_media_cleanup_capabilities WHERE expires_at <= ?').bind(now).run();
  const rows = await env.DB.prepare(`SELECT c.*, EXISTS(SELECT 1 FROM card_images i WHERE i.object_key = c.object_key) AS referenced
    FROM intake_media_cleanup c WHERE c.not_before <= ? ORDER BY c.not_before LIMIT ?`).bind(now,Math.max(1,Math.min(100,limit))).all();
  let removed = 0, failed = 0;
  for (const row of rows.results || []) {
    try {
      if (!row.referenced && !await deleteOrphan(env,row,now)) throw new Error('Storage cleanup failed');
      if (now >= row.retain_until) await env.DB.prepare('DELETE FROM intake_media_cleanup WHERE object_key = ?').bind(row.object_key).run();
      else await env.DB.prepare('UPDATE intake_media_cleanup SET not_before = ? WHERE object_key = ?').bind(now + 3600,row.object_key).run();
      removed++;
    } catch {
      failed++;
      await env.DB.prepare('UPDATE intake_media_cleanup SET not_before = ? WHERE object_key = ?').bind(now + 60, row.object_key).run();
    }
  }
  return {removed,failed};
}
