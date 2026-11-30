import {searchIcon} from '../components/search-icon.js';
import {searchClearButton} from '../components/search-clear.js';
import {findByCert} from '../store/cards.js';
import {escapeHTML} from '../utils/format.js';
import {certificateFromPath, normalizeCert} from '../utils/cert.js';
import {classificationLabel} from '../utils/card-classification.js';
import {vaultBackground} from '../utils/vault-background.js';
import {cardImageVariant} from '../utils/card-image-variant.js';
import {languageName} from '../utils/card-language.js';
import {availableCorners} from '../utils/card-corners.js';
import {reportMarkup} from '../components/certificate-report.js';

export function certificateImages(card) {
  const actual = [['Front', card.frontImage], ['Back', card.backImage]].filter(([, url]) => url);
  return actual;
}

function imageGallery(card) {
  const images = certificateImages(card);
  const galleryImages = [...images.map(([label, url]) => ({side: label.toLowerCase(), label, url})), ...availableCorners(card)];
  if (!galleryImages.length) return '';
  return `<section class="cert-gallery" aria-label="Card images">${galleryImages.map(({side, label, url}) => `
    <button class="cert-image${images.length && side.startsWith('back-') ? ' cert-corner-source' : ''}" type="button" data-side="${side}" aria-label="Enlarge ${escapeHTML(label)} image"${images.length && side.startsWith('back-') ? ' tabindex="-1"' : ''}>
      <img src="${escapeHTML(cardImageVariant(url, 'medium'))}" data-original="${escapeHTML(url)}" alt="${escapeHTML(card.name)} — ${escapeHTML(label)}" referrerpolicy="no-referrer" decoding="async">
      <span>${escapeHTML(label)}</span></button>`).join('')}</section>
    <dialog class="cert-viewer" data-cert="${escapeHTML(card.certNumber)}" aria-label="Enlarged card image"><div class="cert-viewer-toolbar"><span data-viewer-label></span><div class="cert-viewer-actions"><button type="button" data-viewer-download aria-label="Download image"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-4-4 4 4 4-4M5 20h14"/></svg></button><button class="dialog-close" type="button" data-viewer-close aria-label="Close image viewer"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div></div>
      <div class="cert-viewer-body"><div class="cert-viewer-thumbs"></div><div class="cert-viewer-stage"><div class="cert-viewer-image"><img alt="" referrerpolicy="no-referrer"><span class="cert-zoom" aria-hidden="true"></span></div></div><div class="cert-viewer-thumbs cert-viewer-corners"></div></div>
      <p class="cert-viewer-download-status" role="status"></p><p class="cert-viewer-hint">All images created by DCR Card Vault at <a href="/">DCR Card Vault</a> and are copyrights of DCR Card Vault, all rights reserved.</p></dialog>`;
}

export function itemInformation(card, {showClassification = true} = {}) {
  const fields = [['Cert Number', card.certNumber], ['Brand/Title', card.game], ['Year', card.year],
    ['Set Name', card.setName], ['Card Name', card.name], ['Card Number', card.cardNumber],
    ...(showClassification ? [['Type', classificationLabel(card) || '—']] : []), ['Rarity', card.rarity],
    ['Finish', card.sourceFinish], ['Language', languageName(card.sourceLanguage)], ['Condition', card.gradeLabel]];
  return `<section class="cert-information"><h2>Item Information</h2><dl>${fields.filter(([, value]) => value).map(([label, value]) =>
    `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join('')}</dl></section>`;
}

function resultMarkup(cert, cards) {
  const normalized = normalizeCert(cert);
  if (!normalized) return '<div class="lookup-result lookup-error" role="status"><strong>Enter 1 to 8 digits for the certificate number.</strong></div>';
  const card = findByCert(cards, normalized);
  if (!card) return `<div class="lookup-result lookup-error" role="status"><strong>No record found</strong><p>Certificate ${escapeHTML(normalized)} was not found.</p></div>`;
  const subtitle = [card.year, card.setName, card.cardNumber].filter(Boolean).map(escapeHTML).join(' · ');
  return `<article class="cert-record" data-cert="${escapeHTML(normalized)}"><h2>${escapeHTML(card.name)}</h2><p class="cert-subtitle">${subtitle}</p><div class="cert-actions"><button class="btn btn-primary" type="button" data-cert-save><svg aria-hidden="true" width="20" height="20" viewBox="0 0 256 256" fill="currentColor"><path d="M183.39 115.06A8 8 0 0 0 170.34 106.34L136 140.69V40A8 8 0 0 0 120.61 36.94A8 8 0 0 0 120 40V140.69L85.66 106.34A8 8 0 0 0 72.61 115.06A8 8 0 0 0 74.34 117.66L122.34 165.66A8 8 0 0 0 133.66 165.66L181.66 117.66A8 8 0 0 0 183.39 115.06ZM45.66 162.34A8 8 0 0 0 32 168V208A16 16 0 0 0 48 224H208A16 16 0 0 0 224 208V168A8 8 0 0 0 208.61 164.94A8 8 0 0 0 208 168V208H48V168A8 8 0 0 0 45.66 162.34Z"/></svg><span>Save</span></button><div class="cert-share"><button class="btn btn-ghost cert-share-trigger" type="button" data-cert-share aria-expanded="false" aria-controls="cert-share-options"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 256 256" fill="currentColor"><path d="M154.62 40.44A8 8 0 0 0 144 48V72.19Q98.66 74.41 69.48 102.21Q32 137.9 32 208A8 8 0 0 0 46.66 212.44Q69.11 178.76 93.89 164.99Q114.53 153.53 144 152.18V176A8 8 0 0 0 157.31 181.98L229.31 117.98A8 8 0 0 0 229.31 106.02L157.31 42.02A8 8 0 0 0 154.62 40.44ZM159.39 140.94A8 8 0 0 0 152 136Q113.13 136 86.11 151.01Q67.01 161.62 49.54 182.02Q55.07 138.03 80.52 113.79Q107.6 88 152 88A8 8 0 0 0 160 80V65.81L211.96 112L160 158.19V144A8 8 0 0 0 159.39 140.94Z"/></svg><span>Share</span></button><div class="cert-share-options" id="cert-share-options" aria-label="Share certificate"><button class="cert-share-icon" type="button" data-cert-copy aria-label="Copy link" data-tooltip="Copy link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13.5a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1l-1.4 1.4M14 10.5a5 5 0 0 0-7.1 0l-2.4 2.4a5 5 0 0 0 7.1 7.1l1.4-1.4"/></svg></button><a class="cert-share-icon" data-share-platform="line" target="_blank" rel="noopener noreferrer" aria-label="Share on LINE" data-tooltip="LINE"><svg viewBox="0.75 0.75 22.5 22.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path stroke-width="1.2" d="M5.8 9.5v5h2.6M10 9.5v5M12 14.5v-5l2.8 5v-5M18.3 9.5h-2v5h2m-2-2.5h1.8"/></svg></a><a class="cert-share-icon" data-share-platform="facebook" target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook" data-tooltip="Facebook"><svg viewBox="1.5 1.5 21 21" fill="currentColor" aria-hidden="true"><path d="M13.6 20v-7h2.5l.4-2.8h-2.9V8.5c0-.8.3-1.3 1.4-1.3h1.6V4.8c-.4-.1-1.2-.1-2-.1-2.2 0-3.7 1.4-3.7 3.9v1.6H8.4V13h2.5v7Z"/></svg></a><a class="cert-share-icon" data-share-platform="x" target="_blank" rel="noopener noreferrer" aria-label="Share on X" data-tooltip="X"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 6.5h2.5l7.5 11h-2.5L7 6.5Zm10 0-4.3 4.8M7 17.5l4.3-4.8" stroke-width="1.3"/></svg></a><button class="cert-share-icon" type="button" data-cert-native-share hidden aria-label="More sharing options" data-tooltip="More"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button></div></div></div>${imageGallery(card)}${itemInformation(card)}</article>`;
}

export function verify(cards = []) {
  const pathCert = certificateFromPath(location.pathname);
  const rawCert = pathCert ?? '';
  const cert = normalizeCert(rawCert) || rawCert;
  const card = normalizeCert(cert) ? findByCert(cards, normalizeCert(cert)) : null;
  const background = card ? vaultBackgroundFromCertificate(card) : '';
  return `<main class="lookup-page"><div class="lookup-wrapper"><section class="lookup-panel" aria-labelledby="lookup-title">
    ${background ? `<img class="lookup-background lookup-background-light" src="/assets/cert-background/${background}.webp" alt="" aria-hidden="true" loading="lazy">
    <img class="lookup-background lookup-background-dark" src="/assets/cert-background/dark/${background}.webp" alt="" aria-hidden="true" loading="lazy">` : ''}
    <div class="lookup-content">
    <h1 id="lookup-title">Certificate Lookup</h1>
    <p class="lookup-description">Card details are provided and maintained by the owner. This certificate page does not verify the card’s authenticity or condition.</p>
    <form class="search-bar lookup-search" onsubmit="window.__searchCertificate(event)">
      <label class="sr-only" for="certificate-search">Certificate number</label>
      <input id="certificate-search" name="cert" type="text" inputmode="numeric" autocomplete="off" maxlength="8" pattern="[0-9]{1,8}" placeholder="Enter a Cert Number" value="${escapeHTML(cert)}" required>
      ${searchClearButton()}
      <button class="search-button" type="submit">${searchIcon()}<span>Search</span></button></form>
    ${pathCert !== null ? resultMarkup(cert, cards) : ''}</div></section>${card ? reportMarkup() : ''}</div></main>`;
}

function vaultBackgroundFromCertificate(card) {
  const allowed = new Set(['grass', 'fire', 'water', 'lightning', 'psychic', 'fighting', 'darkness', 'metal', 'dragon', 'fairy', 'colorless', 'item', 'pokemon-tool', 'supporter', 'stadium', 'basic-energy', 'special-energy', 'unknown']);
  return allowed.has(card.backgroundType) ? card.backgroundType : vaultBackground(card);
}
