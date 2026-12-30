const form = document.getElementById('contact')
const result = document.getElementById('result')
form.addEventListener('submit', async (event) => {
  event.preventDefault()
  let ok = false
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: form.email.value,
        message: form.message.value,
      }),
    })
    ok = response.ok
  } catch {
    // offline or blocked: shown as a failure below
  }
  result.hidden = false
  result.textContent = ok
    ? 'Message received! 🦊'
    : "🤷 Error! It's us, not you! 🤦"
  if (ok) form.reset()
})
