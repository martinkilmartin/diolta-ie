// POST /api/contact: emails the contact form through SendPulse.
// Needs these variables in the Pages project: SENDPULSE_ID, SENDPULSE_SECRET,
// CONTACT_FROM_EMAIL, CONTACT_FROM_NAME, CONTACT_TO_EMAIL, CONTACT_TO_NAME.
const ALLOWED_COUNTRIES = ['IE', 'CA', 'GB']
const REQUIRED = [
  'SENDPULSE_ID',
  'SENDPULSE_SECRET',
  'CONTACT_FROM_EMAIL',
  'CONTACT_TO_EMAIL',
]

const json = (status, body) => Response.json(body, { status })

const escapeHtml = (text) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[
        c
      ])
  )

const toBase64 = (text) => {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
}

export async function onRequestPost({ request, env }) {
  if (!ALLOWED_COUNTRIES.includes(request.cf?.country)) {
    return json(451, { error: 'Not available in your country' })
  }

  let data
  try {
    data = await request.json()
  } catch {
    return json(400, { error: 'Invalid request' })
  }
  const email = typeof data?.email === 'string' ? data.email.trim() : ''
  const message = typeof data?.message === 'string' ? data.message.trim() : ''
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    message.length < 3 ||
    message.length > 10000
  ) {
    return json(400, { error: 'Invalid email or message' })
  }

  if (REQUIRED.some((name) => !env[name])) {
    console.error('Contact form is not configured')
    return json(503, { error: 'Contact form is not configured' })
  }

  try {
    const auth = await fetch('https://api.sendpulse.com/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: env.SENDPULSE_ID,
        client_secret: env.SENDPULSE_SECRET,
      }),
    })
    if (!auth.ok) throw new Error(`SendPulse sign-in failed: ${auth.status}`)
    const { access_token: token } = await auth.json()

    const sent = await fetch('https://api.sendpulse.com/smtp/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        email: {
          subject: 'díolta.ie Enquiry',
          html: toBase64(
            `<h1>${escapeHtml(email)}</h1><p>${escapeHtml(message)}</p>`
          ),
          text: `${email}\n\n${message}`,
          from: { name: env.CONTACT_FROM_NAME, email: env.CONTACT_FROM_EMAIL },
          to: [{ name: env.CONTACT_TO_NAME, email: env.CONTACT_TO_EMAIL }],
        },
      }),
    })
    const outcome = await sent.json().catch(() => ({}))
    if (!sent.ok || outcome.result !== true) {
      throw new Error(`SendPulse refused the email: ${sent.status}`)
    }
    return json(200, { result: true })
  } catch (error) {
    console.error(error)
    return json(502, { error: 'Message could not be sent' })
  }
}
