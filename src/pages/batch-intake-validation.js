import {normalizeCert} from '../utils/cert.js';

const fields = [['game','Card game'],['language','Language'],['year','Year'],['setName','Set'],['cardNumber','Card number'],
  ['name','Name'],['rarity','Rarity'],['gradeLabel','Condition / Grade'],['certNumber','Cert number']];

export function missingBatchFields(item) {
  if (item.saveStatus === 'images_pending') return [];
  return fields.filter(([key]) => key === 'certNumber' ? !normalizeCert(item.draft[key]) : !String(item.draft[key] || '').trim())
    .map(([, label]) => label);
}

export function batchReady(item, items, images) {
  if (item.saveStatus === 'images_pending') return true;
  if (item.saveStatus !== 'draft' || item.conflict || missingBatchFields(item).length) return false;
  if (!images.some(image => image.itemId === item.id && image.side === 'front')) return false;
  const cert = normalizeCert(item.draft.certNumber);
  return !items.some(other => other.id !== item.id && other.saveStatus !== 'saved' && normalizeCert(other.draft.certNumber) === cert);
}
