import {checkCert} from '../store/cards.js';
import {findAvailableCert, normalizeCert} from '../utils/cert.js';
import {showToast} from '../components/toast.js';
import {confirmBatch} from './batch-intake-render.js';
import {batchReady, missingBatchFields} from './batch-intake-validation.js';

export function validBatchImage(file) {
  return file && ['image/jpeg','image/png','image/webp'].includes(file.type) && file.size > 0 && file.size <= 10 * 1024 * 1024;
}

export async function addBatchFiles(state, files, report = showToast, onProgress = () => {}) {
  let added = 0, failed = 0;
  onProgress({added, failed, total:files.length});
  for (const file of files) {
    if (!validBatchImage(file)) {failed++; report(`${file.name}: choose a JPG, PNG or WebP up to 10 MB.`, 'error'); onProgress({added, failed, total:files.length}); continue;}
    try {
      let item = state.items.find(card => card.saveStatus === 'draft' && !Object.values(card.draft).some(Boolean) && !state.images.some(image => image.itemId === card.id));
      if (!item) item = await state.addItem();
      await state.upload(item.id, 'front', file); added++;
    } catch (cause) {failed++; report(`${file.name}: ${cause.message || 'Upload failed. Try again.'}`, 'error');}
    onProgress({added, failed, total:files.length});
  }
  return {added, failed};
}

export async function generateBatchCert(state, id) {
  const item = state.item(id);
  const used = new Set(state.items.filter(card => card.id !== id).map(card => normalizeCert(card.draft.certNumber)).filter(Boolean));
  const cert = await findAvailableCert(async candidate => used.has(candidate) ? {available:false} : checkCert(candidate), item.draft.certNumber);
  state.stage(id, 'certNumber', cert); await state.flush(id);
}

export async function saveBatchCards(state, ids, onChange = () => {}) {
  let saved = 0, failed = 0;
  for (const id of ids) {
    try {
      const item = state.item(id);
      if (item?.saveStatus === 'draft' && !state.images.some(image => image.itemId === id && image.side === 'front')) {
        item.validationError = 'Add a front image first.';
        failed++; continue;
      }
      if (!item || !batchReady(item, state.items, state.images)) {
        if (item) {const missing = missingBatchFields(item); item.validationError = item.conflict ? 'Resolve changes from another session first.' : missing.length ? `Complete: ${missing.join(', ')}` : 'Cert number is duplicated in this batch.';}
        failed++; continue;
      }
      const pending = state.save(id); onChange();
      const result = await pending;
      if (result.status === 'saved') saved++;
      else {failed++; showToast(`Card saved, but photos need another attempt: ${result.failedImages.join(', ')}.`, 'warning');}
    } catch (cause) { failed++; if (state.item(id)) state.item(id).validationError = cause.message; showToast(cause.message, 'error'); }
    finally { onChange(); }
  }
  if (saved) showToast(`${saved} card${saved === 1 ? '' : 's'} added to your vault.`, 'success');
  return {saved, failed};
}

export async function removeBatchCards(state, ids) {
  if (!ids.length || !await confirmBatch('Remove cards?', `Remove ${ids.length} draft card${ids.length === 1 ? '' : 's'}? Saved cards stay in your vault.`, 'Remove')) return false;
  for (const id of ids) await state.remove(id);
  return true;
}
