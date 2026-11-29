import {escapeHTML} from '../utils/format.js';

export function progressBar({id, label, attribute = ''}) {
  return `<div${id ? ` id="${escapeHTML(id)}"` : ''} ${attribute} class="progress-bar" role="progressbar" aria-label="${escapeHTML(label)}" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0"><div class="progress-bar-fill"><span class="progress-bar-shimmer"></span></div><span class="progress-bar-cap" aria-hidden="true"></span></div>`;
}

export function updateProgressBar(element, value, max) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 1;
  const safeValue = Math.min(safeMax, Math.max(0, Number.isFinite(value) ? value : 0));
  element.setAttribute('aria-valuemax', String(safeMax));
  element.setAttribute('aria-valuenow', String(safeValue));
  element.style.setProperty('--progress-value', `${safeValue / safeMax * 100}%`);
  element.classList.toggle('has-progress', safeValue > 0);
}
