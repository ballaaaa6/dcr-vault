import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dispatchIntake} from '../../workers/intake/dispatch.js';

test('starts successive pairs in order while prior requests remain unfinished', async () => {
  const jobs = ['1-2','3-4','5-6','7-8'], starts = [], waits = [], running = new Set();
  const db = {prepare:() => ({bind:() => ({run:async () => {}, first:async () => null})})};
  await dispatchIntake({DB:db}, {claim:async () => jobs.length ? {id:jobs.shift(),token:crypto.randomUUID()} : null,
    launch:async job => {starts.push(job.id); running.add(job.id);}, signal:async () => 'started',
    wait:async ms => {assert.equal(running.size,starts.length); waits.push(ms);}, random:() => 0.5});
  assert.deepEqual(starts,['1-2','3-4','5-6','7-8']);
  assert.deepEqual(waits,[1500,1500,1500,1500]);
});

test('a job that fails before sending does not block the next job', async () => {
  const jobs = ['bad','good'], starts = [];
  const db = {prepare:() => ({bind:() => ({run:async () => {}, first:async () => null})})};
  await dispatchIntake({DB:db}, {claim:async () => jobs.length ? {id:jobs.shift(),token:crypto.randomUUID()} : null,
    launch:async job => {if (job.id === 'good') starts.push(job.id);}, signal:async job => job.id === 'bad' ? 'skipped' : 'started',
    wait:async () => {}, random:() => 0});
  assert.deepEqual(starts,['good']);
});
