const visiblePages = 7;

export function pacmanPageStart(total, index) {
  return Math.max(0, Math.min(index - Math.floor(visiblePages / 2), total - visiblePages));
}

export function pacmanPagination(total, index = 0, label = 'Pages', itemLabel = 'Page') {
  if (total < 2) return '';
  const start = pacmanPageStart(total, index);
  const dots = Array.from({length: Math.min(total, visiblePages)}, (_, i) => {
    const page = start + i;
    return `<button type="button" class="pacman-pagination-dot" data-page-index="${page}" aria-label="${itemLabel} ${page + 1}" ${page === index ? 'aria-current="page"' : ''}>${page === index ? '<span class="pacman-marker" aria-hidden="true"></span>' : ''}</button>`;
  }).join('');
  const ends = total > visiblePages;
  return `<nav class="pacman-pagination-wrap" aria-label="${label}" data-total="${total}" data-item-label="${itemLabel}"><div class="pacman-pagination">${ends ? `<button type="button" class="pacman-pagination-end" data-page-end="first" aria-label="First ${itemLabel.toLowerCase()}" ${index === 0 ? 'disabled' : ''}>«</button>` : ''}${dots}${ends ? `<button type="button" class="pacman-pagination-end" data-page-end="last" aria-label="Last ${itemLabel.toLowerCase()}" ${index === total - 1 ? 'disabled' : ''}>»</button>` : ''}</div></nav>`;
}

export function selectPacmanPage(nav, index) {
  const total = Number(nav?.dataset.total);
  const current = nav?.querySelector('[aria-current]');
  if (!current || index < 0 || index >= total || Number(current.dataset.pageIndex) === index) return;
  const marker = nav.querySelector('.pacman-marker');
  const from = marker.getBoundingClientRect();
  const start = pacmanPageStart(total, index);
  const dots = [...nav.querySelectorAll('.pacman-pagination-dot')];
  current.removeAttribute('aria-current');
  dots.forEach((dot, i) => {
    const page = start + i;
    dot.dataset.pageIndex = page;
    dot.setAttribute('aria-label', `${nav.dataset.itemLabel} ${page + 1}`);
  });
  const button = dots[index - start];
  button.setAttribute('aria-current', 'page');
  button.append(marker);
  const first = nav.querySelector('[data-page-end="first"]');
  const last = nav.querySelector('[data-page-end="last"]');
  if (first) first.disabled = index === 0;
  if (last) last.disabled = index === total - 1;
  const to = marker.getBoundingClientRect();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    marker.animate([{transform: `translate(${from.left - to.left}px, 0)`}, {transform: 'translate(0, 0)'}], {duration: 250, easing: 'linear'});
  }
}

export function initializePacmanPagination(nav, onChange) {
  nav?.addEventListener('click', event => {
    const button = event.target.closest('[data-page-index], [data-page-end]');
    if (!button || button.hasAttribute('aria-current')) return;
    const index = button.dataset.pageEnd ? (button.dataset.pageEnd === 'first' ? 0 : Number(nav.dataset.total) - 1) : Number(button.dataset.pageIndex);
    selectPacmanPage(nav, index);
    if (button.matches('[data-page-index]') || button.disabled) nav.querySelector('[aria-current]')?.focus();
    onChange(index);
  });
}
