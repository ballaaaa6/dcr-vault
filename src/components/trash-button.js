export function trashButton({label, className = '', attributes = ''}) {
  return `<button type="button" class="trash-button ${className}" aria-label="${label}" ${attributes}><svg class="trash-button-lid" viewBox="0 0 24 6" aria-hidden="true"><path d="M4 5h16M9 5V2h6v3"/></svg><svg class="trash-button-bin" viewBox="0 0 24 20" aria-hidden="true"><path d="M5 1l1 16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-16M10 5v10M14 5v10"/></svg></button>`;
}

export async function animateTrash(button, operation = () => {}) {
  button.classList.add('is-clearing');
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 210;
  try {
    await Promise.all([new Promise(resolve => setTimeout(resolve, duration)), Promise.resolve().then(operation)]);
  } finally {
    button.classList.remove('is-clearing');
    await new Promise(resolve => setTimeout(resolve, duration));
  }
}
