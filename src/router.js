import {getVaultCapacity} from './components/vault-capacity.js';
import {header, bindHeader, headerSkeleton} from './components/header.js';
import {getCurrentUser} from './auth.js';
import {manageCodes, initializeManageCodes} from './pages/manage-codes.js';
import {home} from './pages/home.js';
import {billing} from './pages/billing.js';
import {geminiUsage, initializeGeminiUsage} from './pages/gemini-usage.js';
import {profile, initializeProfile} from './pages/profile.js';
import {initializeSearchPage, search} from './pages/search.js';
import {batchIntakeMarkup} from './pages/batch-intake-view.js';
import {initializeBatchIntake} from './pages/batch-intake.js';
import {unmountBatchCatalogs} from './pages/batch-intake-catalog.js';
import {destroyCatalogSuggestions} from './pages/search-catalog.js';
import {initializeVault, vault} from './pages/vault.js';
import {label, initializeLabel} from './pages/label.js';
import {loginPage, initializeLogin} from './pages/login.js';
import {verify} from './pages/verify.js';
import {initializeCertificateViewer} from './components/certificate-viewer.js';
import {initializeCertificateActions} from './components/certificate-actions.js';
import {initializeCertificateReport} from './components/certificate-report.js';
import {showVaultReport} from './components/vault-report.js';
import {importPage} from './pages/import.js';
import {getCards, getCertificate} from './store/cards.js';
import {locationsRequest} from './store/locations.js';
import {collectionsRequest} from './store/collections.js';
import {addVaultImages} from './store/vault-images.js';
import {escapeHTML} from './utils/format.js';
import {certificateFromPath, normalizeCert} from './utils/cert.js';
import {pageSkeleton} from './components/page-skeleton.js';
import {cachedPageSkeleton, savePageSkeleton} from './components/skeleton-from-layout.js';
import {collectionsPage, sharedView} from './pages/collections-view.js';
import {initializeCollections} from './pages/collections.js';
import {cardSearchPage, initializeCardSearch, unmountCardSearchFilters} from './pages/card-search.js';

let renderVersion = 0;
const privatePaths = new Set(['/archive', '/vault', '/cards/wishlist', '/showcase', '/label', '/import', '/profile', '/billing', '/gemini-usage', '/manage-codes']);

function footer() {
  return `<footer class="site-footer no-print"><span>© ${new Date().getFullYear()} DCR Card Vault</span><span>Public certificates. Private vault.</span></footer>`;
}

function failurePage(error) {
  return `<main class="app-page"><section class="surface-card"><h1>We couldn’t load this page.</h1><p class="page-description">${escapeHTML(error.message || 'Please try again in a moment.')}</p><button class="btn btn-primary" type="button" onclick="location.reload()">Try again</button></section></main>`;
}

function requireLogin(route) {
  location.href = `/login?next=${encodeURIComponent(route)}`;
}

function showPageLoading(app, path, isCertificate) {
  const privacy = path === '/privacy' || path === '/privacy/';
  app.innerHTML = (privacy ? '' : headerSkeleton()) + pageSkeleton(path, isCertificate) + (privacy ? '' : footer());
}

export async function render() {
  destroyCatalogSuggestions();
  unmountCardSearchFilters();
  unmountBatchCatalogs();
  const version = ++renderVersion;
  const route = location.pathname + location.search;
  const path = location.pathname;
  const isCertificate = certificateFromPath(path) !== null;
  const sharedToken =  /^\/showcase\/[^/]+\/([A-Za-z0-9]{8})\/?$/.exec(path)?.[1];
  const ownerCollection = /^\/showcase\/([^/]+)\/?$/.exec(path)?.[1];
  const app = document.getElementById('app');
  if (path !== '/login') showPageLoading(app, path, isCertificate);
  if (path === '/privacy' || path === '/privacy/') {
    const {privacyPage} = await import('./pages/privacy.js');
    if (version !== renderVersion || location.pathname + location.search !== route) return;
    app.innerHTML = privacyPage();
    document.title = 'Privacy Policy — DCR Card Vault';
    return;
  }
  if (path === '/login') {
    app.innerHTML = loginPage();
    await initializeLogin();
    return;
  }

  let user = null;
  try { user = await getCurrentUser(); } catch {}
  if (version !== renderVersion || location.pathname + location.search !== route) return;
  if ((privatePaths.has(path) || ownerCollection) && !user) { requireLogin(route); return; }
  const cached = cachedPageSkeleton(path, user?.id);
  if (cached) app.querySelector('[role="status"] > [aria-hidden="true"]').innerHTML = cached;

  let content = home();
  let failed = false;
  let collectionData;
  try {
    if (sharedToken) {
      const response = await fetch(`/api/shared-collection/${sharedToken}`, {referrerPolicy: 'no-referrer'});
      if (!response.ok) throw new Error('This showcase link is unavailable or sharing has been turned off.');
      content = sharedView((await response.json()).collection);
    }
    else if (path === '/showcase' || ownerCollection) {
      const [groups, cards] = await Promise.all([collectionsRequest(), getCards()]);
      collectionData = [groups.collections, await addVaultImages(cards), ownerCollection];
      content = collectionsPage();
    }
    else if (path === '/manage-codes') content = user?.vaultOwner ? manageCodes() : failurePage(new Error('Access denied.'));
    else if (path === '/gemini-usage') content = user?.vaultOwner ? geminiUsage() : failurePage(new Error('Access denied.'));
    else if (path === '/billing') content = billing();
    else if (path === '/profile') content = profile(user, await getCards());
    else if (path === '/archive') {
      const editId = new URLSearchParams(location.search).get('edit');
      const card = editId ? (await getCards()).find(item => item.id === editId) : null;
      if (editId && !card) throw new Error('Card not found in your vault.');
      content = editId ? search(card) : batchIntakeMarkup();
    }
    else if (path === '/cards' || path === '/cards/wishlist') {
      const params = new URLSearchParams(location.search);
      content = cardSearchPage({wishlist: path === '/cards/wishlist', query: params.get('q') || '', sort: params.get('sort')});
    }
    else if (path === '/import') content = importPage(user);
    else if (path === '/verify' || isCertificate) content = await certificatePage();
    else if (['/vault', '/label'].includes(path)) content = await privatePage(path);
  } catch (error) { content = failurePage(error); failed = true; }
  if (version !== renderVersion || location.pathname + location.search !== route) return;
  app.innerHTML = header(path, user) + content + footer();
  bindHeader();
  if (failed) return;
  if (path === '/manage-codes' && user?.vaultOwner) initializeManageCodes();
  if (path === '/gemini-usage' && user?.vaultOwner) initializeGeminiUsage();
  if (path === '/profile') initializeProfile(user);
  if (path === '/archive') {
    if (new URLSearchParams(location.search).has('edit')) initializeSearchPage();
    else initializeBatchIntake(user?.vault);
  }
  if (path === '/vault') {
    showVaultReport();
    initializeVault();
    import('./components/first-card-celebration.js').then(({celebrateFirstCard}) =>
      celebrateFirstCard(() => version === renderVersion && location.pathname === '/vault'));
  }
  if (path === '/showcase' || ownerCollection) initializeCollections(...collectionData);
  if (path === '/label') initializeLabel();
  if (path === '/cards' || path === '/cards/wishlist') {
    document.title = path === '/cards' ? 'Card Search — DCR Card Vault' : 'Wishlist — DCR Card Vault';
    initializeCardSearch();
  }
  if (path === '/verify' || isCertificate) { initializeCertificateViewer(); initializeCertificateActions(); initializeCertificateReport(user); }
  savePageSkeleton(path, user?.id, app.querySelector('main'));
  window.scrollTo(0, 0);
}

async function privatePage(path) {
  const cards = await getCards();
  if (path === '/vault') {
    const params = new URLSearchParams(location.search);
    if (params.has('report') && !cards.some(card => card.id === params.get('id'))) throw new Error('This card is no longer in your vault. You can still read the report in notifications.');
    const [locations, collections, images, capacity] = await Promise.all([locationsRequest(), collectionsRequest(), addVaultImages(cards), getVaultCapacity()]);
    return vault(images, locations.locations, collections.collections, capacity);
  }
  if (path === '/label') return label(cards);
}

async function certificatePage() {
  const cert = normalizeCert(certificateFromPath(location.pathname));
  const card = cert ? await getCertificate(cert) : null;
  return verify(card ? await addVaultImages([card]) : []);
}
