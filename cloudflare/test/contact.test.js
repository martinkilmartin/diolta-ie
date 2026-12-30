import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { onRequestPost } from '../functions/api/contact.js'

const env = {
  SENDPULSE_ID: 'id',
  SENDPULSE_SECRET: 'secret',
  CONTACT_FROM_EMAIL: 'from@example.com',
  CONTACT_FROM_NAME: 'From',
  CONTACT_TO_EMAIL: 'to@example.com',
  CONTACT_TO_NAME: 'To',
}
const good = { email: 'a@example.com', message: 'Dia dhuit <b>é</b>' }
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const mockSendPulse = ({ auth = 200, result = true } = {}) => {
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) })
    return url.endsWith('/oauth/access_token')
      ? Response.json({ access_token: 'token' }, { status: auth })
      : Response.json({ result })
  }
  return calls
}

const post = (body, { country = 'IE', vars = env } = {}) => {
  const request = new Request('https://diolta.ie/api/contact', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  Object.defineProperty(request, 'cf', { value: { country } })
  return onRequestPost({ request, env: vars })
}

test('sends the message, escaped, from allowed countries', async () => {
  for (const country of ['IE', 'CA', 'GB']) {
    const calls = mockSendPulse()
    assert.equal((await post(good, { country })).status, 200)
    assert.equal(calls.length, 2)
    assert.equal(calls[1].init.headers.Authorization, 'Bearer token')
    const { email } = calls[1].body
    assert.equal(email.to[0].email, 'to@example.com')
    assert.equal(
      Buffer.from(email.html, 'base64').toString('utf8'),
      '<h1>a@example.com</h1><p>Dia dhuit &lt;b&gt;é&lt;/b&gt;</p>'
    )
  }
})

test('sends the longest message the form allows', async () => {
  mockSendPulse()
  const message = 'é'.repeat(10000)
  assert.equal((await post({ ...good, message })).status, 200)
})

test('blocks other and unknown countries before sending', async () => {
  const calls = mockSendPulse()
  assert.equal((await post(good, { country: 'US' })).status, 451)
  assert.equal((await post(good, { country: null })).status, 451)
  assert.equal(calls.length, 0)
})

test('refuses bad input', async () => {
  const calls = mockSendPulse()
  for (const body of [
    'not json',
    'null',
    {},
    { ...good, email: 'nope' },
    { ...good, message: 'x' },
    { ...good, message: 'x'.repeat(10001) },
  ]) {
    assert.equal((await post(body)).status, 400)
  }
  assert.equal(calls.length, 0)
})

test('reports missing settings and SendPulse failures', async (t) => {
  t.mock.method(console, 'error', () => {})
  let calls = mockSendPulse()
  assert.equal((await post(good, { vars: {} })).status, 503)
  assert.equal(calls.length, 0)
  mockSendPulse({ auth: 401 })
  assert.equal((await post(good)).status, 502)
  mockSendPulse({ result: false })
  assert.equal((await post(good)).status, 502)
})
