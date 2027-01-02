const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const { engines } = require('../../package.json')
const versions = require('../../lib/src/versions/package.json')

const ROOT = join(__dirname, '../..')
const SUPPORTED = ['24', '26']
// Used by the generated projects
const LATEST = SUPPORTED.at(-1)

const read = path => readFileSync(join(ROOT, path), 'utf8')
const versionsIn = (path, pattern) =>
  [...read(path).matchAll(pattern)].map(([, major]) => major)

describe('Node.js version', () => {
  it('supports the two latest LTS versions', () => {
    // 24.11.0 is the first LTS release of Node.js 24
    expect(engines.node).toBe('^24.11.0 || >=26.0.0')
    expect(read('README.md')).toContain(
      'Node.js 24 (24.11 or newer), or 26 or newer, is required.'
    )
  })

  it('tests every supported version in CI', () => {
    const workflow = '.github/workflows/lint-test.yml'

    expect(read(workflow)).toContain(
      `node-version: [${SUPPORTED.map(major => `${major}.x`).join(', ')}]`
    )
    expect(new Set(versionsIn(workflow, /node-version: (\d+)/g))).toEqual(
      new Set([LATEST])
    )
  })

  it.each([
    'lib/templates/config/ghat/lint.yml.ejs',
    'lib/templates/config/ghat/test.yml.ejs'
  ])('generates projects with the latest version: %s', path => {
    expect(versionsIn(path, /node-version: (\d+)/g)).toEqual([LATEST])
  })

  it('generates a Dockerfile and types with the latest version', () => {
    expect(read('lib/templates/config/Dockerfile.ejs')).toMatch(
      new RegExp(`^FROM node:${LATEST}-alpine\n`)
    )
    expect(versions.dependencies['@types/node']).toMatch(
      new RegExp(`^\\^${LATEST}\\.`)
    )
  })
})
