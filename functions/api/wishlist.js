import {error, json, readJson, requireDatabase, sameOrigin} from '../_utils/http.js';
import {currentUser} from '../_utils/sessions.js';

function cleanStr(value, max = 300) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function mapRow(row) {
  return {
    id: row.id,
    game: row.game,
    gameName: row.game_name || row.game,
    cardUid: row.card_uid,
    lang: row.lang,
    name: row.name,
    nameEn: row.name_en || '',
    cardNo: row.card_no || '',
    setCode: row.set_code || '',
    setName: row.set_name || '',
    setDisplay: row.set_display || '',
    rarity: row.rarity || '',
    year: row.year || '',
    imgUrl: row.img_url || '',
    createdAt: row.created_at,
  };
}

export async function onRequestGet({request, env}) {
  const unavailable = requireDatabase(env);
  if (unavailable) return unavailable;
  const session = await currentUser(request, env);
  if (session.response) return session.response;

  const rows = await env.DB.prepare(
    `SELECT id, game, game_name, card_uid, lang, name, name_en, card_no, set_code,
            set_name, set_display, rarity, year, img_url, created_at
     FROM wishlist_cards
     WHERE user_id = ?
     ORDER BY created_at DESC`
  ).bind(session.user.id).all();

  return json({items: (rows.results || []).map(mapRow)});
}

export async function onRequestPost({request, env}) {
  if (!sameOrigin(request)) return json({error: 'Invalid request origin.'}, 403);
  const unavailable = requireDatabase(env);
  if (unavailable) return unavailable;
  const session = await currentUser(request, env);
  if (session.response) return session.response;

  const body = await readJson(request);
  if (!body) return error('Invalid request payload.');

  const game = cleanStr(body.game, 80);
  const cardUid = cleanStr(body.cardUid || body.card_uid, 160);
  const lang = cleanStr(body.lang, 32);
  const name = cleanStr(body.name, 240);
  if (!game || !cardUid || !lang || !name) {
    return error('Card game, identifier, language, and name are required.');
  }

  const now = Math.floor(Date.now() / 1000);
  const id = crypto.randomUUID();
  const gameName = cleanStr(body.gameName || body.game_name, 120);
  const nameEn = cleanStr(body.nameEn || body.name_en, 240);
  const cardNo = cleanStr(body.cardNo || body.card_no, 80);
  const setCode = cleanStr(body.setCode || body.set_code, 80);
  const setName = cleanStr(body.setName || body.set_name, 240);
  const setDisplay = cleanStr(body.setDisplay || body.set_display, 260);
  const rarity = cleanStr(body.rarity, 80);
  const year = cleanStr(body.year, 16);
  const imgUrl = cleanStr(body.imgUrl || body.img_url, 600);

  await env.DB.prepare(
    `INSERT INTO wishlist_cards
      (id, user_id, game, game_name, card_uid, lang, name, name_en, card_no, set_code, set_name, set_display, rarity, year, img_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, game, card_uid, lang) DO UPDATE SET
       game_name = excluded.game_name,
       name = excluded.name,
       name_en = excluded.name_en,
       card_no = excluded.card_no,
       set_code = excluded.set_code,
       set_name = excluded.set_name,
       set_display = excluded.set_display,
       rarity = excluded.rarity,
       year = excluded.year,
       img_url = excluded.img_url`
  ).bind(
    id, session.user.id, game, gameName, cardUid, lang, name, nameEn,
    cardNo, setCode, setName, setDisplay, rarity, year, imgUrl, now
  ).run();

  const saved = await env.DB.prepare(
    `SELECT id, game, game_name, card_uid, lang, name, name_en, card_no, set_code,
            set_name, set_display, rarity, year, img_url, created_at
     FROM wishlist_cards
     WHERE user_id = ? AND game = ? AND card_uid = ? AND lang = ?`
  ).bind(session.user.id, game, cardUid, lang).first();

  return json({item: mapRow(saved)}, 201);
}

export async function onRequestDelete({request, env}) {
  if (!sameOrigin(request)) return json({error: 'Invalid request origin.'}, 403);
  const unavailable = requireDatabase(env);
  if (unavailable) return unavailable;
  const session = await currentUser(request, env);
  if (session.response) return session.response;

  const url = new URL(request.url);
  const id = cleanStr(url.searchParams.get('id'), 80);
  const game = cleanStr(url.searchParams.get('game'), 80);
  const cardUid = cleanStr(url.searchParams.get('cardUid') || url.searchParams.get('card_uid'), 160);
  const lang = cleanStr(url.searchParams.get('lang'), 32);

  if (id) {
    await env.DB.prepare('DELETE FROM wishlist_cards WHERE id = ? AND user_id = ?')
      .bind(id, session.user.id).run();
  } else if (game && cardUid && lang) {
    await env.DB.prepare('DELETE FROM wishlist_cards WHERE user_id = ? AND game = ? AND card_uid = ? AND lang = ?')
      .bind(session.user.id, game, cardUid, lang).run();
  } else {
    return error('Specify id or card identity to remove.');
  }
  return json({ok: true});
}
