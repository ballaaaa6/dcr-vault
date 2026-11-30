const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

export function defaultVaultCodeName(bonus, uses, date = new Date()) {
  const quantity = value => /^\d+$/.test(value) ? value : /^unlimited$/i.test(value) ? 'UNLIMITED' : '';
  const cards = quantity(bonus), limit = quantity(uses);
  if (!cards || !limit) return null;
  const day = String(date.getDate()).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2);
  return `VAULT${cards === 'UNLIMITED' ? '-UNLIMITED' : cards}-X${limit}-${day}${months[date.getMonth()]}${year}`;
}

export function initializeVaultCodeName(form, date = new Date()) {
  const name = form.elements.namedItem('label');
  const bonus = form.querySelector('#vault-code-bonus');
  const uses = form.querySelector('#vault-code-maxUses');
  let customized = false;
  const update = () => {
    if (customized) return;
    const suggestion = defaultVaultCodeName(bonus.value, uses.value, date);
    if (suggestion) name.value = suggestion;
  };
  name.addEventListener('input', () => { customized = true; });
  bonus.addEventListener('input', update);
  uses.addEventListener('input', update);
  update();
}
