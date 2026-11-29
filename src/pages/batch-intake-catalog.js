import {createRoot} from 'react-dom/client';
import {createElement} from 'react';
import {catalogSelect} from '../components/catalog-select.js';
import {optionsFor} from './search-catalog.js';

let roots = [];

export function unmountBatchCatalogs() {
  roots.forEach(root => root.unmount());
  roots = [];
}

export function mountBatchCatalogs(container) {
  for (const element of container.querySelectorAll('[data-batch-catalog]')) {
    const {batchCatalog:field, label, placeholder, prefix} = element.dataset;
    const value = document.getElementById(`${prefix}-${field}`)?.value || '';
    const root = createRoot(element);
    root.render(createElement(catalogSelect, {field, label, placeholder, maxLength:field === 'year' ? 4 : field === 'cardNumber' ? 30 : 120,
      optionsFor, initialValue:value, idPrefix:prefix, onEdit:() => {}, onBlur:() => {}}));
    roots.push(root);
  }
}
