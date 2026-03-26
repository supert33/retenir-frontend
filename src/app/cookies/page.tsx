export default function CookiesPage() {
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '60px 24px', 
                  fontFamily: 'system-ui', color: '#fff', background: '#000',
                  minHeight: '100vh' }}>
      <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>Cookie Policy</h1>
      <p style={{ color: '#888', marginBottom: 40 }}>Last updated: March 2026</p>

      <h2 style={{ fontSize: 18, marginBottom: 12 }}>What are cookies?</h2>
      <p style={{ color: '#aaa', lineHeight: 1.8, marginBottom: 32 }}>
        Cookies are small text files stored on your device when you visit a website.
      </p>

      <h2 style={{ fontSize: 18, marginBottom: 12 }}>What cookies does Retenir use?</h2>
      <p style={{ color: '#aaa', lineHeight: 1.8, marginBottom: 16 }}>
        Retenir only uses essential cookies required for authentication and security.
        We do not use any tracking, advertising, or third-party cookies.
      </p>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 32 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #333' }}>
            <th style={{ textAlign: 'left', padding: '10px 0', color: '#fff', fontSize: 13 }}>Cookie</th>
            <th style={{ textAlign: 'left', padding: '10px 0', color: '#fff', fontSize: 13 }}>Purpose</th>
            <th style={{ textAlign: 'left', padding: '10px 0', color: '#fff', fontSize: 13 }}>Duration</th>
          </tr>
        </thead>
        <tbody>
          {[
            { name: 'sb-access-token', purpose: 'Keeps you logged in', duration: 'Session' },
            { name: 'sb-refresh-token', purpose: 'Refreshes your session automatically', duration: '30 days' },
          ].map(row => (
            <tr key={row.name} style={{ borderBottom: '1px solid #222' }}>
              <td style={{ padding: '12px 0', color: '#9aeabe', fontSize: 13, fontFamily: 'monospace' }}>{row.name}</td>
              <td style={{ padding: '12px 0', color: '#aaa', fontSize: 13 }}>{row.purpose}</td>
              <td style={{ padding: '12px 0', color: '#aaa', fontSize: 13 }}>{row.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 style={{ fontSize: 18, marginBottom: 12 }}>Do I need to consent?</h2>
      <p style={{ color: '#aaa', lineHeight: 1.8, marginBottom: 32 }}>
        Because we only use essential cookies, no consent banner is required. 
        These cookies are necessary for Retenir to function and cannot be disabled 
        without breaking the application.
      </p>

      <h2 style={{ fontSize: 18, marginBottom: 12 }}>Contact</h2>
      <p style={{ color: '#aaa', lineHeight: 1.8 }}>
        Questions? Email us at{' '}
        <a href="mailto:hi@retenir.app" style={{ color: '#9aeabe' }}>hi@retenir.app</a>
      </p>
    </div>
  )
}
