import {initializeFrontUpload} from './batch-front-upload.js';
import {BatchIntakeState} from './batch-intake-state.js';
import {renderBatch, renderBatchSelection, confirmBatch, updateBatchSaveControls} from './batch-intake-render.js';
import {generateBatchCert, removeBatchCards, saveBatchCards, validBatchImage} from './batch-intake-actions.js';
import {showToast} from '../components/toast.js';
import {batchReady} from './batch-intake-validation.js';
import {animateCornerSwitch} from '../components/corner-switch.js';

import {getVaultCapacity, updateCapacity} from '../components/vault-capacity.js';

export async function initializeBatchIntake(vault) {
  const root = document.querySelector('.batch-intake-page');
  if (!root) return;
  const state = new BatchIntakeState(), selected = new Set(), timers = new Map(), cornersOpen = new Set();
  state.vault = vault;
  const capacityChanged = event => {
    if (!root.isConnected) {window.removeEventListener('vault-capacity-change', capacityChanged); return;}
    const previous = state.vault;
    state.vault = event.detail;
    if (previous?.capacity === state.vault.capacity && previous?.used === state.vault.used) return;
    if (state.batch && !root.querySelector('.batch-card-body')?.contains(document.activeElement)) render();
  };
  window.addEventListener('vault-capacity-change', capacityChanged);
  const refreshCapacity = async () => {
    try { if (root.isConnected) updateCapacity(await getVaultCapacity()); } catch { /* Retry on the next update. */ }
  };
  let openId = '', filter = 'all', polling = false;
  const loggedDisplays = new Set();
  const uploads = initializeFrontUpload(root, state, () => {filter = 'all'; render();});
  const render = () => {
    renderBatch(state, openId, selected, filter);
    if (cornersOpen.has(openId)) setCorners(root.querySelector('[data-batch-corner]'), true);
    const item = state.item(openId), logId = item?.reading?.logId;
    if (logId && !loggedDisplays.has(logId)) {
      loggedDisplays.add(logId);
      requestAnimationFrame(() => recordDisplayedReading(root, item, logId, loggedDisplays));
    }
  };
  const report = cause => showToast(cause.message || 'Could not update the card. Try again.', 'error');
  const flush = id => state.flush(id).catch(cause => {report(cause); if (state.item(id)?.conflict) render();});
  try { await state.initialize(); render(); }
  catch (cause) {report(cause); return;}
  const warnUnsaved = event => {if (uploads.busy || state.pending.size || state.active) {event.preventDefault(); event.returnValue = '';}};
  window.addEventListener('beforeunload', warnUnsaved);

  root.addEventListener('dragover', event => {
    const field = event.target.closest('[data-batch-drop]');
    if (field) {event.preventDefault(); field.classList.add('is-dragging');}
  });
  root.addEventListener('dragleave', event => {
    const field = event.target.closest('[data-batch-drop]');
    if (field && !field.contains(event.relatedTarget)) field.classList.remove('is-dragging');
  });
  root.addEventListener('drop', async event => {
    const field = event.target.closest('[data-batch-drop]');
    if (!field) return;
    event.preventDefault(); field.classList.remove('is-dragging');
    const file = event.dataTransfer.files?.[0], id = field.closest('[data-batch-item]')?.dataset.batchItem;
    try {
      if (!validBatchImage(file)) throw new Error('Choose a JPG, PNG or WebP image up to 10 MB.');
      await state.upload(id, field.dataset.batchDrop, file); render();
    } catch (cause) {report(cause);}
  });

  root.addEventListener('input', event => {
    const field = event.target.dataset.batchField, id = event.target.closest('[data-batch-item]')?.dataset.batchItem;
    if (!field || !id) return;
    const value = event.target.dataset.batchArray ? event.target.value.split(',').map(part => part.trim()).filter(Boolean).slice(0,10) : event.target.value;
    state.stage(id, field, value);
    updateBatchSaveControls(state);
    if (field === 'certNumber') event.target.closest('[data-batch-item]').querySelector('[data-batch-cert-label]').textContent = value ? ` · Cert ${value}` : '';
    clearTimeout(timers.get(id)); timers.set(id, setTimeout(() => {timers.delete(id); flush(id);}, 600));
  });

  root.addEventListener('change', async event => {
    const id = event.target.closest('[data-batch-item]')?.dataset.batchItem;
    try {
      if (event.target.id === 'batch-front-input') {
        uploads.add([...event.target.files]); event.target.value = '';
        return;
      }
      if (event.target.id === 'batch-select-all') {
        selected.clear();
        if (event.target.checked) event.target.dataset.ids.split(' ').filter(Boolean).forEach(id => selected.add(id));
        renderBatchSelection(selected); return;
      }
      if (event.target.id === 'batch-switch') {
        if (uploads.busy) throw new Error('Wait for image uploads to finish.');
        try {await state.switchBatch(event.target.value); selected.clear(); openId = state.items[0]?.id || ''; filter = 'all';}
        finally {render();}
        return;
      }
      if (!id) return;
      if (event.target.matches('[data-batch-select]')) {event.target.checked ? selected.add(id) : selected.delete(id); renderBatchSelection(selected); return;}
      if ([ `batch-${id}-grade`, `batch-${id}-quick-grade` ].includes(event.target.id)) {state.stage(id, 'gradeLabel', event.target.value); await state.flush(id); render(); return;}
      if (event.target.dataset.batchPhoto) {
        const file = event.target.files?.[0];
        if (!validBatchImage(file)) throw new Error('Choose a JPG, PNG or WebP image up to 10 MB.');
        await state.upload(id, event.target.dataset.batchPhoto, file); render();
      }
    } catch (cause) {report(cause); if (event.target.id === 'batch-front-input') render();}
  });

  root.addEventListener('click', async event => {
    const corner = event.target.closest('[data-batch-corner]');
    if (corner) {
      const id = corner.closest('[data-batch-item]').dataset.batchItem, showing = !cornersOpen.has(id);
      if (showing) cornersOpen.add(id); else cornersOpen.delete(id);
      setCorners(corner, showing); animateCornerSwitch(corner); return;
    }
    const closeReading = event.target.closest('[data-batch-close-reading]');
    if (closeReading) {closeReading.closest('dialog').close(); return;}
    const viewer = root.querySelector('#batch-photo-viewer');
    if (event.target.closest('[data-batch-close-photo]') || event.target === viewer) {viewer.close(); return;}
    const preview = event.target.closest('[data-batch-view-photo]');
    if (preview) {
      const image = preview.closest('.upload-frame')?.querySelector('img');
      if (image) {viewer.querySelector('img').src = image.src; viewer.querySelector('img').alt = image.alt; viewer.showModal();}
      return;
    }
    const removePhoto = event.target.closest('[data-batch-remove-photo]');
    if (removePhoto) {
      const id = removePhoto.closest('[data-batch-item]')?.dataset.batchItem;
      try {await state.removeImage(id, removePhoto.dataset.batchRemovePhoto); render();} catch (cause) {report(cause);}
      return;
    }
    const filterButton = event.target.closest('[data-batch-filter]');
    if (filterButton) {filter = filterButton.dataset.batchFilter; render(); return;}
    const button = event.target.closest('[data-batch-action]');
    if (!button) return;
    const id = button.closest('[data-batch-item]')?.dataset.batchItem, action = button.dataset.batchAction;
    try {
      if (uploads.busy && ['remove','remove-selected'].includes(action)) throw new Error('Wait for image uploads to finish.');
      if (action === 'toggle') {openId = openId === id ? '' : id; render();}
      else if (action === 'reading-details') button.closest('[data-batch-item]').querySelector('[data-batch-reading-dialog]').showModal();
      else if (action === 'select-ready') {selected.clear(); state.items.filter(item => batchReady(item, state.items, state.images)).forEach(item => selected.add(item.id)); renderBatchSelection(selected);}
      else if (action === 'resolve-conflict') {if (await confirmBatch('Keep your edits?', 'These fields also changed in another session. Keeping your edits will replace the conflicting saved values.', 'Keep my edits')) {await state.resolveConflict(id); render();}}
      else if (action === 'previous' || action === 'next') {const index = state.items.findIndex(item => item.id === id) + (action === 'next' ? 1 : -1); if (state.items[index]) {openId = state.items[index].id; filter = 'all'; render();}}
      else if (action === 'cert') {
        button.disabled = true;
        const icon = button.querySelector('svg'); icon.classList.remove('cert-dice-spin'); void icon.offsetWidth; icon.classList.add('cert-dice-spin');
        try {await Promise.all([generateBatchCert(state, id), new Promise(resolve => setTimeout(resolve, 700))]);}
        finally {render();}
      }
      else if (action === 'identify' || action === 'identify-all') await identify(state, action === 'identify' ? [id] : eligibleIds(state), render);
      else if (action === 'manage-photos') {
        const cardId = state.item(id)?.savedCardId;
        if (cardId && await confirmBatch('Manage photos in Vault?', 'This stops the batch transfer. Any photos already saved will stay on the card.', 'Open Vault')) {
          await state.remove(id);
          location.href = `/vault?id=${encodeURIComponent(cardId)}`;
        }
      }
      else if (action === 'save') {await saveBatchCards(state, [id], render); await refreshCapacity(); if (state.item(id)?.saveStatus === 'saved') selected.delete(id); render();}
      else if (action === 'remove') {if (await removeBatchCards(state, [id])) {selected.delete(id); if (openId === id) openId = ''; render();}}
      else if (action === 'save-selected') {const ids = [...selected], ready = ids.filter(cardId => {const item = state.item(cardId); return item && batchReady(item, state.items, state.images);}).length; if (ids.length && await confirmBatch('Add selected cards?', `${ready} ready to add or retry; ${ids.length - ready} need attention and will stay in this batch. Check their details first.`, 'Continue')) {await saveBatchCards(state, ids, render); await refreshCapacity(); for (const cardId of ids) if (state.item(cardId)?.saveStatus === 'saved') selected.delete(cardId); render();}}
      else if (action === 'remove-selected') {if (await removeBatchCards(state, [...selected])) {selected.clear(); if (!state.item(openId)) openId = ''; render();}}
    } catch (cause) {report(cause);}
  });

  const timer = setInterval(async () => {
    if (!root.isConnected) {
      if (!state.pending.size && !state.active) {clearInterval(timer); window.removeEventListener('beforeunload', warnUnsaved); window.removeEventListener('vault-capacity-change', capacityChanged); return;}
      for (const id of state.pending.keys()) if (!state.item(id)?.conflict && !state.locks.has(id)) state.flush(id).catch(() => {});
      return;
    }
    if (polling || root.querySelector('.batch-card-body')?.contains(document.activeElement) || root.querySelector('dialog[open], .dropdown-control[open], .batch-remove.is-closing')) return;
    try {polling = true; await refreshCapacity(); if (await state.refresh() && !root.querySelector('.batch-remove.is-closing, dialog[open]')) render();} catch { /* Keep the local draft visible and retry on the next poll. */ }
    finally {polling = false;}
  }, 5000);
}

function setCorners(button, showing) {
  if (!button) return;
  const section = button.closest('.intake-card');
  button.setAttribute('aria-pressed', String(showing));
  button.setAttribute('aria-label', showing ? 'Show front and back images' : 'Show back corners');
  section.querySelector('.corner-upload-flipper').classList.toggle('show-corners', showing);
  section.querySelector('.corner-main').inert = showing;
  section.querySelector('.corner-grid').inert = !showing;
}

function eligibleIds(state) {
  return state.items.filter(item => item.saveStatus === 'draft' && ['idle','failed'].includes(item.readingStatus) &&
    state.images.some(image => image.itemId === item.id && image.side === 'front')).map(item => item.id);
}

async function identify(state, ids, render) {
  if (!ids.length) {showToast('Add a front image before identifying a card.', 'warning'); return;}
  const pending = state.identify(ids); render();
  let result;
  try {result = await pending;} finally {render();}
  const detail = result.skipped.length ? `; ${result.skipped.length} could not be queued` : '';
  showToast(`${result.queued.length} card${result.queued.length === 1 ? '' : 's'} added to the reading queue${detail}.`, result.skipped.length ? 'warning' : 'success');
}

function recordDisplayedReading(root, item, logId, loggedDisplays) {
  const card = [...root.querySelectorAll('[data-batch-item]')].find(node => node.dataset.batchItem === item.id);
  if (!card?.querySelector('.batch-card-body')) {loggedDisplays.delete(logId); return;}
  const values = {};
  for (const key of ['game', 'language', 'name', 'setName', 'year', 'cardNumber', 'rarity']) {
    const mount = card.querySelector(`[data-batch-catalog="${key}"]`);
    const displayed = mount?.querySelector('.catalog-select__single-value');
    if (!displayed && item.draft[key]) {loggedDisplays.delete(logId); return;}
    values[key] = displayed?.textContent || '';
  }
  fetch('/api/cards/identification-log', {method:'POST', credentials:'same-origin', keepalive:true,
    headers:{'Content-Type':'application/json'}, body:JSON.stringify({requestId:logId, stage:'browser', values})})
    .then(response => {if (!response.ok) loggedDisplays.delete(logId);}).catch(() => loggedDisplays.delete(logId));
}
