import '../styles/vault-capacity.css';
import {escapeHTML as esc} from '../utils/format.js';
import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {catalogSelect} from './catalog-select.js';
import {showToast} from './toast.js';
import {initializeVaultCodeName} from './vault-code-name.js';
import {progressBar, updateProgressBar} from './progress-bar.js';

export async function getVaultCapacity() {
  return request('/api/vault-capacity');
}

async function request(path, data) {
  const options = data === undefined ? {} : {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)};
  const response = await fetch(path, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not complete the request.');
  return result;
}

export function capacityText(vault) {
  return vault.capacity === null ? `${vault.used} cards · Unlimited` : `${vault.used} / ${vault.capacity} cards · ${vault.remaining} available`;
}

export function updateCapacity(vault) {
  document.querySelectorAll('[data-vault-capacity]').forEach(node => {node.textContent = capacityText(vault);});
  document.querySelectorAll('[data-vault-capacity-profile]').forEach(node => renderCapacity(node, vault));
  window.dispatchEvent(new CustomEvent('vault-capacity-change', {detail:vault}));
}

function capacityDisplay(vault) {
  const total = vault.capacity === null ? 'Unlimited' : `/ ${esc(vault.capacity)} cards`;
  const remaining = vault.capacity === null ? 'Unlimited capacity' : `${esc(vault.remaining)} slots available`;
  return `<p class="vault-capacity-count"><strong>${esc(vault.used)}</strong> <span>${total}</span></p>
    ${vault.capacity === null ? '' : progressBar({label:'Vault capacity used', attribute:'data-vault-progress'})}
    <p class="vault-capacity-remaining">${remaining}</p>`;
}

function renderCapacity(node, vault) {
  node.innerHTML = capacityDisplay(vault);
  const bar = node.querySelector('[data-vault-progress]');
  if (bar) updateProgressBar(bar, vault.used, vault.capacity);
}

export function initializeProfileCapacity(vault) {
  const node = document.querySelector('[data-vault-capacity-profile]');
  if (node && vault) renderCapacity(node, vault);
}

export function profileCapacity(vault) {
  return `<section class="surface-card vault-profile-capacity"><h2>Vault capacity</h2><div class="vault-capacity-meter" data-vault-capacity-profile>${capacityDisplay(vault)}</div>
    <div class="vault-capacity-invite"><p>Invite a friend, both get <strong>+50 slots</strong>.</p>
    <div class="vault-capacity-actions"><button class="btn btn-ghost" type="button" data-vault-dialog="invite">Invite</button>
    <button class="btn btn-primary" type="button" data-vault-dialog="redeem">Redeem</button></div></div></section>`;
}

const titles = {invite:'Invite Friends', redeem:'Redeem Code', codes:'Create Codes'};
const codesApi = '/api/vault-codes';

function makeDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'two-choice-dialog vault-capacity-dialog';
  dialog.setAttribute('aria-labelledby', 'vault-capacity-title');
  dialog.innerHTML = `<button type="button" class="dialog-close" aria-label="Close">×</button>
    <h2 id="vault-capacity-title"></h2><div class="vault-capacity-body button-safe-scroll"></div>
    <p class="vault-capacity-status" role="status" hidden></p>`;
  dialog.querySelector('.dialog-close').onclick = () => dialog.close();
  dialog.onclose = () => { dialog.querySelectorAll('[data-code-select]').forEach(node => node._root?.unmount()); dialog.remove(); };
  return dialog;
}

export function initializeVaultCapacity() {
  document.querySelectorAll('[data-vault-dialog]').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelector('.account-trigger[aria-expanded="true"]')?.click();
      void openDialog(button.dataset.vaultDialog, button);
    });
  });
}

async function openDialog(kind, trigger) {
  const dialog = makeDialog();
  const body = dialog.querySelector('.vault-capacity-body');
  const status = dialog.querySelector('[role="status"]');
  const message = text => {status.textContent = text; status.hidden = !text;};
  dialog.querySelector('h2').textContent = titles[kind];
  dialog.dataset.kind = kind;
  dialog.addEventListener('close', () => {
    if (trigger.getClientRects().length) trigger.focus();
    else document.querySelector('.account-trigger')?.focus();
  });
  document.body.append(dialog);
  dialog.showModal();
  try {
    if (kind === 'invite') await showInvites(body);
    if (kind === 'redeem') showRedeem(body, message);
    if (kind === 'codes') await showCodes(body, message);
  } catch (cause) {message(cause.message);}
}

async function showInvites(body) {
  body.textContent = 'Loading your invitation link…';
  const {path, history} = await request('/api/vault-invites', {});
  const url = new URL(path, location.origin).href;
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '16px Arial';
  body.closest('dialog').style.setProperty('--invite-width', `${Math.ceil(measure.measureText(url).width + 226)}px`);
  body.innerHTML = `<p class="vault-invite-intro"><strong>You both get +50 card spaces</strong><br>When a friend joins through your link.</p>
    <div class="search-bar vault-invite-link"><textarea id="vault-invite-link" aria-label="Your invitation link" readonly rows="1" spellcheck="false">${esc(url)}</textarea>
    <button type="button">Copy link</button></div>
    <div class="vault-invite-history"><p>${history.length} joined · +${50 * history.length} cards</p>
    ${history.length ? `<ul>${history.map(row => `<li>${esc(row.name)} · ${date(row.createdAt)}</li>`).join('')}</ul>` : '<p>Your successful invitations will appear here.</p>'}</div>`;
  body.querySelector('button').onclick = () => copy(url);
}

async function copy(text) {
  try {await navigator.clipboard.writeText(text); showToast('Copied.', 'success');}
  catch {showToast('Select the text to copy it.', 'warning');}
}
const benefit = bonus => bonus === null ? 'Unlimited cards' : `+${bonus} cards`;
const date = value => new Date(value * 1000).toLocaleDateString();

function showRedeem(body, message) {
  body.innerHTML = `<form><label for="vault-redeem-code">Code</label>
    <div class="search-bar vault-redeem-input"><input id="vault-redeem-code" name="code" required maxlength="24" autocomplete="off"></div>
    <button class="btn btn-primary">Check code</button></form>`;
  const form = body.querySelector('form'), button = form.querySelector('button');
  let preview = '';
  form.code.oninput = () => {preview = ''; button.textContent = 'Check code'; message('');};
  form.onsubmit = async event => {
    event.preventDefault();
    const code = form.code.value.trim();
    button.disabled = true;
    form.code.readOnly = true;
    try {
      if (preview === code) {
        updateCapacity(await request(codesApi, {action:'redeem', code}));
        button.closest('dialog').close();
        showToast('Vault capacity updated.', 'success');
      } else {
        const {bonus} = await request(codesApi, {action:'preview', code});
        preview = code;
        button.textContent = 'Redeem';
        message(benefit(bonus));
      }
    } catch (cause) {message(cause.message);}
    finally {button.disabled = false; form.code.readOnly = false;}
  };
}

function mountCodeSelect(form, field, label, values) {
  const mount = form.querySelector(`[data-code-select="${field}"]`);
  mount._root = createRoot(mount);
  mount._root.render(createElement(catalogSelect, {field, label, idPrefix:'vault-code', maxLength:9,
    initialValue:values[0], showAllOnFocus:true, menuPlacement:'bottom', placeholder:'Select or enter a number',
    optionsFor:async (_field, query) => values.filter(value => value.toLowerCase().includes(query.toLowerCase())),
    onEdit:() => {}, onBlur:() => {}}));
}

function codeNumber(value) {
  if (value.trim().toLowerCase() === 'unlimited') return null;
  if (!/^[0-9]+$/.test(value.trim())) throw new Error('Enter a number or select Unlimited.');
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1 || number > 1000000) throw new Error('Enter a number between 1 and 1,000,000.');
  return number;
}

async function showCodes(body, message) {
  body.innerHTML = `<form><label for="vault-code-label">Name</label><div class="rounded-input"><input id="vault-code-label" name="label" maxlength="100" required></div>
    <div class="vault-code-quantities"><div><label for="vault-code-bonus-input">Extra cards</label><input type="hidden" id="vault-code-bonus" value="50"><div data-code-select="bonus"></div></div>
    <div><label for="vault-code-maxUses-input">Maximum uses</label><input type="hidden" id="vault-code-maxUses" value="10"><div data-code-select="maxUses"></div></div></div>
    <button class="btn btn-primary" data-create-code>Create code</button></form>
    <div data-created-code></div><div data-code-list role="region" aria-label="Created codes">Loading…</div>`;
  const form = body.querySelector('form'), list = body.querySelector('[data-code-list]');
  initializeVaultCodeName(form);
  mountCodeSelect(form, 'bonus', 'Extra cards', ['50','100','500','1000','Unlimited']);
  mountCodeSelect(form, 'maxUses', 'Maximum uses', ['10','50','100','500','1000','Unlimited']);
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('[data-create-code]');
    button.disabled = true;
    try {
      const result = await request(codesApi, {action:'create', label:form.elements.namedItem('label').value,
        bonus:codeNumber(form.querySelector('#vault-code-bonus').value), maxUses:codeNumber(form.querySelector('#vault-code-maxUses').value), expiresAt:null});
      const output = body.querySelector('[data-created-code]');
      output.innerHTML = `<label for="created-vault-code">Copy this code now</label><div class="rounded-input"><input readonly id="created-vault-code" value="${esc(result.code)}"></div><button type="button" class="btn btn-ghost">Copy code</button>`;
      output.querySelector('button').onclick = () => copy(result.code);
      message('');
      await listCodes(list, message);
    } catch (cause) {message(cause.message);}
    finally {button.disabled = false;}
  };
  await listCodes(list, message);
}

function codeStatus(code) {
  if (code.disabled) return 'Closed';
  if (code.expiresAt && code.expiresAt * 1000 <= Date.now()) return 'Expired';
  return code.maxUses !== null && code.used >= code.maxUses ? 'Used up' : 'Active';
}

async function listCodes(list, message) {
  const {codes} = await request(codesApi);
  list.classList.toggle('has-codes', codes.length > 0);
  list.innerHTML = codes.map(code => `<details data-code-id="${esc(code.id)}"><summary>${esc(code.label)} · ${benefit(code.bonus)} ·
    ${code.used} / ${code.maxUses === null ? 'Unlimited' : code.maxUses} · ${codeStatus(code)}${code.expiresAt ? ' · Expires ' + date(code.expiresAt) : ''}</summary><p data-code-history></p>
    ${codeStatus(code) === 'Active' ? '<button type="button" class="btn btn-ghost">Close code</button>' : ''}</details>`).join('') || '<p class="vault-code-empty">No codes created yet.</p>';
  list.querySelectorAll('details').forEach(row => {
    row.ontoggle = async () => {
      if (!row.open) return;
      const history = row.querySelector('[data-code-history]');
      try {
        const result = await request(`${codesApi}?id=${encodeURIComponent(row.dataset.codeId)}`);
        history.textContent = result.history.map(item => `${item.email || 'Former member'} · ${date(item.usedAt)}`).join(' | ') || 'No redemptions yet.';
      } catch (cause) {message(cause.message);}
    };
    const button = row.querySelector('button');
    if (button) button.onclick = async () => {
      if (!window.confirm('Close this code to future redemptions?')) return;
      button.disabled = true;
      try {await request(codesApi, {action:'disable', id:row.dataset.codeId}); await listCodes(list, message);}
      catch (cause) {message(cause.message); button.disabled = false;}
    };
  });
}
