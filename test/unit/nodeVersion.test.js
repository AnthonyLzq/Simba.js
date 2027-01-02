const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const { engines } = require('../../package.json')
const versions = require('../../lib/src/versions/package.json')

const ROOT = join(__dirname, '../..')
const read = path => readFileSync(join(ROOT, path), 'utf8')
const [, MAJOR] = engines.node.match(/^>=(\d+)\./)

describe('Node.js version', () => {
  it('only supports versions in active support', () => {
    expect(Number(MAJOR)).toBeGreaterThanOrEqual(26)
  })

  it.each([
    'lib/templates/config/ghat/lint.yml.ejs',
    'lib/templates/config/ghat/test.yml.ejs',
    '.github/workflows/lint-test.yml'
  ])('is the same in %s', path => {
    const used = [...read(path).matchAll(/node-version: \[?(\d+)/g)]

    expect(used.length).toBeGreaterThan(0)
    for (const [, major] of used) expect(major).toBe(MAJOR)
  })

  it('is the same in the generated Dockerfile and types', () => {
    expect(read('lib/templates/config/Dockerfile.ejs')).toMatch(
      new RegExp(`^FROM node:${MAJOR}-alpine\n`)
    )
    expect(versions.dependencies['@types/node']).toMatch(
      new RegExp(`^\\^${MAJOR}\\.`)
    )
  })

  it('is the same in the documentation', () => {
    expect(read('README.md')).toContain(
      `Node.js ${MAJOR} or newer is required.`
    )
  })
})
