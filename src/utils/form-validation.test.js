import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeFormValidation, validationMessage} from './form-validation.js';

test('constraint violations always produce an English message', () => {
  assert.equal(validationMessage({valueMissing:true}), 'Please fill out this field.');
  assert.equal(validationMessage({typeMismatch:true}), 'Please enter a valid value.');
  assert.equal(validationMessage({customError:true}), 'Please check this value.');
});

test('validation suppresses browser bubbles and restores accessible descriptions after editing', () => {
  const handlers = {};
  const root = {addEventListener(type, callback) { handlers[type] = callback; }};
  const attributes = {'aria-describedby':'existing'};
  let alert;
  const input = {
    validity:{valueMissing:true},
    ownerDocument:{createElement:() => ({setAttribute() {}, remove() { this.removed = true; }})},
    closest:() => null,
    insertAdjacentElement(_where, node) { alert = node; },
    getAttribute(name) { return attributes[name] ?? null; },
    setAttribute(name, value) { attributes[name] = value; },
    removeAttribute(name) { delete attributes[name]; },
    focus() { this.focused = true; },
  };
  initializeFormValidation(root);
  let prevented = false;
  handlers.invalid({target:input, preventDefault() { prevented = true; }});
  assert.equal(prevented, true);
  assert.equal(alert.textContent, 'Please fill out this field.');
  assert.equal(attributes['aria-describedby'], 'existing form-validation-1');
  assert.equal(input.focused, true);
  handlers.input({target:input});
  assert.equal(alert.removed, true);
  assert.equal(attributes['aria-describedby'], 'existing');
  assert.equal(attributes['aria-invalid'], undefined);
});
