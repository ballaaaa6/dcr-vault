import {vaultCanonicalColor} from './vault-canonical-color.js';
import {vaultColorZone} from './vault-color-zone.js';

export function certificateBackground(card = {}) {
  const zone = Number.isInteger(card.backgroundZone) && card.backgroundZone >= 1 && card.backgroundZone <= 24
    ? card.backgroundZone : vaultColorZone(vaultCanonicalColor(card));
  return zone ? String(zone).padStart(2, '0') : null;
}
