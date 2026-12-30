import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('../public/', import.meta.url)
const pages = readdirSync(root).filter((name) => name.endsWith('.html'))

test('every page is complete and its own links and files exist', () => {
  assert.equal(pages.length, 6)
  for (const page of pages) {
    const html = readFileSync(new URL(page, root), 'utf8')
    assert.doesNotMatch(html, /undefined|@@/, page)
    assert.match(html, /<title>[^<]+<\/title>/, page)
    for (const [, path] of html.matchAll(/(?:href|src)="\/([^"]*)"/g)) {
      const file = path === '' ? 'index.html' : path
      assert.ok(
        existsSync(new URL(file, root)) ||
          existsSync(new URL(`${file}.html`, root)),
        `${page}: /${path}`
      )
    }
  }
})
