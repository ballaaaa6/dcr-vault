const fields = ['game', 'language', 'year', 'setName', 'cardNumber', 'name', 'rarity', 'category', 'colorElements', 'subtypeDetail'];

export function mergeIntakeReading(draft, versions, queuedVersions, reading) {
  const result = {...draft};
  const applied = [], preserved = [];
  for (const key of fields) {
    const value = reading?.[key];
    if (typeof value === 'string' && value.trim() || Array.isArray(value) && value.length) {
      result[key] = Array.isArray(value) ? [...value] : value;
      applied.push(key);
    } else preserved.push(key);
  }
  return {draft: result, applied, preserved};
}

export function readingIsCurrent(item, jobItem) {
  return !item.deleted_at && item.save_status === 'draft' && item.reading_status === 'reading' &&
    item.image_version === jobItem.image_version;
}
