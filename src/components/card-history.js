import {getCardHistory} from '../store/cards.js';
import {escapeHTML} from '../utils/format.js';

let historyRequestId = 0;

export const historyDialog = () => `<dialog class="content-dialog history-dialog" aria-labelledby="history-title">
  <button class="dialog-close content-dialog__close" type="button" data-history-close aria-label="Close">×</button>
  <div class="content-dialog__panel history-content"><h2 id="history-title">History</h2><p class="history-card" data-history-card></p>
  <div data-history-list aria-live="polite"></div><button class="btn btn-ghost" type="button" data-history-more hidden>Load more</button>
  <p class="history-note">Only you can see this history.</p></div></dialog>`;

function valueText(value) {
  if (value === null || value === undefined || value === '') return 'Not set';
  if (typeof value === 'string' && value.startsWith('[')) {
    try { const parsed = JSON.parse(value); if (Array.isArray(parsed)) return parsed.join(', ') || 'Not set'; } catch {}
  }
  return String(value);
}

function renderEvent(event) {
  const date = new Date(event.occurredAt * 1000).toLocaleString('en-GB', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false});
  const title = event.kind === 'created' ? 'Added to Vault' : event.kind === 'imported' ? 'Imported to Vault' : 'Card updated';
  const changes = (event.changes || []).map(change => change.label === 'Notes'
    ? '<div class="history-change">Notes updated</div>'
    : `<div class="history-change"><span>${escapeHTML(change.label)}</span><p>${escapeHTML(valueText(change.before))} → ${escapeHTML(valueText(change.after))}</p></div>`).join('');
  return `<article class="history-event"><time>${escapeHTML(date)}</time><strong>${title}</strong>${changes}</article>`;
}

export function openHistory(card) {
  const dialog = document.querySelector('.history-dialog');
  const list = dialog.querySelector('[data-history-list]');
  const more = dialog.querySelector('[data-history-more]');
  let cursor = '';
  historyRequestId += 1;
  dialog.querySelector('[data-history-card]').textContent = `${card.name} · ${card.cardNumber || card.certNumber}`;
  dialog.querySelector('[data-history-close]').onclick = () => dialog.close();
  dialog.onclose = () => { historyRequestId += 1; document.querySelector('.vault-menu summary')?.focus(); };
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  dialog.showModal();
  const load = async (append = false) => {
    const sequence = ++historyRequestId;
    more.hidden = true;
    if (!append) list.innerHTML = '<div class="sk-page" role="status"><span class="sr-only">Loading history…</span><span class="skeleton sk-bar sk-medium" aria-hidden="true"></span><span class="skeleton sk-bar" aria-hidden="true"></span></div>';
    try {
      const result = await getCardHistory(card.id, append ? cursor : '');
      if (sequence !== historyRequestId || !dialog.open) return;
      if (!append) list.innerHTML = '';
      list.insertAdjacentHTML('beforeend', result.events.map(renderEvent).join(''));
      cursor = result.nextCursor || '';
      more.hidden = !cursor;
      more.textContent = 'Load more';
      more.onclick = () => load(true);
    } catch {
      if (sequence !== historyRequestId || !dialog.open) return;
      if (!append) list.innerHTML = '<p role="status">History could not be loaded.</p>';
      more.hidden = false;
      more.textContent = 'Try again';
      more.onclick = () => load(append);
    }
  };
  load();
}
