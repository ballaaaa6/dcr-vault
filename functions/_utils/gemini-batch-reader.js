import {BATCH_READING_PROMPTS, BATCH_READING_SCHEMA, BATCH_READING_VERSION, mapBatchReadings} from './batch-reading-contract.js';
import {configuredApiKeys, MODEL, outputText, postGemini, readingError} from './gemini-card-reader.js';
import {recordAttempt} from './gemini-usage.js';
import {selectIntakeKey} from './intake-key-selection.js';

// Leave room for base64 expansion and the prompt; larger pairs must be split.
export const BATCH_MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

function encodeBytes(bytes) {
  const parts = [];
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    parts.push(String.fromCharCode(...bytes.subarray(offset, offset + 0x8000)));
  }
  return btoa(parts.join(''));
}

function validateImages(images) {
  if (!Array.isArray(images) || images.length < 1 || images.length > 2) throw readingError('invalid_batch', 400);
  const ids = new Set(); let size = 0;
  for (const image of images) {
    if (!image || typeof image.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(image.id) || ids.has(image.id) ||
        !(image.body instanceof Uint8Array) || !image.body.length || !imageTypes.has(image.contentType)) throw readingError('invalid_batch', 400);
    ids.add(image.id); size += image.body.length;
  }
  if (size > BATCH_MAX_IMAGE_BYTES) throw readingError('batch_too_large', 413);
}

function batchPayload(images, prompt) {
  const parts = [{text: prompt}];
  for (const image of images) {
    parts.push({text: `Card ID: ${image.id}`}, {inline_data: {mime_type: image.contentType, data: encodeBytes(image.body)}});
  }
  return JSON.stringify({contents: [{role: 'user', parts}], generationConfig: {thinkingConfig: {thinkingLevel: 'high'},
    temperature: 0, responseMimeType: 'application/json', responseJsonSchema: BATCH_READING_SCHEMA}});
}

function parseBatch(output) {
  if (Array.isArray(output?.cards)) return output;
  try { return JSON.parse(outputText(output).trim()); } catch { return null; }
}

// Exactly one provider attempt. Scheduling, retry budgets and fallback belong to the caller.
export async function analyzeBatchWithGemini(env, images, requestId, model = MODEL, contractVersion = BATCH_READING_VERSION, beforeRequest) {
  validateImages(images);
  const prompt = BATCH_READING_PROMPTS[contractVersion];
  if (!prompt) throw readingError('unsupported_contract', 400);
  const keys = configuredApiKeys(env);
  if (!keys.length) throw readingError('not_configured', 503);
  const {slot, keyId} = await selectIntakeKey(env, keys);
  const track = (outcome, status, usage) => recordAttempt(env.DB, {requestId, slot, keyId, outcome, status, usage, model});
  const payload = batchPayload(images, prompt);
  if (beforeRequest) await beforeRequest();
  let output;
  try { output = await postGemini(keys[slot], payload, track, model); }
  catch (cause) { if (cause?.code === 'quota') cause.keyId = keyId; throw cause; }
  const results = mapBatchReadings(images.map(image => image.id), parseBatch(output));
  if (!results) throw readingError('ambiguous_batch', 422);
  return results;
}
