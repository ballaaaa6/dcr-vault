export function pacmanPagination(total, index = 0, label = 'Pages', itemLabel = 'Page') {
  if (total < 2) return '';
  return `<nav class="pacman-pagination-wrap" aria-label="${label}"><div class="pacman-pagination">${Array.from({length: total}, (_, i) => `<button type="button" class="pacman-pagination-dot" data-page-index="${i}" aria-label="${itemLabel} ${i + 1}" ${i === index ? 'aria-current="page"' : ''}>${i === index ? '<span class="pacman-marker" aria-hidden="true"></span>' : ''}</button>`).join('')}</div></nav>`;
}

export function selectPacmanPage(nav, index) {
  const button = nav?.querySelector(`[data-page-index="${index}"]`);
  const current = nav?.querySelector('[aria-current]');
  if (!button || !current || button === current) return;
  const marker = nav.querySelector('.pacman-marker');
  const from = marker.getBoundingClientRect();
  current.removeAttribute('aria-current');
  button.setAttribute('aria-current', 'page');
  button.append(marker);
  const to = marker.getBoundingClientRect();
  button.scrollIntoView?.({block: 'nearest', inline: 'nearest'});
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    marker.animate([{transform: `translate(${from.left - to.left}px, 0)`}, {transform: 'translate(0, 0)'}], {duration: 250, easing: 'linear'});
  }
}

export function initializePacmanPagination(nav, onChange) {
  nav?.addEventListener('click', event => {
    const button = event.target.closest('[data-page-index]');
    if (!button || button.hasAttribute('aria-current')) return;
    const index = Number(button.dataset.pageIndex);
    selectPacmanPage(nav, index);
    onChange(index);
  });
}
