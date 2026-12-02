import React from 'react';
import {createRoot} from 'react-dom/client';
import {PackExperience} from './PackExperience.tsx';

const packs = ['Charizard', 'Blastoise', 'Venusaur', 'Rayquaza', 'Lugia', 'Groudon', 'Kyogre'].map(name => ({
  name,
  front: `/assets/pack-opening/${name.toLowerCase()}-front.webp`
}));

export function openPackExperience(cards, onView) {
  return new Promise(resolve => {
    const returnFocus = document.activeElement;
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const close = id => {
      root.unmount();
      host.remove();
      if (id) onView(id);
      else if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus();
      resolve();
    };
    root.render(React.createElement(PackExperience, {
      packs,
      packBack: '/assets/pack-opening/vault-pack-back.webp',
      cards,
      onClose: close,
      onView: close
    }));
  });
}
