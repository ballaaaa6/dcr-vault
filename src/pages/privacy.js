import '../styles/privacy.css';

export function privacyPage() {
  return `  <div class="privacy-art" aria-hidden="true"><div class="privacy-branch"></div><div class="privacy-petals"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
  <div class="privacy-shell">
    <main class="privacy-page">
      <div class="privacy-intro">
        <h1>Privacy policy</h1>
        <p>DCR Card Vault helps collectors organize their card collections. This policy explains the information used to sign in and store a collection.</p>
        <p class="privacy-updated">Last updated · November 30, 2026</p>
      </div>
      <div class="privacy-layout">
        <article class="privacy-content">
          <section id="information"><h2>Information we store</h2>
            <p>When you sign in with Google, we store your Google account identifier, email address, display name, and profile photo URL. When you report certificate information, we store your account ID, the report text, and the card involved. The card owner can see the report text.</p>
            <p>If you edit your profile, we store your chosen display name and uploaded profile photo with your account.</p>
            <p>Your vault may store card names, sets, years, card numbers, grades, certificate numbers, status, prices, dates, purchase or sale sources, and notes that you enter.</p>
          </section>
          <section id="use"><h2>How we use it</h2>
            <p>We use this information to create your account, keep you signed in, and show your saved cards, certificate search results, and labels.</p>
            <p>Certificate numbers, card details, and card photos are publicly accessible through certificate lookup. Account information, prices, dates, sources, and notes remain private to the account that created or imported them.</p>
            <p>We do not sell account or collection data.</p>
          </section>
          <section id="google"><h2>Google sign-in</h2>
            <p>Google Identity Services is used to authenticate your account. DCR Card Vault requests the basic identity scopes for sign-in only. It does not access your Gmail inbox or email messages.</p>
          </section>
          <section id="storage"><h2>Storage and security</h2>
            <p>Account and card data are stored in Cloudflare D1. Sign-in uses an HttpOnly session cookie; the database stores a hash of the session token. Sessions expire after 30 days. If you open an invitation link, a separate first-party cookie remembers the latest invitation for up to 30 days. If you create an account, we record the invitation to award extra vault capacity.</p>
            <p>Card photos are stored by our image service and are publicly accessible through certificate lookup.</p>
            <p>When adding cards, draft details are stored in Cloudflare D1 and draft photos are stored privately in Cloudflare R2 so you can return to them. Drafts expire after seven days of inactivity and temporary photos are cleaned up after the draft is removed or expires.</p>
            <p>If you choose to identify a card, its front photo is sent to Google's Gemini service for analysis. Review the result before saving. The card details and photos become publicly accessible through certificate lookup after they are saved.</p>
          </section>
          <section id="import"><h2>Importing old browser records</h2>
            <p>On first sign-in from a browser with older DCR Vault records, you can select which cards to import. The original browser copy remains in place. Import does not upload card photos.</p>
          </section>
          <section id="questions"><h2>Questions or data requests</h2>
            <p>For questions or requests to correct or remove account data, contact the support email shown on the Google sign-in consent screen.</p>
          </section>
        </article>
      </div>
    </main>
    <footer class="privacy-footer"><span class="privacy-copyright">© 2026 DCR Card Vault</span><a href="/login">Back to Login</a></footer>
  </div>`;
}
