/**
 * Public terms for Google Play / store listing.
 * Must stay outside auth so reviewers can open it without signing in.
 */
export function TermsOfServicePage() {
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
        <h1>Terms of Service</h1>
        <p className="legal-meta">Last updated: {updated}</p>

        <p>
          These terms cover use of Evoqed Farm Management — the web dashboard and
          Android app used to run farm operations (“the service”). By creating an
          account or using the service, you agree to these terms.
        </p>

        <h2>The service</h2>
        <p>
          Evoqed Farm Management is a business software tool for recording and
          coordinating farm work (animals, milking, breeding, health, inventory,
          tasks, and related records). Features may change as we improve the product.
        </p>

        <h2>Accounts and access</h2>
        <ul>
          <li>A farm administrator creates and manages user accounts for that farm.</li>
          <li>You must keep login details confidential and use accurate information.</li>
          <li>You are responsible for activity under accounts issued to your farm.</li>
          <li>We may suspend access that harms the service, other customers, or security.</li>
        </ul>

        <h2>Your farm data</h2>
        <p>
          Records you enter remain your farm’s operational data. You grant us permission
          to host, process, and back up that data as needed to provide the service. Our{' '}
          <a href="/privacy">Privacy Policy</a> explains how personal information is handled.
        </p>

        <h2>Acceptable use</h2>
        <ul>
          <li>Use the service only for lawful farm and business purposes.</li>
          <li>Do not attempt to break security, scrape, or disrupt the platform.</li>
          <li>Do not upload unlawful, harmful, or infringing content.</li>
        </ul>

        <h2>Availability and disclaimers</h2>
        <p>
          We aim for reliable uptime but do not guarantee uninterrupted access. The
          service helps organize farm work; it does not replace veterinary, legal, or
          financial advice. To the extent allowed by law, the service is provided
          “as is” without warranties of merchantability or fitness for a particular purpose.
        </p>

        <h2>Limitation of liability</h2>
        <p>
          To the extent allowed by law, Evoqed is not liable for indirect, incidental,
          or consequential losses (including lost production, livestock outcomes, or
          profits) arising from use of the service. Our total liability for any claim
          relating to the service is limited to the fees you paid us for the service in
          the three months before the claim (or zero if you paid nothing).
        </p>

        <h2>Changes</h2>
        <p>
          We may update these terms. The “Last updated” date will change when we do.
          Continued use after an update means you accept the revised terms.
        </p>

        <h2>Contact</h2>
        <p>
          Questions:{' '}
          <a href="mailto:evoqedlivestock@gmail.com">evoqedlivestock@gmail.com</a>
        </p>
        <p>
          <a href="/privacy">Privacy Policy</a>
          {' · '}
          <a href="https://evoqedlivestockfarm.vercel.app">Product site</a>
        </p>

        <a className="legal-back" href="/login">
          ← Back to sign in
        </a>
      </article>
    </main>
  );
}
