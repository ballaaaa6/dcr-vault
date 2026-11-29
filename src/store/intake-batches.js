async function request(path, options = {}) {
  const response = await fetch(path, {credentials:'same-origin', ...options});
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const cause = new Error(result.error || 'The card could not be updated.');
    cause.status = response.status; cause.code = result.code || ''; cause.item = result.item;
    throw cause;
  }
  return result;
}

const jsonOptions = (method, data) => ({method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)});
const batchPath = id => `/api/intake/batches/${encodeURIComponent(id)}`;
const itemPath = id => `/api/intake/items/${encodeURIComponent(id)}`;

export const listIntakeBatches = () => request('/api/intake/batches');
export const createIntakeBatch = () => request('/api/intake/batches', {method:'POST'});
export const getIntakeBatch = id => request(batchPath(id));
export const createIntakeItem = id => request(`${batchPath(id)}/items`, {method:'POST'});
export const completeIntakeBatch = id => request(`${batchPath(id)}/complete`, {method:'POST'});
export const updateIntakeItem = (id, version, fields) => request(itemPath(id), jsonOptions('PATCH', {version, fields}));
export const deleteIntakeItem = id => request(itemPath(id), {method:'DELETE'});
export const identifyIntakeItems = (id, itemIds) => request(`${batchPath(id)}/identify`, jsonOptions('POST', {itemIds}));
export const cancelIntakeReading = id => request(`${batchPath(id)}/cancel-reading`, {method:'POST'});
export const saveIntakeItem = (id, version) => request(`${itemPath(id)}/save`, jsonOptions('POST', {version}));
export const intakeImageUrl = (id, side) => `${itemPath(id)}/images/${encodeURIComponent(side)}`;
export const uploadIntakeImage = (id, side, version, file) => request(intakeImageUrl(id, side), {
  method:'PUT', headers:{'Content-Type':file.type, 'X-Intake-Version':String(version)}, body:file
});
export const deleteIntakeImage = (id, side, version) => request(intakeImageUrl(id, side), {
  method:'DELETE', headers:{'X-Intake-Version':String(version)}
});
