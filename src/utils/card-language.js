const languages = {
  en: 'English', ja: 'Japanese', jp: 'Japanese', th: 'Thai', ko: 'Korean',
  'zh-tw': 'Chinese (Traditional)', tc: 'Chinese (Traditional)', zht: 'Chinese (Traditional)',
  'zh-cn': 'Chinese (Simplified)', sc: 'Chinese (Simplified)', zhs: 'Chinese (Simplified)',
  de: 'German', fr: 'French', es: 'Spanish', it: 'Italian', pt: 'Portuguese',
  id: 'Indonesian', nl: 'Dutch', pl: 'Polish', ru: 'Russian',
  ph: 'Phyrexian', tlh: 'Klingon', qya: 'Quenya', dw: 'Dwarvish',
  grc: 'Ancient Greek', ar: 'Arabic', he: 'Hebrew', la: 'Latin', sa: 'Sanskrit',
};

export function languageName(value) {
  const text = String(value || '').trim();
  return languages[text.toLowerCase()] || text;
}

export function labelLanguage(value, legacyLabel = '') {
  const language = String(value || '').trim();
  const legacyCode = /^[a-z]{2}(?:-[a-z]{2})?$/i.test(language);
  return (legacyCode && legacyLabel ? legacyLabel : languageName(language)).toUpperCase();
}
