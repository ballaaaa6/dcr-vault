export function scrollSelectedToTop(menu, selected) {
  if (!menu || !selected) return;
  menu.scrollTop += selected.getBoundingClientRect().top - menu.getBoundingClientRect().top - menu.clientTop;
}
