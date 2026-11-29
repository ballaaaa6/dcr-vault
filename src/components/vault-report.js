import {showToast} from './toast.js';

export async function showVaultReport() {
  const params = new URLSearchParams(location.search);
  const id = params.get('report'), cardId = params.get('id');
  if (!id || !cardId) return;
  try {
    const response = await fetch('/api/notifications');
    if (!response.ok) throw new Error();
    const {notifications} = await response.json();
    const report = notifications.find(item => item.id === id && item.card_id === cardId && item.card_exists);
    const target = document.querySelector('.vault-detail');
    if (!report || !target || !document.querySelector(`.vault-row[aria-pressed="true"]`) || document.querySelector('.vault-row[aria-pressed="true"]').dataset.cardId !== cardId) return;
    const section = document.createElement('section');
    section.className = 'vault-report';
    const heading = document.createElement('h2'); heading.textContent = 'Reported information';
    const text = document.createElement('p'); text.textContent = report.details;
    section.append(heading, text); target.append(section);
    requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
  } catch { showToast('Unable to load report details. Open the notification to try again.', 'error'); }
}
