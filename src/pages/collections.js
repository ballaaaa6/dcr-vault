import {animateTrash} from '../components/trash-button.js';
import {collectionsRequest} from '../store/collections.js';
import {escapeHTML as esc} from '../utils/format.js';
import {heartCheckbox} from '../components/heart-checkbox.js';
import {vaultImage} from '../components/card-item.js';
import {compareVaultCards, vaultSortSelect} from '../utils/vault-sort.js';
import {tooltip} from '../components/tooltip.js';
import {showToast} from '../components/toast.js';
import {listView, detailView, collectionItems} from './collections-view.js';
import {initializeCollectionSorting} from './collections-sorting.js';

let groups = [], cards = [], selectedId = '', deleteId = '', preview = false, deletePending = false, deleteAnimation = null;
const content = () => document.getElementById('collections-content');
const current = () => groups.find(group => group.id === selectedId);
const dialog = () => document.getElementById('collections-dialog');
const deleteDialog = () => document.getElementById('collections-delete-dialog');
function collectionPath(group) { return `/showcase/${encodeURIComponent(group.name)}`; }
function navigate(group) { history.pushState({}, '', group ? collectionPath(group) : '/showcase'); }
function draw() { if (content()) content().innerHTML = current() ? detailView(current(), cards, preview) : listView(groups, cards); }
async function refresh() { groups = (await collectionsRequest()).collections; draw(); }
function openDialog(title, body) {
  document.getElementById('collections-dialog-content').innerHTML = `<header><h2>${title}</h2></header>${body}`;
  if (!dialog().open) dialog().showModal();
}
function editDialog(group) {
  openDialog(group ? 'Edit showcase' : 'Create showcase', `<form id="collection-form" class="collections-form"><div class="form-field"><label for="collection-name">Name</label>${tooltip({id: 'collection-name-help', label: 'About showcase name', message: 'Use English letters and numbers only, without spaces.'})}<input id="collection-name" class="form-control" name="name" autofocus maxlength="120" required value="${esc(group?.name || '')}"></div><div class="form-field"><label for="collection-description">Description</label>${tooltip({id: 'collection-description-help', label: 'About showcase description', message: 'Optionally describe this showcase. The description is visible to anyone with its share link.'})}<textarea id="collection-description" class="form-control" name="description" maxlength="500">${esc(group?.description || '')}</textarea></div><div class="collections-actions collections-form-actions"><button class="btn btn-primary" type="submit">Save</button></div></form>`);
}
function addDialog() {
  const group = current();
  const sorted = [...cards].sort((a, b) => compareVaultCards(a, b, 'date-desc'));
  const rows = sorted.map(card => `<label data-favorite="${Boolean(card.isFavorite)}">${heartCheckbox(`name="card" value="${esc(card.id)}" ${group.cardIds.includes(card.id) ? 'checked' : ''}`)}<span><strong>${esc(card.name)}</strong><small>Cert ${esc(card.certNumber || '')}</small></span><span class="label-card-image">${vaultImage(card, 'label-image-empty', 'No photo')}</span></label>`).join('');
  openDialog('Choose from Vault', `<form id="collection-cards-form"><p class="muted label-dialog-description">Select the cards you want in this showcase.</p><div class="label-vault-toolbar"><label class="label-select-all">${heartCheckbox(`data-collection-select-all ${cards.length ? '' : 'disabled'}`)} Select all</label><label class="favorite-picker-filter">${heartCheckbox('data-favorite-only')} Favorites</label>${vaultSortSelect('collection-vault-sort')}</div><div class="label-vault-list">${rows || '<p>No cards in your vault.</p>'}</div><div class="label-controls label-vault-actions"><button class="btn btn-primary" type="submit">Save selection</button></div></form>`);
  updatePickerSelection();
}
function updatePickerSelection() {
  const all = dialog().querySelector('[data-collection-select-all]');
  if (!all) return;
  const boxes = [...dialog().querySelectorAll('.label-vault-list label:not([hidden]) input')];
  all.disabled = !boxes.length;
  const count = boxes.filter(box => box.checked).length;
  all.checked = boxes.length > 0 && count === boxes.length;
  all.indeterminate = count > 0 && count < boxes.length;
}
function changePicker(event) {
  const list = dialog().querySelector('.label-vault-list');
  if (!list) return;
  if (event.target.id === 'collection-vault-sort') {
    const byId = new Map(cards.map(card => [card.id, card]));
    [...list.querySelectorAll('label')].sort((a, b) => compareVaultCards(byId.get(a.querySelector('input').value), byId.get(b.querySelector('input').value), event.target.value)).forEach(row => list.append(row));
  }
  if (event.target.matches('[data-favorite-only]')) list.querySelectorAll('label').forEach(row => { row.hidden = event.target.checked && row.dataset.favorite !== 'true'; });
  if (event.target.matches('[data-collection-select-all]')) list.querySelectorAll('label:not([hidden]) input').forEach(box => { box.checked = event.target.checked; });
  if (event.target.matches('[data-collection-select-all], [data-favorite-only], .label-vault-list input')) updatePickerSelection();
}
function shareDialog() {
  const group = current(), enabled = Boolean(group.shareEnabled);
  const link = group.shareToken ? `${location.origin}/showcase/${encodeURIComponent(group.name.replace(/[^a-zA-Z0-9]/g, '') || 'collection')}/${group.shareToken}` : '';
  const status = enabled ? 'Public' : 'Private';
  openDialog('Share showcase', `<div class="collections-share"><p>Anyone with the link can view and forward selected cards and their public details. Prices, notes and storage locations stay private. Turning off sharing pauses this link. Creating a new link replaces it. Public certificates and their photos stay accessible through certificate lookup.</p><div class="search-bar collections-share-link ${enabled ? '' : 'is-disabled'}"><input id="collection-share-link" aria-label="Share link" readonly value="${esc(link)}" placeholder="Turn on sharing to create a link"><button type="button" data-action="copy" ${enabled ? '' : 'disabled'}>Copy</button></div>${group.shareToken ? '<button type="button" class="btn btn-ghost" data-action="rotate-share">Create new link</button>' : ''}</div>`);
  dialog().querySelector('header').insertAdjacentHTML('beforeend', `<label class="relative inline-flex items-center cursor-pointer collections-share-toggle">
  <input type="checkbox" value="" class="sr-only peer" role="switch" aria-label="Showcase privacy: ${status}" aria-describedby="share-status" data-share-switch ${enabled ? '' : 'checked'}>
  <div class="group peer ring-0 bg-rose-400  rounded-full outline-none duration-300 after:duration-300 w-24 h-12  shadow-md peer-checked:bg-emerald-500  peer-focus:outline-none  after:content-[''] after:rounded-full after:absolute after:bg-gray-50 after:outline-none after:h-10 after:w-10 after:top-1 after:left-1 after:flex after:justify-center after:items-center peer-checked:after:translate-x-12 peer-hover:after:scale-95">
    <svg class="absolute  top-1 left-12 stroke-gray-900 w-10 h-10" height="100" preserveAspectRatio="xMidYMid meet" viewBox="0 0 100 100" width="100" x="0" xmlns="http://www.w3.org/2000/svg" y="0">
 <path class="svg-fill-primary" d="M50,18A19.9,19.9,0,0,0,30,38v8a8,8,0,0,0-8,8V74a8,8,0,0,0,8,8H70a8,8,0,0,0,8-8V54a8,8,0,0,0-8-8H38V38a12,12,0,0,1,23.6-3,4,4,0,1,0,7.8-2A20.1,20.1,0,0,0,50,18Z">
 </path>
</svg>
    <svg class="absolute top-1 left-1 stroke-gray-900  w-10 h-10" height="100" preserveAspectRatio="xMidYMid meet" viewBox="0 0 100 100" width="100" x="0" xmlns="http://www.w3.org/2000/svg" y="0">
 <path d="M30,46V38a20,20,0,0,1,40,0v8a8,8,0,0,1,8,8V74a8,8,0,0,1-8,8H30a8,8,0,0,1-8-8V54A8,8,0,0,1,30,46Zm32-8v8H38V38a12,12,0,0,1,24,0Z" fill-rule="evenodd">
 </path>
</svg>
  </div><span id="share-status" class="collections-share-status" role="tooltip">${status}</span>
</label>`);
}
async function updateMembership(next) {
  const group = current();
  await collectionsRequest('PUT', {id: group.id, add: next.filter(id => !group.cardIds.includes(id)), remove: group.cardIds.filter(id => !next.includes(id))});
  await refresh();
}
async function saveForm(form) {
  const data = new FormData(form), name = String(data.get('name')).trim(), description = String(data.get('description')).trim();
  if (!name) throw new Error('Enter a showcase name.');
  let id = selectedId;
  if (!id) id = (await collectionsRequest('POST', {name})).collection.id;
  await collectionsRequest('PATCH', {id, name, description});
  selectedId = id; dialog().close(); await refresh(); history.replaceState({}, '', collectionPath(current())); showToast('Showcase saved.', 'success');
}
async function handleAction(action) {
  if (action === 'create') return editDialog();
  if (action === 'edit') return editDialog(current());
  if (action === 'add') return addDialog();
  if (action === 'share') return shareDialog();
  if (action === 'back') { selectedId = ''; preview = false; navigate(); return draw(); }
  if (action === 'preview') { preview = !preview; return draw(); }
  if (action === 'copy') { await navigator.clipboard.writeText(document.getElementById('collection-share-link').value); return showToast('Link copied.', 'success'); }
  if (action === 'enable-share' || action === 'disable-share') { await collectionsRequest('PATCH', {id: selectedId, share: action === 'enable-share'}); await refresh(); shareDialog(); dialog().querySelector('[data-share-switch]').focus(); return; }
  if (action === 'rotate-share') {
    const group = current();
    if (!window.confirm('Create a new link? Anyone with the previous link will need the new one.')) return;
    await collectionsRequest('PATCH', {id: group.id, rotateShareLink: true, shareToken: group.shareToken});
    await refresh(); shareDialog(); dialog().querySelector('[data-action="rotate-share"]')?.focus();
    return;
  }
  if (action === 'delete') return openDeleteConfirmation(selectedId);
  if (action === 'confirm-delete') return confirmDelete();
}
async function confirmDelete() {
  if (deletePending) return;
  deletePending = true;
  const modal = deleteDialog(), controls = modal.querySelectorAll('button');
  controls.forEach(button => { button.disabled = true; });
  try {
    await collectionsRequest('DELETE', {id: deleteId});
    if (selectedId === deleteId) { selectedId = ''; navigate(); }
    deleteId = ''; modal.close();
    await deleteAnimation;
    await refresh(); showToast('Showcase deleted.', 'success');
  } finally {
    deletePending = false;
    controls.forEach(button => { button.disabled = false; });
  }
}
function openDeleteConfirmation(id) {
  deleteId = id;
  document.getElementById('collections-delete-title').textContent = `Delete ${groups.find(group => group.id === id)?.name || 'showcase'}?`;
  deleteDialog().showModal();
}
async function handleClick(event) {
  const target = event.target.closest('button'); if (!target) return;
  if (target.hasAttribute('data-close')) return target.closest('dialog').close();
  if (target.dataset.deleteId) {
    target.disabled = true;
    try { deleteAnimation = animateTrash(target, () => new Promise(resolve => {
      deleteDialog().addEventListener('close', resolve, {once: true});
      openDeleteConfirmation(target.dataset.deleteId);
    })); await deleteAnimation; } finally { target.disabled = false; deleteAnimation = null; }
    return;
  }
  if (target.dataset.groupAction) { selectedId = target.dataset.groupId; navigate(current()); draw(); return handleAction(target.dataset.groupAction); }
  if (target.dataset.open) { selectedId = target.dataset.open; navigate(current()); return draw(); }
  if (target.dataset.action) { target.closest('details')?.removeAttribute('open'); return handleAction(target.dataset.action); }

}
export function initializeCollections(initialGroups, initialCards, ownerCollection) {
  groups = initialGroups; cards = initialCards;
  let name = ''; try { name = decodeURIComponent(ownerCollection || ''); } catch {}
  selectedId = groups.find(group => group.name.toLowerCase() === name.toLowerCase())?.id || ''; preview = false; draw();
  const page = document.querySelector('.collections-page');
  deleteDialog().addEventListener('cancel', event => { if (deletePending) event.preventDefault(); });
  initializeCollectionSorting(page, async ids => {
    if (current()) await collectionsRequest('PATCH', {id: selectedId, cardOrder: ids});
    else {
      const visible = new Set(ids); let index = 0;
      const order = groups.map(group => visible.has(group.id) ? ids[index++] : group.id);
      await collectionsRequest('PATCH', {order});
      groups = order.map(id => groups.find(group => group.id === id));
      const select = page.querySelector('#collections-sort'); select.value = 'custom';
      const control = select.nextElementSibling; control.querySelector('[data-dropdown-current]').textContent = 'Custom order';
      control.querySelector('summary').setAttribute('aria-label', 'Sort showcases: Custom order');
      control.querySelectorAll('[data-dropdown-value]').forEach(option => option.setAttribute('aria-checked', String(option.dataset.dropdownValue === 'custom')));
    }
    if (current()) current().cardIds = ids;
  });
  page.addEventListener('click', event => { handleClick(event).catch(error => showToast(error.message, 'error')); });
  const filterList = () => {
    const query = page.querySelector('#collections-search').value.trim().toLocaleLowerCase();
    const sort = page.querySelector('#collections-sort').value;
    const filtered = groups.filter(group => group.name.toLocaleLowerCase().includes(query));
    if (sort !== 'custom') filtered.sort((a, b) => sort === 'count' ? b.cardIds.length - a.cardIds.length || a.name.localeCompare(b.name) : a.name.localeCompare(b.name));
    page.querySelector('#collections-list').innerHTML = collectionItems(filtered, cards);
  };
  page.addEventListener('input', event => {
    if (event.target.id === 'collections-search') filterList();
    if (event.target.id === 'collection-name') event.target.value = event.target.value.replace(/[^a-zA-Z0-9]/g, '');
  });
  page.addEventListener('change', event => { if (event.target.matches('[data-share-switch]')) handleAction(event.target.checked ? 'disable-share' : 'enable-share').catch(error => { shareDialog(); showToast(error.message, 'error'); }); if (event.target.id === 'collections-sort') filterList(); changePicker(event); });
  page.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const operation = form.id === 'collection-form' ? saveForm(form) : updateMembership(new FormData(form).getAll('card')).then(() => dialog().close());
    operation.catch(error => showToast(error.message, 'error'));
  });
}
