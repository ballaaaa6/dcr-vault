import {normalizeCert} from '../utils/cert.js';

const fields = [['game','Card game'],['language','Language'],['year','Year'],['setName','Set'],['cardNumber','Card number'],
  ['name','Name'],['rarity','Rarity'],['gradeLabel','Condition / Grade'],['certNumber','Cert number']];

export function missingBatchFields(item) {
  if (item.saveStatus === 'images_pending') return [];
  return fields.filter(([key]) => key === 'certNumber' ? !normalizeCert(item.draft[key]) : !String(item.draft[key] || '').trim())
    .map(([, label]) => label);
}

export function batchSaveHint(item, items, images) {
  if (item.saving) return 'Saving…';
  if (item.saveStatus === 'images_pending') return '';
  if (item.conflict) return 'Resolve changes before adding this card.';
  if (item.identifyPending || ['queued', 'reading'].includes(item.readingStatus)) return 'Waiting for identification to finish.';
  if (!images.some(image => image.itemId === item.id && image.side === 'front')) return 'Add a front image.';
  const missing = missingBatchFields(item);
  if (missing.length) return `Complete: ${missing.join(', ')}`;
  const cert = normalizeCert(item.draft.certNumber);
  if (items.some(other => other.id !== item.id && other.saveStatus !== 'saved' && normalizeCert(other.draft.certNumber) === cert)) return 'Cert number is duplicated in this batch.';
  return '';
}

export function batchReady(item, items, images) {
  return (item.saveStatus === 'draft' || item.saveStatus === 'images_pending') && !batchSaveHint(item, items, images);
}
