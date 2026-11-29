import {showToast} from './toast.js';

export function reportMarkup() {
  return `<p class="cert-report-link">Found incorrect information? <button type="button" data-report-open>Report it to the owner</button></p>
    <dialog class="certificate-report-dialog two-choice-dialog" aria-labelledby="report-title"><button class="dialog-close" type="button" data-report-close aria-label="Close">×</button>
    <form data-report-form><h2 id="report-title">Report incorrect information</h2><p>Let the owner know what needs to be corrected.</p>
    <label class="form-field" for="report-details"><span>Details</span><textarea class="form-control" id="report-details" rows="5" maxlength="1000" required placeholder="Describe what needs to be corrected"></textarea></label>
    <p data-report-status role="status"></p><div class="two-choice-actions"><button class="btn btn-ghost" type="button" data-report-cancel>Cancel</button><button class="btn btn-primary" type="submit">Send report</button></div></form></dialog>`;
}

export function initializeCertificateReport(user) {
  const record = document.querySelector('.cert-record');
  if (!record) return;
  const dialog = document.querySelector('.certificate-report-dialog');
  const open = () => {
    if (!user) {
      const next = `${location.pathname}?report=1`;
      location.href = `/login?next=${encodeURIComponent(next)}`;
      return;
    }
    dialog.showModal();
  };
  document.querySelector('[data-report-open]').addEventListener('click', open);
  dialog.querySelectorAll('[data-report-close], [data-report-cancel]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.querySelector('form').addEventListener('submit', async event => {
    event.preventDefault();
    const button = dialog.querySelector('[type=submit]'), status = dialog.querySelector('[data-report-status]');
    button.disabled = true; status.textContent = '';
    try {
      const response = await fetch('/api/certificate-reports', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({cert: record.dataset.cert, details: dialog.querySelector('textarea').value})});
      const result = await response.json();
      if (response.status === 401) { location.href = `/login?next=${encodeURIComponent(location.pathname + '?report=1')}`; return; }
      if (!response.ok) throw new Error(result.error);
      dialog.close(); dialog.querySelector('form').reset(); showToast('Report sent to the owner.', 'success');
    } catch (error) { status.textContent = error.message || 'Unable to send report. Please try again.'; }
    finally { button.disabled = false; }
  });
  if (user && new URLSearchParams(location.search).get('report') === '1') {
    history.replaceState(null, '', location.pathname); open();
  }
}
