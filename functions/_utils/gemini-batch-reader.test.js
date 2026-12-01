import assert from 'node:assert/strict';
import {test} from 'node:test';
import {analyzeBatchWithGemini, BATCH_MAX_IMAGE_BYTES} from './gemini-batch-reader.js';
import {BATCH_READING_PROMPTS} from './batch-reading-contract.js';
import {CARD_READING_PROMPT} from './card-reader-contract.js';

const empty = {game:'', language:'', set_name:'', release_year:'', has_first_edition:false, card_number:'', name:'', rarity:'', category:'', color_element:[], subtype_detail:'', inferred_fields:[]};
const images = [{id:'a', body:new Uint8Array([1,2]), contentType:'image/jpeg'}, {id:'b', body:new Uint8Array([3]), contentType:'image/png'}];
const env = {GEMINI_API_KEY:'test-key'};

test('keeps the first partial result if missing-field recovery fails', async () => {
  const original = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => ++calls === 1 ? Response.json({cards:[{...empty,card_id:'a',name:'A'}]}) : new Response('', {status:503});
  try {
    const result = await analyzeBatchWithGemini(env, [images[0]], 'request');
    assert.equal(calls, 2);
    assert.equal(result.get('a').fields.name, 'A');
    assert.equal(result.get('a').review.initial.name, 'A');
    assert.equal(result.get('a').review.retryOutcome, 'upstream');
  } finally {globalThis.fetch = original;}
});

test('version 3 keeps the original prompt and recovers only missing fields for the affected card', async () => {
  const original = globalThis.fetch, payloads = [];
  const full = {...empty, game:'Pokemon', language:'English', set_name:'Base Set', release_year:'1999', card_number:'1', name:'A', rarity:'R'};
  globalThis.fetch = async (_url, init) => {
    const payload = JSON.parse(init.body); payloads.push(payload);
    return Response.json({cards:payloads.length === 1 ? [{...full,card_id:'a',rarity:''},{...full,card_id:'b',name:'B'}] : [{...full,card_id:'a',name:'Changed'}]});
  };
  try {
    const results = await analyzeBatchWithGemini(env, images, 'request');
    assert.ok(payloads[0].contents[0].parts[0].text.includes(CARD_READING_PROMPT));
    assert.equal(payloads.length, 2);
    assert.equal(payloads[1].contents[0].parts[1].text, 'Card ID: a');
    assert.equal(results.get('a').fields.name, 'A');
    assert.equal(results.get('a').fields.rarity, 'R');
    assert.equal(results.get('a').review.initial.rarity, '');
    assert.equal(results.get('a').review.retry.rarity, 'R');
    assert.equal(results.get('a').raw.name, 'A');
    assert.equal(results.get('b').fields.name, 'B');
  } finally {globalThis.fetch = original;}
});

test('sends labeled images in one attempt and maps by returned ID', async () => {
  const original = globalThis.fetch; let payload; let calls = 0;
  globalThis.fetch = async (_url, init) => {calls++; payload = JSON.parse(init.body); return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({cards:[{...empty, card_id:'b', name:'B'}, {...empty, card_id:'a', name:'A'}]})}]}}]});};
  try {
    const results = await analyzeBatchWithGemini(env, images, 'request', 'model', '2');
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

test('sends five labeled images in one request and maps reversed results', async () => {
  const original = globalThis.fetch, five = Array.from({length:5}, (_, i) => ({...images[0], id:String(i)}));
  let calls = 0;
  globalThis.fetch = async (_url, init) => {
    calls++;
    const ids = JSON.parse(init.body).contents[0].parts.filter(part => part.text?.startsWith('Card ID: ')).map(part => part.text.slice(9));
    return Response.json({cards:ids.reverse().map(id => ({...empty, card_id:id, name:`Card ${id}`}))});
  };
  try {
    const result = await analyzeBatchWithGemini(env, five, 'request', 'model', '2');
    assert.equal(calls, 1);
    for (const image of five) assert.equal(result.get(image.id).fields.name, `Card ${image.id}`);
    await assert.rejects(analyzeBatchWithGemini(env, [...five, {...images[0], id:'six'}], 'request'), {code:'invalid_batch'});
  } finally {globalThis.fetch = original;}
});
