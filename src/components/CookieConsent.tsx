'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export function CookieConsent() {
  const [showConsent, setShowConsent] = useState(false);

  useEffect(() => {
    // Check if the user has already consented
    const hasConsented = localStorage.getItem('cookie_consent');
    if (!hasConsented) {
      setShowConsent(true);
    }
  }, []);

  const acceptCookies = () => {
    localStorage.setItem('cookie_consent', 'true');
    setShowConsent(false);
  };

  if (!showConsent) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'var(--bg-elevated)',
        borderTop: '1px solid var(--border-accent)',
        padding: 'var(--space-4)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
        boxShadow: '0 -4px 12px rgba(0,0,0,0.1)',
      }}
    >
      <div style={{ maxWidth: 'var(--max-width)', margin: '0 auto', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-8)', width: '100%' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-size-sm)', margin: 0, lineHeight: 1.5, flex: 1 }}>
          We use cookies to improve your experience. By continuing to use this site, you agree to our{' '}
          <Link href="/cookies" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
            Cookie Policy
          </Link>
          {' '}and{' '}
          <Link href="/privacy" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
            Privacy Policy
          </Link>.
        </p>
        <button
          onClick={acceptCookies}
          className="landing-btn-primary"
          style={{
            whiteSpace: 'nowrap',
            padding: 'var(--space-2) var(--space-6)',
            borderRadius: 'var(--radius)',
            background: 'var(--accent)',
            color: 'white',
            fontWeight: 500,
            border: 'none',
            cursor: 'pointer',
          }}
        >
          Accept & Continue
        </button>
      </div>
    </div>
  );
}
