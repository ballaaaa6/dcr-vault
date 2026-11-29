import * as api from '../store/intake-batches.js';

export class BatchIntakeState {
  constructor(client = api) {
    this.client = client; this.batch = null; this.batches = []; this.items = []; this.images = [];
    this.pending = new Map(); this.pendingBase = new Map(); this.locks = new Map(); this.active = 0; this.generation = 0;
  }

  async initialize() {
    const {batches} = await this.client.listIntakeBatches();
    this.batch = batches[0] || (await this.client.createIntakeBatch()).batch;
    this.batches = batches.length ? batches : [this.batch];
    await this.refresh();
    await this.removeSavedItems();
    if (!this.items.length) await this.addItem();
  }

  async refresh() {
    if (!this.batch || this.active || this.pending.size) return false;
    const generation = this.generation;
    const result = await this.client.getIntakeBatch(this.batch.id);
    if (this.active || this.pending.size || generation !== this.generation) return false;
    for (const item of result.items) {
      const previous = this.item(item.id);
      if (previous?.version === item.version && previous.validationError) item.validationError = previous.validationError;
    }
    this.batch = result.batch; this.items = result.items; this.images = result.images;
    return true;
  }

  item(id) { return this.items.find(item => item.id === id); }

  async removeSavedItems() {
    for (const item of this.items.filter(item => item.saveStatus === 'saved')) await this.remove(item.id);
  }

  async switchBatch(id) {
    if (id === this.batch?.id) return;
    if (!this.batches.some(batch => batch.id === id)) throw new Error('This batch is no longer available. Reload the page.');
    if (this.active || this.pending.size) throw new Error('Wait for current changes to finish before switching batches.');
    this.active++; this.generation++;
    try {
      const result = await this.client.getIntakeBatch(id);
      if (this.pending.size) throw new Error('Wait for current changes to finish before switching batches.');
      this.batch = result.batch; this.items = result.items; this.images = result.images;
      await this.removeSavedItems();
      if (!this.items.length) await this.addItem();
    } finally {this.active--;}
  }

  async addItem() {
    this.generation++; this.active++;
    try {const {item} = await this.client.createIntakeItem(this.batch.id); this.items.push(item); return item;}
    finally {this.active--;}
  }

  async startNewBatch() {
    if (this.active || this.pending.size) throw new Error('Wait for current changes to finish before starting a new batch.');
    this.active++; this.generation++;
    try {
      if (this.batch) {await this.client.completeIntakeBatch(this.batch.id); this.batches = this.batches.filter(batch => batch.id !== this.batch.id); this.batch = null;}
      this.batch = (await this.client.createIntakeBatch()).batch;
      this.batches.unshift(this.batch);
      this.items = []; this.images = [];
      return await this.addItem();
    } finally {this.active--;}
  }

  stage(id, key, value) {
    const item = this.item(id);
    if (!item || item.saveStatus !== 'draft' || item.saving) return;
    if (key === 'game' && item.draft.game && item.draft.game !== value) {
      this.stage(id, 'category', ''); this.stage(id, 'colorElements', []); this.stage(id, 'subtypeDetail', '');
    }
    const base = this.pendingBase.get(id) || {};
    if (!Object.hasOwn(base, key)) base[key] = item.draft[key] ?? '';
    this.pendingBase.set(id, base);
    item.draft[key] = value;
    if (item.reading?.applied) item.reading.applied = item.reading.applied.filter(field => field !== key);
    if (!item.conflict) item.validationError = '';
    this.generation++;
    this.pending.set(id, {...this.pending.get(id), [key]:value});
  }

  async locked(id, task) {
    const previous = this.locks.get(id) || Promise.resolve();
    this.active++; this.generation++;
    const current = previous.catch(() => {}).then(task);
    this.locks.set(id, current);
    try { return await current; }
    finally { this.active--; if (this.locks.get(id) === current) this.locks.delete(id); }
  }

  async flushLocked(id) {
    let conflictRetries = 0;
    while (this.pending.has(id)) {
      const fields = {...this.pending.get(id)}, item = this.item(id);
      if (!item) throw new Error('Card draft is no longer available.');
      let result;
      try { result = await this.client.updateIntakeItem(id, item.version, fields); }
      catch (cause) {
        const remote = cause.code === 'draft_changed' && cause.item;
        const base = this.pendingBase.get(id) || {}, pending = this.pending.get(id) || {};
        const safe = remote && remote.saveStatus === 'draft' && Object.keys(pending).every(key =>
          JSON.stringify(remote.draft[key] ?? '') === JSON.stringify(base[key] ?? ''));
        if (!safe || conflictRetries++ >= 1) {
          if (remote) {item.conflict = remote; item.validationError = 'Changes from another session conflict with your edits.';}
          throw cause;
        }
        Object.assign(item, remote, {draft:{...remote.draft, ...pending}});
        continue;
      }
      const pending = this.pending.get(id) || {};
      const base = this.pendingBase.get(id) || {};
      for (const [key, value] of Object.entries(fields)) {
        if (pending[key] === value) {delete pending[key]; delete base[key];}
        else base[key] = result.item.draft[key] ?? '';
      }
      if (Object.keys(pending).length) this.pending.set(id, pending); else this.pending.delete(id);
      if (Object.keys(base).length) this.pendingBase.set(id, base); else this.pendingBase.delete(id);
      Object.assign(item, result.item, {draft:{...result.item.draft, ...pending}});
    }
  }

  flush(id) { return this.locked(id, () => this.flushLocked(id)); }

  resolveConflict(id) {
    return this.locked(id, async () => {
      const item = this.item(id), remote = item?.conflict, pending = this.pending.get(id);
      if (!remote || remote.saveStatus !== 'draft' || !pending) throw new Error('This conflict can no longer be resolved here.');
      const base = {};
      for (const key of Object.keys(pending)) base[key] = remote.draft[key] ?? '';
      this.pendingBase.set(id, base);
      Object.assign(item, remote, {draft:{...remote.draft, ...pending}, conflict:null, validationError:''});
      await this.flushLocked(id);
    });
  }

  upload(id, side, file) {
    return this.locked(id, async () => {
      await this.flushLocked(id);
      const item = this.item(id), result = await this.client.uploadIntakeImage(id, side, item.version, file);
      if (result.item) Object.assign(item, result.item, {draft:{...result.item.draft, ...this.pending.get(id)}});
      else {item.version = result.version; item.imageVersion = result.imageVersion; if (side === 'front') item.readingStatus = 'idle';}
      this.images = this.images.filter(image => image.itemId !== id || image.side !== side);
      this.images.push({itemId:id, side, version:result.version, contentType:file.type, byteSize:file.size});
    });
  }

  removeImage(id, side) {
    return this.locked(id, async () => {
      await this.flushLocked(id);
      const item = this.item(id), result = await this.client.deleteIntakeImage(id, side, item.version);
      Object.assign(item, result.item, {draft:{...result.item.draft, ...this.pending.get(id)}});
      this.images = this.images.filter(image => image.itemId !== id || image.side !== side);
    });
  }

  async save(id) {
    const current = this.item(id);
    if (!current || current.saving) throw new Error('This card is already being saved.');
    current.saving = true;
    try { return await this.locked(id, async () => {
      await this.flushLocked(id);
      const item = this.item(id), result = await this.client.saveIntakeItem(id, item.version);
      item.saveStatus = result.status; item.savedCardId = result.cardId;
      return result;
    }); } finally { current.saving = false; }
  }

  remove(id) {
    return this.locked(id, async () => {
      await this.client.deleteIntakeItem(id);
      this.pending.delete(id); this.pendingBase.delete(id); this.items = this.items.filter(item => item.id !== id);
      this.images = this.images.filter(image => image.itemId !== id);
    });
  }

  async identify(ids) {
    this.active++; this.generation++;
    try {
      for (const id of ids) await this.flush(id);
      const combined = {queued: [], skipped: []};
      for (let offset = 0; offset < ids.length; offset += 50) {
        const result = await this.client.identifyIntakeItems(this.batch.id, ids.slice(offset, offset + 50));
        combined.queued.push(...result.queued); combined.skipped.push(...result.skipped);
        for (const id of result.queued) {const item = this.item(id); if (item) item.readingStatus = 'queued';}
      }
      return combined;
    } finally {this.active--;}
  }

  async cancelReading() {
    this.active++; this.generation++;
    try {
      const result = await this.client.cancelIntakeReading(this.batch.id);
      for (const item of this.items) if (['queued','reading'].includes(item.readingStatus) && item.saveStatus === 'draft') {
        item.readingStatus = 'idle'; item.errorCode = '';
      }
      return result;
    } finally {this.active--;}
  }
}
