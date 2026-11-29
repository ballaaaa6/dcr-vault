import {error, sameOrigin} from './http.js';
import {currentUser} from './sessions.js';

export const DRAFT_TTL_SECONDS = 7 * 24 * 60 * 60;
export const MAX_ITEMS_PER_BATCH = 50;
export const MAX_ACTIVE_BATCHES = 5;
const limits = {game: 120, language: 60, year: 4, setName: 120, cardNumber: 30,
  name: 120, rarity: 80, gradeLabel: 60, certNumber: 8, artist: 120, category: 40, subtypeDetail: 60};

export async function authorizeIntake(request, env, mutation = false) {
  if (mutation && !sameOrigin(request)) return {response: error('Invalid request origin.', 403)};
  return currentUser(request, env);
}

// Read with a hard byte cap even when Content-Length is absent or dishonest.
export async function readDraftBody(request) {
  if (!request.headers.get('content-type')?.includes('application/json')) return null;
  if (Number(request.headers.get('content-length') || 0) > 8192) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks = []; let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 8192) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    return JSON.parse(await new Blob(chunks).text());
  } catch { return null; }
}

export function cleanDraftPatch(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (!entries.length || entries.length > Object.keys(limits).length + 1) return null;
  const result = {};
  for (const [key, field] of entries) {
    if (key === 'colorElements') {
      if (!Array.isArray(field) || field.length > 10 || field.some(item => typeof item !== 'string' || item.length > 40)) return null;
      result[key] = field; continue;
    }
    if (!Object.hasOwn(limits, key) || typeof field !== 'string' || field.length > limits[key]) return null;
    result[key] = field;
  }
  return result;
}

export function parseObject(value) {
  try { const parsed = JSON.parse(value); return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}; }
  catch { return {}; }
}

export function intakeItem(row) {
  const reading = parseObject(row.reading_json), versions = parseObject(row.field_versions_json);
  if (Array.isArray(reading.applied)) reading.applied = reading.applied.filter(key => !versions[key]);
  if (Array.isArray(reading.fields?.inferredFields)) reading.fields.inferredFields = reading.fields.inferredFields
    .filter(key => !versions[key === 'set' ? 'setName' : key]);
  return {id: row.id, batchId: row.batch_id, position: row.position, version: row.version,
    imageVersion: row.image_version, draft: parseObject(row.draft_json), reading,
    readingStatus: row.reading_status, saveStatus: row.save_status, savedCardId: row.saved_card_id,
    errorCode: row.error_code, updatedAt: row.updated_at};
}
