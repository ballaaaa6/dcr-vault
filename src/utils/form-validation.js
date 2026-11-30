const messages = {
  valueMissing: 'Please fill out this field.',
  typeMismatch: 'Please enter a valid value.',
  patternMismatch: 'Please match the requested format.',
  tooShort: 'Please enter more characters.',
  tooLong: 'Please enter fewer characters.',
  rangeUnderflow: 'Please enter a value within the allowed range.',
  rangeOverflow: 'Please enter a value within the allowed range.',
  stepMismatch: 'Please enter an allowed value.',
  badInput: 'Please enter a valid value.',
};

export function validationMessage(validity) {
  return Object.entries(messages).find(([key]) => validity[key])?.[1] || 'Please check this value.';
}

export function initializeFormValidation(root = document) {
  const errors = new WeakMap();
  let nextId = 0;
  function clear(input) {
    const entry = errors.get(input);
    if (!entry) return;
    entry.node.remove();
    if (entry.description === null) input.removeAttribute('aria-describedby');
    else input.setAttribute('aria-describedby', entry.description);
    if (entry.invalid === null) input.removeAttribute('aria-invalid');
    else input.setAttribute('aria-invalid', entry.invalid);
    errors.delete(input);
  }
  root.addEventListener('invalid', event => {
    event.preventDefault();
    const input = event.target;
    clear(input);
    const node = input.ownerDocument.createElement('div');
    node.className = 'form-validation-message';
    node.id = `form-validation-${++nextId}`;
    node.setAttribute('role', 'alert');
    node.textContent = validationMessage(input.validity);
    const anchor = input.closest('.search-bar, .rounded-input') || input.closest('label') || input;
    anchor.insertAdjacentElement('afterend', node);
    const description = input.getAttribute('aria-describedby');
    const invalid = input.getAttribute('aria-invalid');
    input.setAttribute('aria-describedby', [description, node.id].filter(Boolean).join(' '));
    input.setAttribute('aria-invalid', 'true');
    errors.set(input, {node, description, invalid});
    if (!input.form || input.form.querySelector(':invalid') === input) input.focus();
  }, true);
  for (const event of ['input', 'change']) root.addEventListener(event, event => clear(event.target), true);
}
