import {escapeHTML} from '../utils/format.js';
import {showToast} from './toast.js';

export function notificationsMarkup() {
  return `<div class="notifications"><button class="notifications-trigger" type="button" aria-label="Notifications" aria-expanded="false" aria-controls="notifications-panel"><svg class="notification-bell" viewBox="0 0 24 24" aria-hidden="true"><g class="bell-shell"><path class="bell-handle" d="M10.8 4.8V4a1.2 1.2 0 0 1 2.4 0v.8"/><path class="bell-body" d="M5.5 17.5C7 15.8 7 14 7 10a5 5 0 0 1 10 0c0 4 0 5.8 1.5 7.5Z"/><path class="bell-highlight" d="M8.6 10.3c0-2.2 1.2-3.7 2.9-3.9"/><path class="bell-rim" d="M5.5 17.5h13"/></g><g class="bell-clapper"><path class="bell-body" d="M10 19.3h4a2 2 0 0 1-4 0Z"/></g></svg><span class="notifications-count" hidden></span></button><section class="notifications-panel" id="notifications-panel" aria-label="Notifications" hidden><h2>Notifications</h2><div class="notifications-list" aria-live="polite"><p class="notifications-empty">Loading...</p></div><div class="notifications-confirm" hidden><span>Delete all notifications?</span><button type="button" data-notification-cancel>Cancel</button><button type="button" data-notification-confirm>Delete</button></div><div class="notifications-footer"><button type="button" data-notification-read>Mark all as read</button><button type="button" data-notification-delete>Delete all</button></div></section></div>`;
}

async function request(action, id) {
  const response = await fetch('/api/notifications', action ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({action, id})} : {});
  if (!response.ok) throw new Error('Unable to load notifications.');
  return response.json();
}

function draw(root, items) {
  const unread = items.filter(item => !item.read_at).length;
  const count = root.querySelector('.notifications-count');
  count.hidden = !unread;
  count.textContent = unread > 99 ? '99+' : String(unread);
  root.querySelector('.notifications-trigger').setAttribute('aria-label', unread ? `Notifications, ${unread} unread` : 'Notifications');
  root.querySelector('.notifications-list').innerHTML = items.length ? items.map(item => item.details ? `<div class="notification-item report-notification ${item.read_at ? '' : 'is-unread'}"><button type="button" data-notification-open="${escapeHTML(item.id)}"><strong>${escapeHTML(item.message)}</strong><span>${escapeHTML(item.card_name)} · Cert ${escapeHTML(item.cert_number)}</span><span>${escapeHTML(item.details)}</span><small>${escapeHTML(new Date(item.created_at * 1000).toLocaleString())}</small></button><button type="button" class="notification-full" data-notification-full="${escapeHTML(item.id)}">View full message</button></div>` : `<div class="notification-item ${item.read_at ? '' : 'is-unread'}"><span>${escapeHTML(item.message)}</span></div>`).join('') : '<p class="notifications-empty">No notifications</p>';
  root.querySelector('[data-notification-read]').disabled = !unread;
  root.querySelector('[data-notification-delete]').disabled = !items.length;
}

export function bindNotifications() {
  const root = document.querySelector('.notifications');
  if (!root) return;
  const trigger = root.querySelector('.notifications-trigger');
  const panel = root.querySelector('.notifications-panel');
  const confirm = root.querySelector('.notifications-confirm');
  let items = [];
  const refresh = async () => { items = (await request()).notifications; draw(root, items); };
  const close = () => { panel.hidden = true; confirm.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
  refresh().catch(() => { root.querySelector('.notifications-list').textContent = 'Unable to load notifications.'; });
  root.querySelector('.notifications-list').addEventListener('click', async event => {
    const button = event.target.closest('[data-notification-open], [data-notification-full]');
    if (!button) return;
    const id = button.dataset.notificationOpen || button.dataset.notificationFull;
    const item = items.find(entry => entry.id === id);
    if (!item) return;
    button.disabled = true;
    try {
      await request('read-one', id);
      if (button.dataset.notificationFull) {
        await refresh();
        const dialog = document.createElement('dialog');
        dialog.className = 'notification-message-dialog two-choice-dialog';
        dialog.innerHTML = `<button type="button" class="dialog-close" aria-label="Close">×</button><h2>Report details</h2><p class="notification-message-text"></p>`;
        dialog.querySelector('p').textContent = item.details;
        document.body.append(dialog); dialog.querySelector('button').onclick = () => dialog.close();
        dialog.addEventListener('close', () => dialog.remove()); dialog.showModal();
      } else if (!item.card_exists) { await refresh(); showToast('This card is no longer in your vault.', 'warning'); }
      else location.href = `/vault?id=${encodeURIComponent(item.card_id)}&report=${encodeURIComponent(id)}`;
    } catch { button.disabled = false; showToast('Unable to update notification. Please try again.', 'error'); }
  });
  trigger.addEventListener('click', () => { const open = panel.hidden; if (!open) return close(); panel.hidden = false; trigger.setAttribute('aria-expanded', 'true'); trigger.classList.remove('is-ringing'); void trigger.offsetWidth; trigger.classList.add('is-ringing'); refresh().catch(() => showToast('Unable to load notifications.', 'error')); });
  root.querySelector('[data-notification-delete]').addEventListener('click', () => { confirm.hidden = false; root.querySelector('[data-notification-cancel]').focus(); });
  root.querySelector('[data-notification-cancel]').addEventListener('click', () => { confirm.hidden = true; root.querySelector('[data-notification-delete]').focus(); });
  for (const [selector, action] of [['[data-notification-read]', 'read-all'], ['[data-notification-confirm]', 'delete-all']]) root.querySelector(selector).addEventListener('click', async event => { event.currentTarget.disabled = true; try { await request(action); confirm.hidden = true; await refresh(); } catch { event.currentTarget.disabled = false; showToast('Unable to update notifications.', 'error'); } });
  document.addEventListener('click', event => { if (!root.contains(event.target)) close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { close(); trigger.focus(); } });
}
