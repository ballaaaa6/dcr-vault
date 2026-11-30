import '../styles/manage-codes.css';
import {trashButton, animateTrash} from '../components/trash-button.js';
import {dropdown} from '../components/dropdown.js';
import {mountCodeSelect, codeNumber} from '../components/vault-capacity.js';
import {initializeVaultCodeName} from '../components/vault-code-name.js';
import {showToast} from '../components/toast.js';
import {escapeHTML as esc} from '../utils/format.js';
import {usageResultsSkeleton} from '../components/page-skeleton.js';

const api = '/api/vault-codes';
const status = code => code.disabled ? 'Closed' : code.expiresAt && code.expiresAt * 1000 <= Date.now() ? 'Expired' : code.maxUses !== null && code.used >= code.maxUses ? 'Used up' : 'Active';
const date = value => new Date(value * 1000).toLocaleDateString();
async function request(url, data) {
  const response = await fetch(url, data ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)} : {});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not complete the request.');
  return result;
}

export function manageCodes() {
  return `<main class="app-page manage-codes"><header class="page-heading codes-heading"><div><h1>Manage Codes</h1><p class="page-description">Create and manage codes for extra vault capacity.</p></div><button class="btn btn-primary" type="button" data-open-create>+ Create</button></header>
    <section class="surface-card codes-create" hidden><h2>Create code</h2><form><label for="vault-code-label">Name</label><div class="rounded-input"><input id="vault-code-label" name="label" maxlength="100" required></div>
    <div class="vault-code-quantities"><div><label for="vault-code-bonus-input">Extra cards</label><input type="hidden" id="vault-code-bonus" value="50"><div data-code-select="bonus"></div></div><div><label for="vault-code-maxUses-input">Maximum uses</label><input type="hidden" id="vault-code-maxUses" value="10"><div data-code-select="maxUses"></div></div></div>
    <div class="codes-actions"><button class="btn btn-ghost" type="button" data-cancel-create>Cancel</button><button class="btn btn-primary">Create code</button></div></form></section>
    <section class="surface-card"><div class="codes-toolbar">${dropdown({id:'codes-status',label:'Status',options:[['all','All statuses'],['Active','Active'],['Used up','Used up'],['Closed','Closed'],['Expired','Expired']],value:'all'})}${dropdown({id:'codes-sort',label:'Sort',options:[['new','Newest first'],['old','Oldest first'],['name','Name']],value:'new'})}<div class="search-bar"><input type="search" data-search aria-label="Search names or codes" placeholder="Search names or codes"></div></div><div data-codes-list role="region" aria-label="Created codes" aria-live="polite">${usageResultsSkeleton()}</div></section><dialog class="two-choice-dialog" data-close-dialog aria-labelledby="close-code-title" aria-describedby="close-code-description"><button class="dialog-close" type="button" data-dialog-cancel aria-label="Close">×</button><h2 id="close-code-title">Close code?</h2><p id="close-code-description" class="two-choice-description">This code can no longer be redeemed.</p><div class="two-choice-actions"><button class="btn btn-ghost" type="button" data-dialog-cancel autofocus>Cancel</button><button class="btn btn-primary" type="button" data-dialog-confirm>Close code</button></div></dialog></main>`;
}

export function initializeManageCodes() {
  const page = document.querySelector('.manage-codes');
  const create = page.querySelector('.codes-create'), form = create.querySelector('form');
  const list = page.querySelector('[data-codes-list]');
  let codes = [];
  page.querySelector('[data-open-create]').onclick = () => {create.hidden = false; form.elements.label.focus();};
  page.querySelector('[data-cancel-create]').onclick = () => {create.hidden = true; page.querySelector('[data-open-create]').focus();};
  initializeVaultCodeName(form);
  mountCodeSelect(form, 'bonus', 'Extra cards', ['50','100','500','1000','Unlimited']);
  mountCodeSelect(form, 'maxUses', 'Maximum uses', ['1','10','50','100','500','1000','Unlimited']);
  const render = () => renderCodes(list, codes, page, load);
  async function load() {
    try {codes = (await request(api)).codes; render();}
    catch (error) {list.textContent = error.message;}
  }
  page.querySelector('[data-search]').addEventListener('input', render);
  page.querySelectorAll('.codes-toolbar select').forEach(select => select.addEventListener('change', render));
  form.onsubmit = event => createCode(event, page, form, load);
  load();
}

async function createCode(event, page, form, load) {
  event.preventDefault();
  const button = form.querySelector('[type="submit"], button:not([type])');
  button.disabled = true;
  try {
    const result = await request(api, {action:'create', label:form.elements.label.value, bonus:codeNumber(form.querySelector('#vault-code-bonus').value), maxUses:codeNumber(form.querySelector('#vault-code-maxUses').value), expiresAt:null});
    page.querySelector('.codes-create').hidden = true;
    try {await navigator.clipboard.writeText(result.code); showToast('Code created and copied.', 'success');}
    catch {showToast('Code created. Use Copy code in the list to copy it.', 'warning');}
    await load();
  } catch (error) {showToast(error.message, 'error');}
  finally {button.disabled = false;}
}

function renderCodes(list, codes, page, load) {
  const query = page.querySelector('[data-search]').value.trim().toLowerCase();
  const filter = page.querySelector('#codes-status').value, sort = page.querySelector('#codes-sort').value;
  const visible = codes.filter(code => (code.label.toLowerCase().includes(query) || (code.code || '').toLowerCase().includes(query)) && (filter === 'all' || status(code) === filter));
  if (sort === 'old') visible.reverse();
  if (sort === 'name') visible.sort((a,b) => a.label.localeCompare(b.label));
  list.innerHTML = visible.map(code => codeCard(code)).join('') || `<p>${codes.length ? 'No matching codes.' : 'No codes created yet.'}</p>`;
  list.querySelectorAll('.code-row').forEach(row => bindRow(row, load, codes));
}

function codeCard(code) {
  const state = status(code), stateClass = state.toLowerCase().replace(' ', '-');
  return `<article class="code-row ${state === 'Closed' ? 'is-closed' : ''}" data-code-id="${esc(code.id)}"><div class="code-card-main"><button type="button" class="code-card-toggle" aria-expanded="false"><span class="code-identity"><strong>${esc(code.label)}</strong><span class="code-value">${code.code ? esc(code.code) : 'Code unavailable'}</span></span><span>${code.bonus === null ? 'Unlimited cards' : `+${esc(code.bonus)} cards`}</span><span>${esc(code.used)} / ${code.maxUses === null ? 'Unlimited' : esc(code.maxUses)}</span><span class="code-status is-${stateClass}">${state}</span></button><div class="code-card-actions"><button class="btn btn-ghost" type="button" data-copy>Copy code</button>${state === 'Active' ? '<button class="code-close" type="button" data-close aria-label="Close code">×</button>' : state === 'Closed' ? trashButton({label:'Delete code', className:'code-delete', attributes:'data-delete'}) : '<span class="code-action-placeholder"></span>'}</div></div><div class="code-details" hidden><div data-history aria-live="polite">Loading…</div>${code.expiresAt ? `<p>Expires ${esc(date(code.expiresAt))}</p>` : ''}</div></article>`;
}

function bindRow(row, load, codes) {
  const details = row.querySelector('.code-details');
  const toggle = row.querySelector('.code-card-toggle');
  toggle.onclick = async () => {
    details.hidden = !details.hidden;
    toggle.setAttribute('aria-expanded', String(!details.hidden));
    if (details.hidden) return;
    const history = row.querySelector('[data-history]');
    try {const result = await request(`${api}?id=${encodeURIComponent(row.dataset.codeId)}`); history.innerHTML = result.history.length ? `<ul>${result.history.map(item => `<li>${esc(item.email || 'Former member')} · ${esc(date(item.usedAt))}</li>`).join('')}</ul>` : '<p class="code-empty">No redemptions yet.</p>';}
    catch (error) {history.textContent = error.message;}
  };
  row.querySelector('[data-copy]').onclick = async () => {
    const code = codes.find(item => item.id === row.dataset.codeId)?.code;
    if (!code) return showToast('This older code cannot be recovered.', 'warning');
    try {await navigator.clipboard.writeText(code); showToast('Code copied.', 'success');}
    catch {showToast('Could not copy the code.', 'error');}
  };
  const deleteButton = row.querySelector('[data-delete]');
  if (deleteButton) deleteButton.onclick = async () => {
    deleteButton.disabled = true;
    try {await animateTrash(deleteButton, () => request(api, {action:'delete', id:row.dataset.codeId})); await load();}
    catch (error) {deleteButton.disabled = false; showToast(error.message, 'error');}
  };
  const button = row.querySelector('[data-close]');
  if (button) button.onclick = async () => {
    if (!await confirmClose()) return;
    button.disabled = true;
    try {await request(api, {action:'disable', id:row.dataset.codeId}); await load(); showToast('Code closed.', 'success');}
    catch (error) {button.disabled = false; showToast(error.message, 'error');}
  };
}

function confirmClose() {
  const dialog = document.querySelector('[data-close-dialog]');
  return new Promise(resolve => {
    dialog.querySelectorAll('[data-dialog-cancel]').forEach(button => button.onclick = () => dialog.close('cancel'));
    dialog.querySelector('[data-dialog-confirm]').onclick = () => dialog.close('confirm');
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), {once:true});
    dialog.returnValue = 'cancel';
    dialog.showModal();
  });
}
