import {createElement, useEffect, useRef, useState} from 'react';
import CreatableSelect from 'react-select/creatable';
import Select, {components} from 'react-select';
import {scrollSelectedToTop} from '../utils/dropdown-scroll.js';
function DropdownIndicator(props) {
  return createElement('div', {...props.innerProps, className: 'catalog-indicator', 'aria-hidden': true},
    createElement('svg', {width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true},
    createElement('path', {d: 'm8 9 4-4 4 4M8 15l4 4 4-4'})));
}

function MenuList(props) {
  const menu = useRef(null);
  const positioned = useRef(false);
  useEffect(() => {
    const selected = menu.current?.querySelector('.dropdown-menu-option--selected');
    if (!positioned.current && selected) {
      positioned.current = true;
      requestAnimationFrame(() => scrollSelectedToTop(menu.current, selected));
    }
  });
  return createElement(components.MenuList, {...props, innerRef: node => { menu.current = node; props.innerRef(node); }});
}

const selectComponents = {DropdownIndicator, MenuList};
const selectClassNames = {
  menu: () => 'dropdown-menu',
  option: state => `dropdown-menu-option${state.isFocused ? ' dropdown-menu-option--focused' : ''}${state.isSelected ? ' dropdown-menu-option--selected' : ''}`
};

function useCatalogOptions(field, input, open, optionsFor) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);
  useEffect(() => {
    if (!open) { setLoading(false); return undefined; }
    const request = ++latest.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const found = await optionsFor(field, input);
        if (request === latest.current) setOptions(found.map(value => ({value, label: value})));
      } catch { if (request === latest.current) setOptions([]); }
      finally { if (request === latest.current) setLoading(false); }
    }, 120);
    return () => { clearTimeout(timer); latest.current += 1; };
  }, [field, input, open, optionsFor]);
  return {options, loading};
}

function useExternalValues(field, proxy, current, setSelected, setInput, setOpen) {
  useEffect(() => {
    const sync = () => {
      const value = proxy()?.value || '';
      current.current = value;
      setSelected(value ? {value, label: value} : null);
      setInput('');
    };
    const close = event => { if (event.detail !== field) setOpen(false); };
    window.addEventListener('intake-values-updated', sync);
    window.addEventListener('intake-catalog-close', close);
    return () => { window.removeEventListener('intake-values-updated', sync); window.removeEventListener('intake-catalog-close', close); };
  }, []);
}

export function catalogSelect({field, label, placeholder, maxLength, optionsFor, onEdit, onBlur, restricted = false, initialValue = '', idPrefix = 'm', showAllOnFocus = false, menuPlacement = 'auto', emptyMessage = 'No matching options'}) {
  const proxy = () => document.getElementById(`${idPrefix}-${field}`);
  const [selected, setSelected] = useState(initialValue ? {value: initialValue, label: initialValue} : null);
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  const {options, loading} = useCatalogOptions(field, input, open, optionsFor);
  const current = useRef(initialValue);
  useExternalValues(field, proxy, current, setSelected, setInput, setOpen);

  function update(value) {
    const node = proxy();
    if (!node || node.value === value) return;
    node.value = value;
    current.current = value;
    node.dispatchEvent(new Event('input', {bubbles: true}));
    onEdit(field);
  }

  const commit = value => {
    const text = String(value || '').slice(0, maxLength);
    update(text);
    setSelected(text ? {value: text, label: text} : null);
    setInput('');
  };
  const select = createElement(restricted ? Select : CreatableSelect, {
    inputId: `${idPrefix}-${field}-input`, 'aria-label': label, placeholder, options, value: selected, isLoading: loading,
    loadingMessage: () => 'Loading options…',
    inputValue: input, menuIsOpen: open, menuPlacement, menuShouldScrollIntoView: false, isClearable: false, classNamePrefix: 'catalog-select', components: selectComponents, classNames: selectClassNames,
    onFocus: () => { if (!restricted && selected && !showAllOnFocus) { setInput(current.current); setSelected(null); } },
    onMenuOpen: () => { window.dispatchEvent(new CustomEvent('intake-catalog-close', {detail: field})); setOpen(true); },
    onMenuClose: () => setOpen(false),
    onChange: option => commit(option?.value),
    onInputChange: (value, action) => {
      if (action.action !== 'input-change') return;
      const text = value.slice(0, maxLength);
      setInput(text);
      if (!restricted) { setSelected(null); update(text); }
    },
    onBlur: () => { commit(current.current); proxy()?.dispatchEvent(new FocusEvent('focusout', {bubbles: true})); onBlur(); },
    noOptionsMessage: () => emptyMessage
  });
  const clear = selected || input ? createElement('button', {type: 'button', className: 'catalog-clear', 'aria-label': `Clear ${label}`,
    onMouseDown: event => event.preventDefault(), onClick: () => { commit(''); document.getElementById(`${idPrefix}-${field}-input`)?.focus(); }}, '×') : null;
  return createElement('div', {className: `catalog-select-wrap${clear ? ' has-clear has-value' : ''}`}, select, clear);
}
