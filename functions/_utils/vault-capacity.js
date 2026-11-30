import {json} from './http.js';

export const vaultOwner = user => user?.email?.toLowerCase() === 'ballaaaa6@gmail.com';
export const capacityError = cause => String(cause?.message).includes('vault_capacity_reached');
export const capacityResponse = () => json({
  code: 'vault_capacity_reached', error: 'Your vault is full. Redeem a code or invite a friend to add more cards.'
}, 409);

export async function vaultCapacity(db, userId) {
  const row = await db.prepare(`SELECT capacity, (SELECT count(*) FROM cards WHERE cards.user_id = vault_limits.user_id) AS used
    FROM vault_limits WHERE vault_limits.user_id = ?`).bind(userId).first();
  return {...row, remaining: row.capacity === null ? null : Math.max(0, row.capacity - row.used)};
}
