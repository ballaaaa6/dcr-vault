import assert from 'node:assert/strict';
import {test} from 'node:test';
import {batchIntakeMarkup, batchItemMarkup} from './batch-intake-view.js';

test('batch intake renders the existing card fields and controls for each distinct item', () => {
  const page = batchIntakeMarkup();
  const item = {id:'a', draft:{name:'<Card>',gradeLabel:'NM'}, readingStatus:'idle',saveStatus:'draft'};
  const card = batchItemMarkup(item, [], 0, true, false);
  for (const label of ['Card images','Card details','Card game','Language','Year','Set','Card number','Name','Rarity','Condition / Grade','Cert number','Show back corners','Category','Colors / elements','Subtype']) assert.ok(card.includes(label));
  assert.ok(!card.includes('Additional card details'));
  assert.ok(card.includes('data-batch-reading-dialog'));
  assert.ok(card.includes('batch-a-tooltip-game'));
  assert.ok(card.includes('&lt;Card&gt;'));
  assert.ok(card.includes('data-batch-action="save"'));
  assert.ok(card.includes('data-batch-action="remove"'));
  assert.ok(page.includes('data-batch-action="identify-all"'));
  assert.ok(page.includes('data-batch-action="save-selected"'));
});

test('closed card keeps its save and remove actions visible', () => {
  const card = batchItemMarkup({id:'a',draft:{},readingStatus:'queued',saveStatus:'draft'}, [], 0, false, false);
  assert.ok(card.includes('In queue'));
  assert.ok(card.includes('data-batch-action="save"'));
  assert.ok(card.includes('data-batch-action="remove"'));
  assert.ok(!card.includes('batch-card-body'));
});

test('identification controls show and disable the current operation', () => {
  const item = {id:'a',draft:{},readingStatus:'review',saveStatus:'draft',identifyPending:true};
  const images = [{itemId:'a',side:'front',version:1}];
  const starting = batchItemMarkup(item, images, 0, true, false);
  assert.match(starting, /data-batch-action="identify" disabled>Starting…/);
  for (const [status, label] of [['queued','In queue…'],['reading','Analyzing…']]) {
    assert.ok(batchItemMarkup({...item,identifyPending:false,readingStatus:status}, images, 0, true, false).includes(`data-batch-action="identify" disabled>${label}`));
  }
  assert.ok(batchItemMarkup({...item,identifyPending:false}, images, 0, true, false).includes('>Re-scan</button>'));
});


test('quick condition and Cert controls appear only on identified draft cards', () => {
  const item = {id:'quick', draft:{gradeLabel:'NM'}, readingStatus:'review', saveStatus:'draft'};
  const draft = batchItemMarkup(item, [], 0, false, false);
  assert.ok(draft.includes('batch-quick-condition'));
  assert.ok(draft.includes('data-batch-action="cert"'));
  assert.ok(!batchItemMarkup({...item, saveStatus:'saved'}, [], 0, false, false).includes('batch-quick-condition'));
  assert.ok(!batchItemMarkup({...item, readingStatus:'reading'}, [], 0, false, false).includes('batch-quick-condition'));
});


test('card heading shows the Cert only when present', () => {
  const item = {id:'a',draft:{name:'Ponyta',certNumber:'12345678'},readingStatus:'review',saveStatus:'draft'};
  const card = batchItemMarkup(item, [], 0, false, false);
  assert.ok(card.includes('Ponyta<span data-batch-cert-label> · Cert 12345678</span>'));
  assert.ok(card.includes('>Condition</span>'));
  assert.ok(batchItemMarkup({...item,draft:{name:'Ponyta'}}, [], 0, false, false).includes('<span data-batch-cert-label></span>'));
});


test('both save controls reflect readiness and explain missing details', () => {
  const item = {id:'a',saveStatus:'draft',readingStatus:'review',draft:{game:'Pokémon',language:'English',year:'2020',setName:'Set',cardNumber:'1',name:'A',rarity:'Rare',gradeLabel:'NM',certNumber:'12'}};
  const images = [{itemId:'a',side:'front'}];
  const incomplete = batchItemMarkup({...item,draft:{...item.draft,gradeLabel:''}}, images, 0, true, false);
  assert.equal((incomplete.match(/data-batch-action="save"[^>]* disabled/g) || []).length, 2);
  assert.match(incomplete, /Missing: Condition \/ Grade/);
  assert.equal((incomplete.match(/role="tooltip" data-batch-tooltip >Missing: Condition \/ Grade/g) || []).length, 2);
  const ready = batchItemMarkup(item, images, 0, true, false);
  assert.equal((ready.match(/data-batch-action="save"[^>]* disabled/g) || []).length, 0);
});
