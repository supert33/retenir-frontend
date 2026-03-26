import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0'

async function hasValidMX(domain: string): Promise<boolean> {
  try {
    const res = await fetch(`https://dns.google/resolve?name=${domain}&type=MX`)
    const data = await res.json()
    return !!(data.Answer && data.Answer.length > 0)
  } catch {
    return true
  }
}

const KNOWN_DISPOSABLE = new Set([
  'mailinator.com','guerrillamail.com','guerrillamail.net',
  'guerrillamail.org','grr.la','sharklasers.com',
  'yopmail.com','yopmail.fr','maildrop.cc',
  'trashmail.com','trashmail.me','trashmail.net',
  'spam4.me','burnermail.io','throwaway.email',
  'tempmail.com','temp-mail.org','getnada.com',
  '10minutemail.com','dispostable.com',
])

function isKnownDisposable(domain: string): boolean {
  if (KNOWN_DISPOSABLE.has(domain)) return true
  for (const d of KNOWN_DISPOSABLE) {
    if (domain.endsWith(`.${d}`)) return true
  }
  return false
}

Deno.serve(async (req) => {
  const payload = await req.text()
  const secret = Deno.env.get('HOOK_SECRET')?.replace('v1,whsec_', '')
  const headers = Object.fromEntries(req.headers)
  const wh = new Webhook(secret)

  try {
    const event = wh.verify(payload, headers) as { user?: { email?: string } }
    const email = event?.user?.email ?? ''

    if (!email) {
      return new Response('{}', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const domain = email.toLowerCase().split('@')[1] ?? ''

    if (isKnownDisposable(domain)) {
      return new Response(
        JSON.stringify({
          error: {
            http_code: 422,
            message: "Temporary and disposable email addresses aren't allowed. Please use your real email.",
          },
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const validMX = await hasValidMX(domain)
    if (!validMX) {
      return new Response(
        JSON.stringify({
          error: {
            http_code: 422,
            message: "This email address doesn't appear to be valid. Please use a real email.",
          },
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } }
      )
    }

    return new Response('{}', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

  } catch {
    return new Response(
      JSON.stringify({ error: { message: 'Invalid request' } }),
      { status: 400, headers: { 'Content-Type': 'application.json' } }
    )
  }
})