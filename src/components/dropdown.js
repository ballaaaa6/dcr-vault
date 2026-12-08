import {escapeHTML as esc} from '../utils/format.js';
import {dropdownPlacement} from '../utils/dropdown-placement.js';
import {scrollSelectedToTop} from '../utils/dropdown-scroll.js';

// options is an array of [value, label] pairs; changes bubble from the select.
export function dropdown({id, label, options, value, align = 'start', required = false, action = null, hiddenValues = []}) {
  const selected = options.find(([option]) => option === value) || options[0];
  if (!selected) throw new Error('Dropdown requires at least one option.');
  const selectOptions = options.map(([option, text]) => `<option value="${esc(option)}"${option === selected[0] ? ' selected' : ''}>${esc(text)}</option>`).join('');
  const items = options.filter(([option]) => !hiddenValues.includes(option) && (option !== '' || !required)).map(([option, text]) => `<button type="button" role="menuitemradio" aria-checked="${option === selected[0]}" data-dropdown-value="${esc(option)}"><span>${esc(text)}</span><span class="dropdown-check" aria-hidden="true">✓</span></button>`).join('');
  return `<div class="dropdown"><select id="${esc(id)}" class="sr-only" tabindex="-1" aria-hidden="true"${required ? ' required' : ''}>${selectOptions}</select><details class="dropdown-control" data-dropdown-align="${align === 'end' ? 'end' : 'start'}"><summary id="${esc(id)}-trigger" data-empty="${!selected[0]}" aria-label="${esc(label)}: ${esc(selected[1])}" data-dropdown-label="${esc(label)}"><span data-dropdown-current>${esc(selected[1])}</span><svg class="dropdown-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></svg></summary><div class="dropdown-menu" role="menu" aria-label="${esc(label)}">${items}${action ? `<button type="button" role="menuitem" class="dropdown-action" ${action.attribute}>${action.icon ? `<img class="dropdown-action-icon" src="${esc(action.icon)}" alt="">` : ''}<span>${esc(action.label)}</span></button>` : ''}</div></details></div>`;
}

export function positionPopup(control, trigger, menu) {
  const viewportHeight = window.visualViewport?.height || window.innerHeight;
  const viewportTop = window.visualViewport?.offsetTop || 0;
  const maxHeight = Number.parseFloat(getComputedStyle(control).getPropertyValue('--dropdown-max-height')) || Infinity;
  const {placement, availableHeight} = dropdownPlacement(trigger.getBoundingClientRect(), viewportTop, viewportHeight, Math.min(menu.scrollHeight, maxHeight));
  if (control.classList.contains('account-menu') && matchMedia('(max-width:1100px)').matches) {
    const below = viewportTop + viewportHeight - menu.getBoundingClientRect().top - 8;
    menu.style.setProperty('--dropdown-available-height', Math.max(0, below) + 'px');
    return;
  }
  control.dataset.dropdownPlacement = placement;
  menu.style.setProperty('--dropdown-available-height', `${availableHeight}px`);
  if (control.classList.contains('location-menu')) {
    const rect = trigger.getBoundingClientRect();
    menu.style.right = `${window.innerWidth - rect.right}px`;
    menu.style.top = placement === 'top' ? `${rect.top - Math.min(menu.scrollHeight, availableHeight) - 5}px` : `${rect.bottom + 5}px`;
  }
}

function positionDropdown(control) {
  positionPopup(control, control.querySelector('summary'), control.querySelector(':scope > .dropdown-menu'));
}

globalThis.document?.addEventListener('toggle', event => {
  const control = event.target;
  if (control.matches?.('.dropdown-control') && control.open) {
    positionDropdown(control);
    const menu = control.querySelector(':scope > .dropdown-menu');
    scrollSelectedToTop(menu, menu?.querySelector('[data-dropdown-value][aria-checked="true"]'));
  }
}, true);

function repositionOpenDropdowns() {
  document.querySelectorAll('.dropdown-control[open]').forEach(positionDropdown);
  document.querySelectorAll('.account-menu:has(.account-popover:not([hidden]))').forEach(control => {
    positionPopup(control, control.querySelector('.account-trigger'), control.querySelector('.account-popover'));
  });
}
globalThis.window?.addEventListener?.('resize', repositionOpenDropdowns);
globalThis.window?.addEventListener?.('scroll', repositionOpenDropdowns, true);
globalThis.window?.visualViewport?.addEventListener('resize', repositionOpenDropdowns);
globalThis.window?.visualViewport?.addEventListener('scroll', repositionOpenDropdowns);

globalThis.document?.addEventListener('click', event => {
  const item = event.target.closest('[data-dropdown-value]');
  document.querySelectorAll('.dropdown-control[open]').forEach(menu => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  if (!item) return;
  const menu = item.closest('.dropdown-control');
  const select = menu.parentElement.querySelector('select');
  select.value = item.dataset.dropdownValue;
  menu.querySelectorAll('[data-dropdown-value]').forEach(option => option.setAttribute('aria-checked', String(option === item)));
  const text = item.querySelector('span').textContent;
  const summary = menu.querySelector('summary');
  menu.querySelector('[data-dropdown-current]').textContent = text;
  summary.dataset.empty = String(!select.value);
  summary.setAttribute('aria-label', `${summary.dataset.dropdownLabel}: ${text}`);
  menu.open = false;
  summary.focus();
  select.dispatchEvent(new Event('change', {bubbles: true}));
});

globalThis.document?.addEventListener('keydown', event => {
  const menu = event.target.closest('.dropdown-control');
  if (!menu || !menu.open) return;
  if (event.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); event.preventDefault(); }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const items = [...menu.querySelectorAll('[data-dropdown-value], [data-vault-filter], .dropdown-action, [role=menuitem]' )];
  if (!items.length) return;
  const index = items.indexOf(document.activeElement);
  const next = event.key === 'Home' || (index < 0 && event.key === 'ArrowDown') ? 0 : event.key === 'End' || index < 0 ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
  items[next].focus();
  event.preventDefault();
});
