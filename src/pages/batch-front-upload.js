import {showToast} from '../components/toast.js';
import {addBatchFiles} from './batch-intake-actions.js';
import {updateProgressBar} from '../components/progress-bar.js';

export function initializeFrontUpload(root, state, render) {
  const zone = root.querySelector('[data-front-drop]');
  const panel = zone.querySelector('.front-upload-status');
  const status = zone.querySelector('[data-front-status]');
  const progress = zone.querySelector('[data-front-progress]');
  const errors = zone.querySelector('[data-front-errors]');
  let queue = Promise.resolve(), pending = 0, total = 0, added = 0, failed = 0;
  const update = () => {
    panel.hidden = false;
    status.textContent = pending ? `${total} images received · ${added} added · ${failed} failed · Preparing / uploading…` : `${added} images added to this batch · ${failed} failed`;
    updateProgressBar(progress, added + failed, total);
    zone.setAttribute('aria-busy', String(pending > 0));
  };
  const add = files => {
    if (!files.length) return;
    if (!state.batch) return;
    const remaining = Math.max(0, state.remainingSlots - (pending ? total - added - failed : 0));
    if (!remaining) {
      showToast(state.vault?.remaining === 0 ? 'Your vault is full. Redeem a code or invite a friend to add more cards.' :
        'There is no room for another card in this batch.', 'warning');
      return;
    }
    if (files.length > remaining) {
      showToast(`Adding up to ${remaining} cards. ${files.length - remaining} files exceed the available slots.`, 'warning');
      files = files.slice(0, remaining);
    } else if (state.vaultSlots <= 5) {
      showToast(`Your vault is almost full. Room for ${state.vaultSlots} more cards in this batch.`, 'warning');
    }
    if (!pending) {total = 0; added = 0; failed = 0; errors.replaceChildren();}
    total += files.length; pending++; update();
    queue = queue.catch(() => {}).then(async () => {
      let previousAdded = 0, previousFailed = 0;
      try {
        await addBatchFiles(state, files, message => {
          const file = files[previousAdded + previousFailed];
          const row = document.createElement('li'); row.textContent = message;
          if (file) {
            const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'btn btn-ghost'; retry.textContent = 'Retry';
            retry.addEventListener('click', () => {retry.disabled = true; add([file]);}); row.append(retry);
          }
          errors.append(row);
        }, result => {
          added += result.added - previousAdded; failed += result.failed - previousFailed;
          previousAdded = result.added; previousFailed = result.failed; update();
        });
      } finally {pending--; update(); if (root.isConnected && !root.querySelector('.batch-card-body')?.contains(document.activeElement)) render(); if (!pending && added) root.querySelector('#batch-workspace')?.scrollIntoView({behavior: 'smooth', block: 'start'});}
    });
  };
  const label = zone.querySelector('.batch-upload-label');
  label.addEventListener('click', event => {
    if (state.remainingSlots) return;
    event.preventDefault();
    showToast(state.vault?.remaining === 0 ? 'Your vault is full. Redeem a code or invite a friend to add more cards.' :
      'There is no room for another card in this batch.', 'warning');
  });
  label.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); if (state.remainingSlots) zone.querySelector('input').click(); else label.click();}
  });
  zone.addEventListener('dragover', event => {event.preventDefault(); if (state.remainingSlots) zone.classList.add('is-dragging');});
  zone.addEventListener('dragleave', event => {if (!zone.contains(event.relatedTarget)) zone.classList.remove('is-dragging');});
  zone.addEventListener('drop', event => {event.preventDefault(); event.stopPropagation(); zone.classList.remove('is-dragging'); add([...event.dataTransfer.files]);});
  return {add, get busy() {return pending > 0;}};
}
