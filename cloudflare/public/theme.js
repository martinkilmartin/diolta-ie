{
  const root = document.documentElement
  const read = () => {
    try {
      return localStorage.getItem('theme')
    } catch {
      return null
    }
  }
  root.dataset.theme = read() === 'emerald' ? 'emerald' : 'cupcake'
  addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme')
    const show = () => {
      button.textContent = root.dataset.theme === 'cupcake' ? '☀️' : '🌙'
    }
    show()
    button.addEventListener('click', () => {
      root.dataset.theme =
        root.dataset.theme === 'cupcake' ? 'emerald' : 'cupcake'
      try {
        localStorage.setItem('theme', root.dataset.theme)
      } catch {
        // storage is blocked: the choice lasts for this page only
      }
      show()
    })
  })
}
