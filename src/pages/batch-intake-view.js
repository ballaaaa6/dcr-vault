import {batchReady, batchSaveHint} from './batch-intake-validation.js';
import {heartCheckbox} from '../components/heart-checkbox.js';
import {escapeHTML as esc} from '../utils/format.js';
import {dropdown} from '../components/dropdown.js';
import {CONDITION_OPTIONS, conditionOptionLabel} from '../utils/label-options.js';
import {CARD_CORNERS} from '../utils/card-corners.js';
import {intakeImageUrl} from '../store/intake-batches.js';
import {emptyPhotoMarkup, photoHelp, photoUploadIcon} from './intake-photo-markup.js';
import {intakeTooltip} from './intake-tooltip.js';
import {tooltip} from '../components/tooltip.js';
import {cornerSwitchIcon} from '../components/corner-switch.js';
import {progressBar} from '../components/progress-bar.js';

const fields = [['game','Card game','Choose card game'], ['language','Language','e.g. English'], ['year','Year','e.g. 1999'],
  ['setName','Set','e.g. Base Set'], ['cardNumber','Card number','e.g. 4'], ['name','Name','e.g. Charizard'], ['rarity','Rarity','e.g. Rare']];
const labels = {idle:'Not identified', queued:'In queue', reading:'Analyzing…', review:'Review details', failed:'Needs attention', cancelled:'Cancelled'};
const readingErrors = {quota:'Reading quota reached. Try again later.', timeout:'Reading timed out. Try again.', network_error:'Reading service unavailable. Try again.',
  upstream:'Reading service unavailable. Try again.', storage_unavailable:'Image storage unavailable. Try again.',
  image_missing:'Front image is missing. Upload it again.', image_invalid:'Front image could not be read. Upload it again.',
  card_unreadable:'Card could not be read. Enter details or try again.', ambiguous_batch:'Reading could not be matched. Try again.',
  lease_expired:'Reading stopped. Try again.', workflow_start_failed:'Reading could not start. Try again.', draft_conflict:'Card changed during reading. Try again.'};

export function batchIntakeMarkup() {
  return `<main class="app-page intake-page batch-intake-page"><header class="page-heading"><h1>Add a card to your vault</h1>
    <p class="page-description">Card details and photos appear on the public certificate; your vault details remain private.</p></header>
    <section class="batch-add-bar is-empty" data-front-drop><label class="batch-upload-label" for="batch-front-input" tabindex="0" role="button"><span class="batch-upload-icon">${photoUploadIcon()}</span><strong data-front-title>Add front images</strong><span data-front-description>Click to choose files or drag them here. Each front image starts a new card.</span><span data-front-capacity>Up to 50 images per batch.</span><span class="batch-upload-format">JPG, PNG or WebP · up to 10 MB each</span></label>
    <input id="batch-front-input" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden><div class="front-upload-status" hidden><p role="status" aria-live="polite" data-front-status></p>${progressBar({label:'Front image upload progress', attribute:'data-front-progress'})}<ul data-front-errors></ul></div></section>
    <ol class="batch-upload-steps"><li><strong>Upload front images</strong><span>Use one clear photo of the full front per card.</span></li><li><strong>Identify and review</strong><span>Run identification, check the details, and add back photos if you have them.</span></li><li><strong>Save to your vault</strong><span>Add cards once their details are ready.</span></li></ol>
    <div id="batch-picker"></div><div id="batch-workspace" hidden><div class="batch-heading"><div id="batch-heading-details"><h2>Your cards <span id="batch-count"></span></h2><p id="batch-summary" aria-live="polite"></p></div><div class="batch-heading-actions">
    <button class="btn btn-primary" type="button" data-batch-action="identify-all">Identify cards</button></div></div>
    <div class="batch-progress"><div><strong>Identification progress</strong><span id="batch-progress-text"></span></div>${progressBar({id:'batch-progress', label:'Identification progress'})}</div>
    <div class="batch-filter" aria-label="Filter cards"><button type="button" data-batch-filter="all" aria-pressed="true">All <span>(0)</span></button><button type="button" data-batch-filter="review" aria-pressed="false">To review <span>(0)</span></button><button type="button" data-batch-filter="failed" aria-pressed="false">Needs attention <span>(0)</span></button><button type="button" data-batch-filter="saved" aria-pressed="false">Saved <span>(0)</span></button></div>
    <div id="batch-items"></div><p id="batch-empty" hidden>No cards in this view.</p>
    <div class="batch-bulk"><label>${heartCheckbox('id="batch-select-all"')} Select all unsaved</label><span id="batch-selected-count">0 selected</span><button class="batch-select-ready" type="button" data-batch-action="select-ready">Select ready</button>
    <div><button class="btn btn-ghost" type="button" data-batch-action="remove-selected" disabled>Remove selected</button><button class="btn btn-primary" type="button" data-batch-action="save-selected" disabled>Add selected cards</button></div></div>
    <p class="batch-draft-note">Drafts are private and expire after seven days of inactivity.</p></div>
    <dialog class="photo-viewer" id="batch-photo-viewer" aria-label="Card image preview"><button class="dialog-close photo-viewer-close" type="button" data-batch-close-photo aria-label="Close preview">×</button><img alt=""></dialog>
    <dialog id="batch-confirm" class="two-choice-dialog" aria-labelledby="batch-confirm-title" aria-describedby="batch-confirm-description"><button class="dialog-close" type="button" data-batch-confirm="cancel" aria-label="Close">×</button><h2 id="batch-confirm-title"></h2><p id="batch-confirm-description" class="two-choice-description"></p><div class="two-choice-actions"><button type="button" class="btn btn-ghost" data-batch-confirm="cancel">Cancel</button><button type="button" class="btn btn-primary" data-batch-confirm="accept">Continue</button></div></dialog></main>`;
}

function field(item, [key,label,placeholder]) {
  const id = `batch-${item.id}-${key}`, value = item.draft[key] || '', wide = ['game','setName','cardNumber','name','rarity'].includes(key);
  return `<div class="form-field ${wide ? 'intake-wide' : ''}"><div class="reading-label"><label for="${id}-input">${label} <span class="required-mark">*</span></label>${intakeTooltip(key,label,`batch-${item.id}-tooltip`)}</div>
    <div class="catalog-control"><input type="hidden" id="${id}" data-batch-field="${key}" value="${esc(value)}"><div data-batch-catalog="${key}" data-label="${esc(label)}" data-placeholder="${esc(placeholder)}" data-prefix="batch-${item.id}"></div></div></div>`;
}

function photo(item, images, side, label) {
  const image = images.find(entry => entry.itemId === item.id && entry.side === side);
  const url = image ? `${intakeImageUrl(item.id, side)}?v=${image.version}` : '';
  return `<div class="upload-item"><span class="upload-label">${esc(label)}${tooltip({id:`batch-${item.id}-photo-${side}`, label:`Help with ${label.toLowerCase()}`, message:photoHelp[side]})}</span><div class="upload-frame"><label class="upload-field ${url ? 'has-image' : ''}" data-batch-drop="${esc(side)}">
    <input type="file" accept="image/jpeg,image/png,image/webp" data-batch-photo="${esc(side)}" aria-label="Choose ${esc(label.toLowerCase())}">
    <span class="upload-preview">${url ? `<img src="${esc(url)}" alt="${esc(label)}">` : emptyPhotoMarkup()}</span></label>${url ? `<button type="button" class="btn upload-view" data-batch-view-photo="${esc(side)}" aria-label="Preview ${esc(label.toLowerCase())}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="m16 16 5 5"></path></svg>Preview</button><button type="button" class="upload-clear" data-batch-remove-photo="${esc(side)}" aria-label="Remove ${esc(label.toLowerCase())}">×</button>` : ''}</div></div>`;
}

function readingDetails(item) {
  const details = [['category','Category',40], ['colorElements','Colors / elements',409], ['subtypeDetail','Subtype',60]];
  const controls = details.map(([key,label,limit]) => {
    const value = Array.isArray(item.draft[key]) ? item.draft[key].join(', ') : item.draft[key] || '';
    const id = `batch-${item.id}-${key}`;
    return `<div class="identification-read-field"><b><label for="${id}">${label}</label></b><input id="${id}" class="form-control" data-batch-field="${key}" ${key === 'colorElements' ? 'data-batch-array="true"' : ''} maxlength="${limit}" value="${esc(value)}"></div>`;
  }).join('');
  const inferred = (item.reading?.fields?.inferredFields || []).filter(key => key !== 'rarity' || item.reading?.applied?.includes('rarity'));
  return `<dialog class="identification-dialog" data-batch-reading-dialog aria-label="Review card reading"><header class="identification-dialog-header"><div><h2>Review card reading</h2><p>Review and edit the details read from the photo.</p></div><button class="dialog-close" type="button" data-batch-close-reading aria-label="Close">×</button></header><div class="identification-dialog-content"><section class="identification-read-summary"><p>Review the values and edit them if needed.</p>${inferred.length ? `<p>Inferred from model knowledge: ${esc(inferred.join(', '))}</p>` : ''}<div class="identification-read-grid">${controls}</div></section></div></dialog>`;
}

const conditionOptions = [['', 'Choose condition'], ...CONDITION_OPTIONS.map(value => [value, conditionOptionLabel(value)])];

function certButton() {
  return `<button class="btn btn-ghost cert-random" type="button" data-batch-action="cert" aria-label="Generate Cert number"><svg aria-hidden="true" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10 H12 A2 2 0 0 1 14 12 V19 A2 2 0 0 1 12 21 H5 A2 2 0 0 1 3 19 V12 A2 2 0 0 1 5 10 Z"></path><path d="M10 6.75 L10 5 A2 2 0 0 1 12 3 L19 3 A2 2 0 0 1 21 5 L21 12 A2 2 0 0 1 19 14 L17.25 14"></path><path d="M6.5 13.25 V13.75 M10.5 17.25 V17.75 M17.5 6.25 V6.75"></path></svg></button>`;
}

function saveButton(item, items, images, expanded = false) {
  const ready = batchReady(item, items, images), hint = ready ? '' : item.validationError || batchSaveHint(item, items, images);
  const tooltipId = `batch-${item.id}-save-${expanded ? 'details' : 'header'}-hint`;
  const label = item.saveStatus === 'saved' ? 'Saved' : item.saveStatus === 'images_pending' ? 'Retry photos' : 'Add card';
  return `<span class="batch-save-host ${expanded ? 'manual-submit' : ''}"><button type="button" class="btn ${expanded ? 'btn-primary' : 'btn-ghost'}" data-batch-action="save" aria-describedby="${esc(tooltipId)}" ${ready ? '' : 'disabled'}>${label}</button><span class="shared-tooltip__content batch-save-tooltip" id="${esc(tooltipId)}" role="tooltip" data-batch-tooltip ${hint ? '' : 'hidden'}>${esc(hint)}</span></span>`;
}

function details(item, images, items) {
  const corners = CARD_CORNERS.map(([side,label]) => photo(item, images, side, label)).join('');
  const readingBusy = item.identifyPending || ['queued','reading'].includes(item.readingStatus);
  const readingLabel = item.identifyPending ? 'Starting…' : item.readingStatus === 'queued' ? 'In queue…' : item.readingStatus === 'reading' ? 'Analyzing…' : item.readingStatus === 'review' ? 'Identify again' : 'Identify card';
  return `<div class="batch-card-body" ${item.saving || item.saveStatus !== 'draft' ? 'inert' : ''} ${item.saving ? 'aria-busy="true"' : ''}><div class="intake-grid"><section class="surface-card intake-card"><div class="section-heading"><div><h2>Card images</h2><p>Choose front, back, and back-corner photos for this card.</p></div></div>
    <button class="corner-switch intake-corner-switch" type="button" data-batch-corner aria-label="Show back corners" aria-pressed="false">${cornerSwitchIcon()}</button>
    <div class="corner-upload-shell"><div class="corner-upload-flipper"><div class="upload-grid corner-main">${photo(item, images, 'front', 'Front image')}${photo(item, images, 'back', 'Back image')}</div><div class="upload-grid corner-grid" inert>${corners}</div></div></div>
    <div class="identification-actions"><p class="identification-notice">Give your card a head start. Upload a front photo and let us fill in the details for you. Take a moment to review them before adding your card to the vault.</p><button type="button" class="btn btn-ghost" data-batch-action="identify" ${!images.some(image => image.itemId === item.id && image.side === 'front') || readingBusy ? 'disabled' : ''}>${readingLabel}</button></div></section>
    <section class="surface-card intake-card"><div class="section-heading"><div><div class="card-details-title"><h2>Card details</h2><button class="identification-info" data-batch-action="reading-details" type="button" aria-label="View card reading details" ${item.readingStatus === 'review' ? '' : 'hidden'}>i</button></div><p>Review the card details; Cert and Grade stay independent.</p></div></div>
    <div class="field-grid">${fields.map(entry => field(item, entry)).join('')}
    <div class="form-field"><div class="reading-label"><label for="batch-${item.id}-grade-trigger">Condition / Grade <span class="required-mark">*</span></label>${intakeTooltip('grade','Condition / Grade',`batch-${item.id}-tooltip`)}</div>${dropdown({id:`batch-${item.id}-grade`, label:'Condition / Grade', options:conditionOptions, value:item.draft.gradeLabel || '', required:true})}</div>
    <div class="form-field cert-field"><div class="reading-label"><label for="batch-${item.id}-cert">Cert number <span class="required-mark">*</span></label>${intakeTooltip('cert','Cert number',`batch-${item.id}-tooltip`)}</div><span class="cert-input-row"><input class="form-control" id="batch-${item.id}-cert" data-batch-field="certNumber" value="${esc(item.draft.certNumber || '')}" inputmode="numeric" maxlength="8" pattern="[0-9]{1,8}" placeholder="1 to 8 digits">${certButton()}</span></div></div>
    ${saveButton(item, items, images, true)}${readingDetails(item)}</section></div></div>`;
}

export function batchItemMarkup(item, images, index, open, selected, items = [item]) {
  const front = images.find(image => image.itemId === item.id && image.side === 'front');
  const name = item.draft.name || `Card ${index + 1}`;
  const description = [item.draft.cardNumber, item.draft.game, item.draft.setName].filter(Boolean).join(' · ') || (front ? 'Front image added' : 'Add a front image');
  const saved = item.saveStatus === 'saved', status = saved ? 'Saved' : item.saveStatus === 'images_pending' ? 'Photo upload incomplete' : item.validationError ? 'Needs attention' : item.readingStatus === 'queued' && item.errorCode === 'quota' ? 'Waiting for quota' : labels[item.readingStatus] || 'Not identified';
  const statusKey = item.saving ? 'saving' : saved ? 'saved' : item.saveStatus === 'images_pending' ? 'incomplete'
    : item.validationError ? 'failed' : item.readingStatus === 'queued' && item.errorCode === 'quota' ? 'quota' : item.readingStatus;
  const hint = saved ? '' : item.validationError || batchSaveHint(item, items, images) || (item.readingStatus === 'queued' && item.errorCode === 'quota' ? 'Waiting for reading quota.' : ['queued','failed'].includes(item.readingStatus) ? readingErrors[item.errorCode] : '');
  const image = front ? `<img class="batch-thumb" src="${esc(intakeImageUrl(item.id, 'front'))}?v=${front.version}" alt="">` : '<span class="batch-thumb batch-thumb-empty" aria-hidden="true">▧</span>';
  return `<article class="batch-card ${saved ? 'is-saved' : ''}" data-batch-item="${esc(item.id)}"><div class="batch-card-header">${heartCheckbox(`data-batch-select aria-label="Select ${esc(name)}" ${selected ? 'checked' : ''} ${saved ? 'disabled' : ''}`)}${image}
    <button type="button" class="batch-title" data-batch-action="toggle" aria-expanded="${open}"><strong>${esc(name)}<span data-batch-cert-label>${item.draft.certNumber ? ` · Cert ${esc(item.draft.certNumber)}` : ''}</span></strong><small>${esc(description)}</small><small class="batch-validation" data-batch-save-hint ${hint ? '' : 'hidden'}>${esc(hint)}</small></button>
    <span class="batch-status" data-status="${esc(statusKey)}">${esc(item.saving ? 'Saving…' : status)}</span><div class="batch-head-actions">${!saved && item.saveStatus === 'draft' && item.readingStatus === 'review' ? `<div class="batch-quick-condition">${dropdown({id:`batch-${item.id}-quick-grade`, label:'Condition / Grade', options:[['', 'Condition'], ...conditionOptions.slice(1)], value:item.draft.gradeLabel || '', required:true})}</div>${certButton()}<button class="btn btn-ghost" type="button" data-batch-action="identify" ${!front || item.saving || item.conflict || item.identifyPending ? 'disabled' : ''}>${item.identifyPending ? 'Starting…' : 'Re-scan'}</button>` : ''}${item.conflict ? '<button class="btn btn-ghost" type="button" data-batch-action="resolve-conflict">Resolve changes</button>' : ''}${item.saveStatus === 'images_pending' && item.savedCardId ? '<button type="button" class="btn btn-ghost" data-batch-action="manage-photos">Manage photos in Vault</button>' : ''}${saved && item.savedCardId ? `<a class="btn btn-ghost" href="/vault?id=${encodeURIComponent(item.savedCardId)}">View in Vault</a>` : saveButton(item, items, images)}
    ${saved ? '' : `<button class="dialog-close batch-remove" type="button" data-batch-action="remove" aria-label="Remove ${esc(name)}">×</button>`}</div></div>${open ? details(item, images, items) : ''}</article>`;
}
