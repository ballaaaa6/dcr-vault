import assert from 'node:assert/strict';
import {test} from 'node:test';
import {analyzeBatchWithGemini, BATCH_MAX_IMAGE_BYTES} from './gemini-batch-reader.js';
import {BATCH_READING_PROMPTS} from './batch-reading-contract.js';

const empty = {game:'', language:'', set_name:'', release_year:'', has_first_edition:false, card_number:'', name:'', rarity:'', category:'', color_element:[], subtype_detail:'', inferred_fields:[]};
const images = [{id:'a', body:new Uint8Array([1,2]), contentType:'image/jpeg'}, {id:'b', body:new Uint8Array([3]), contentType:'image/png'}];
const env = {GEMINI_API_KEY:'test-key'};

test('sends labeled images in one attempt and maps by returned ID', async () => {
  const original = globalThis.fetch; let payload; let calls = 0;
  globalThis.fetch = async (_url, init) => {calls++; payload = JSON.parse(init.body); return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({cards:[{...empty, card_id:'b', name:'B'}, {...empty, card_id:'a', name:'A'}]})}]}}]});};
  try {
    const results = await analyzeBatchWithGemini(env, images, 'request');
    assert.equal(calls, 1); assert.equal(results.get('a').fields.name, 'A');
    assert.equal(payload.contents[0].parts[1].text, 'Card ID: a');
    assert.equal(payload.contents[0].parts[2].inline_data.data, 'AQI=');
    assert.equal(payload.contents[0].parts[3].text, 'Card ID: b');
    assert.equal(payload.contents[0].parts[4].inline_data.data, 'Aw==');
  } finally {globalThis.fetch = original;}
});

test('does not silently retry ambiguous responses or quota errors', async () => {
  const original = globalThis.fetch; let calls = 0;
  try {
    globalThis.fetch = async () => {calls++; return Response.json({cards:[{...empty, card_id:'a'}, {...empty, card_id:'a'}]});};
    await assert.rejects(analyzeBatchWithGemini(env, images, 'request'), {code:'ambiguous_batch'});
    globalThis.fetch = async () => {calls++; return Response.json({error:{status:'RESOURCE_EXHAUSTED'}}, {status:429});};
    await assert.rejects(analyzeBatchWithGemini(env, images, 'request'), {code:'quota'});
    assert.equal(calls, 2);
  } finally {globalThis.fetch = original;}
});

test('rejects invalid IDs, duplicates, types and oversized payloads before calling Gemini', async () => {
  const invalid = [[images[0], images[0]], [{...images[0], id:'a\nother'}], [{...images[0], contentType:'text/plain'}], [{...images[0], body:new Uint8Array(BATCH_MAX_IMAGE_BYTES + 1)}]];
  for (const items of invalid) await assert.rejects(analyzeBatchWithGemini(env, items, 'request'));
});

test('uses the prompt version recorded with the queued job and rejects unknown versions', async () => {
  const original = globalThis.fetch; let prompt, calls = 0;
  globalThis.fetch = async (_url, init) => {calls++; prompt = JSON.parse(init.body).contents[0].parts[0].text;
    return Response.json({cards:[{...empty,card_id:'a'},{...empty,card_id:'b'}]});};
  try {
    await analyzeBatchWithGemini(env, images, 'request', 'model', '1');
    assert.equal(prompt, BATCH_READING_PROMPTS['1']);
    await assert.rejects(analyzeBatchWithGemini(env, images, 'request', 'model', 'unknown'), {code:'unsupported_contract'});
    assert.equal(calls, 1);
  } finally {globalThis.fetch = original;}
});
