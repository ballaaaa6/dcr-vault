export function hasReadingValue(value) {
  return typeof value === 'string' ? Boolean(value.trim()) : Array.isArray(value) && value.length > 0;
}
