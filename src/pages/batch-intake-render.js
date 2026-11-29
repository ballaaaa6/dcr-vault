import {batchItemMarkup} from './batch-intake-view.js';
import {mountBatchCatalogs, unmountBatchCatalogs} from './batch-intake-catalog.js';
import {dropdown} from '../components/dropdown.js';

export function renderBatch(state, openId, selected, filter) {
  const root = document.querySelector('#batch-items');
  if (!root) return;
  const visible = state.items.filter(item => filter === 'all' || (filter === 'saved' ? item.saveStatus === 'saved' : filter === 'failed' ? item.readingStatus === 'failed' || item.validationError || item.saveStatus === 'images_pending' : item.readingStatus === filter));
  unmountBatchCatalogs();
  root.innerHTML = visible.map(item => batchItemMarkup(item, state.images, state.items.indexOf(item), item.id === openId, selected.has(item.id))).join('');
  mountBatchCatalogs(root);
  document.querySelector('#batch-empty').hidden = Boolean(visible.length);
  document.querySelector('#batch-count').textContent = `(${state.items.length})`;
  const picker = document.querySelector('#batch-picker');
  picker.innerHTML = state.batches.length > 1 ? dropdown({id:'batch-switch', label:'Open batch', value:state.batch.id,
    options:state.batches.map(batch => [batch.id, `Batch from ${new Date(batch.createdAt * 1000).toLocaleString()}`])}) : '';
  const count = status => state.items.filter(item => item.readingStatus === status).length;
  const saved = state.items.filter(item => item.saveStatus === 'saved').length;
  const attention = state.items.filter(item => item.readingStatus === 'failed' || item.validationError || item.saveStatus === 'images_pending').length;
  document.querySelector('#batch-summary').textContent = `${saved} saved · ${count('review')} to review · ${attention} need attention`;
  const withFront = state.items.filter(item => state.images.some(image => image.itemId === item.id && image.side === 'front'));
  const identified = withFront.filter(item => item.readingStatus === 'review').length, total = withFront.length;
  document.querySelector('#batch-progress-text').textContent = `${Math.min(identified,total)} / ${total} · ${count('reading')} analyzing · ${count('queued')} in queue`;
  const progress = document.querySelector('#batch-progress'); progress.max = Math.max(1,total); progress.value = Math.min(identified,total);
  document.querySelector('#batch-selected-count').textContent = `${selected.size} selected`;
  document.querySelector('.batch-bulk').classList.toggle('has-selection', selected.size > 0);
  const unsaved = state.items.filter(item => item.saveStatus !== 'saved');
  document.querySelector('#batch-select-all').checked = Boolean(unsaved.length) && unsaved.every(item => selected.has(item.id));
  document.querySelectorAll('[data-batch-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.batchFilter === filter)));
}

export function confirmBatch(title, description, action = 'Continue') {
  const dialog = document.querySelector('#batch-confirm');
  dialog.querySelector('#batch-confirm-title').textContent = title;
  dialog.querySelector('#batch-confirm-description').textContent = description;
  dialog.querySelector('[data-batch-confirm="accept"]').textContent = action;
  return new Promise(resolve => {
    const click = event => {const choice = event.target.closest('[data-batch-confirm]'); if (choice) dialog.close(choice.dataset.batchConfirm);};
    const close = () => {dialog.removeEventListener('click', click); resolve(dialog.returnValue === 'accept');};
    dialog.returnValue = 'cancel'; dialog.addEventListener('click', click); dialog.addEventListener('close', close, {once:true}); dialog.showModal();
  });
}
