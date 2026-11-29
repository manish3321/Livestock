/**
 * Public privacy policy for Google Play / App Store listing.
 * Must stay outside auth so reviewers and users can open it without signing in.
 */
export function PrivacyPolicyPage() {
  const updated = '29 November 2026';

  return (
    <main className="legal-page">
      <style>{`
        .legal-page {
          min-height: 100vh;
          margin: 0;
          padding: 2.5rem 1.25rem 4rem;
          background: linear-gradient(165deg, #e8f0ea 0%, #f7f4ef 45%, #eef2f0 100%);
          color: #1a2e24;
          font-family: "Segoe UI", system-ui, sans-serif;
          line-height: 1.55;
        }
        .legal-inner {
          max-width: 42rem;
          margin: 0 auto;
          background: #fff;
          border: 1px solid #d5e0d8;
          border-radius: 16px;
          padding: 2rem 1.75rem 2.5rem;
          box-shadow: 0 12px 40px rgba(27, 67, 50, 0.08);
        }
        .legal-brand {
          display: inline-block;
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #1b4332;
          margin-bottom: 0.75rem;
        }
        .legal-inner h1 {
          margin: 0 0 0.35rem;
          font-size: 1.75rem;
          line-height: 1.2;
          color: #14261d;
        }
        .legal-meta {
          margin: 0 0 1.75rem;
          color: #5a6f64;
          font-size: 0.92rem;
        }
        .legal-inner h2 {
          margin: 1.75rem 0 0.5rem;
          font-size: 1.1rem;
          color: #1b4332;
        }
        .legal-inner p,
        .legal-inner li {
          margin: 0 0 0.75rem;
          color: #2c3f36;
          font-size: 0.98rem;
        }
        .legal-inner ul {
          margin: 0 0 0.75rem;
          padding-left: 1.2rem;
        }
        .legal-inner a {
          color: #1b4332;
          font-weight: 600;
        }
        .legal-back {
          display: inline-block;
          margin-top: 1.5rem;
          color: #1b4332;
          font-weight: 600;
          text-decoration: none;
        }
        .legal-back:hover { text-decoration: underline; }
      `}</style>
      <article className="legal-inner">
        <span className="legal-brand">Evoqed Farm Management</span>
        <h1>Privacy Policy</h1>
        <p className="legal-meta">Last updated: {updated}</p>

        <p>
          This policy explains how Evoqed Farm Management (“we”, “the app”, “the service”)
          handles information when you use our web dashboard and Android app for farm
          operations.
        </p>

        <h2>Who this service is for</h2>
        <p>
          The app is a business tool for farm owners and staff. It is not directed at
          children. Accounts are created by a farm administrator.
        </p>

        <h2>Information we collect</h2>
        <ul>
          <li>
            <strong>Account details</strong> — name, email address, role on the farm, and
            authentication credentials (passwords are stored hashed).
          </li>
          <li>
            <strong>Farm and livestock records</strong> — animal tags, herd numbers,
            breeding, health, milk/production, feed, inventory, expenses, and revenue
            entries you or your staff enter.
          </li>
          <li>
            <strong>Photos and documents</strong> — images you attach (for example animal
            photos or receipts) when you choose to upload them.
          </li>
          <li>
            <strong>Device and session data</strong> — device identifiers used for sync
            and optional push notifications (for example FCM tokens), app version, and
            basic diagnostic information needed to keep the service reliable.
          </li>
          <li>
            <strong>Camera use</strong> — the camera is used on-device to scan ear-tag QR
            codes. We do not stream or sell camera video.
          </li>
        </ul>
        <p>We do not sell personal data. We do not show third-party advertising in the app.</p>

        <h2>How we use information</h2>
        <ul>
          <li>To run farm workflows (tasks, milking rounds, breeding, inventory, reports).</li>
          <li>To sync data across your farm’s phones and the web dashboard.</li>
          <li>To send operational alerts you enable (inbox / push / SMS where configured).</li>
          <li>To secure accounts, prevent abuse, and fix product issues.</li>
        </ul>

        <h2>Where data is stored and who can see it</h2>
        <p>
          Farm data is stored on our hosted servers and related cloud infrastructure used
          to operate the product. Access is limited to your farm’s authorized users and to
          Evoqed operators when needed for support or platform administration. Data in
          transit is protected with HTTPS.
        </p>

        <h2>Sharing</h2>
        <p>
          We share data only with service providers that help us host and run the product
          (for example database, hosting, and push-notification providers), under
          agreements that limit use to providing those services. We may disclose
          information if required by law.
        </p>

        <h2>Retention and deletion</h2>
        <p>
          We keep farm and account data while your farm uses the service. Farm
          administrators can update or remove many records in the app. To request account
          or farm data deletion, contact us using the email below. We may retain limited
          records when required for security, legal, or audit reasons.
        </p>

        <h2>Your choices</h2>
        <ul>
          <li>You can decline camera or notification permissions; some features will be limited.</li>
          <li>Farm admins control who has access to the farm workspace.</li>
          <li>You can ask us for a copy or deletion of personal account data.</li>
        </ul>

        <h2>Children</h2>
        <p>
          The service is not intended for children under 13 (or the minimum age required
          in your country). We do not knowingly collect data from children.
        </p>

        <h2>Changes</h2>
        <p>
          We may update this policy as the product changes. The “Last updated” date at
          the top will change when we do. Continued use after an update means you accept
          the revised policy.
        </p>

        <h2>Contact</h2>
        <p>
          Questions or deletion requests:{' '}
          <a href="mailto:evoqedlivestock@gmail.com">evoqedlivestock@gmail.com</a>
        </p>
        <p>
          Product site:{' '}
          <a href="https://evoqedlivestockfarm.vercel.app">
            https://evoqedlivestockfarm.vercel.app
          </a>
        </p>

        <a className="legal-back" href="/login">
          ← Back to sign in
        </a>
      </article>
    </main>
  );
}
