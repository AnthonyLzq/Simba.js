const { spawnSync } = require('node:child_process')
const { existsSync, readdirSync } = require('node:fs')
const { join } = require('node:path')

const { EXAMPLES } = require('./listExamples')

const SEVERITIES = ['critical', 'high', 'moderate', 'low', 'info']
const NOT_BLOCKING = new Set(['moderate', 'low', 'info'])
// The generated projects start with tsx, although it is a devDependency
const RUNTIME_PATH = /^\.>tsx(>|$)/

/**
 * Advisories without a compatible fix that do not affect the generated code.
 * Each one needs the reason, and what has to happen to remove it.
 */
const ACCEPTED = {
  'GHSA-x8rm-f576-gq67':
    'Only the PhoneNumber scalar, which is not used. Fixed in graphql-scalars 2, remove it when type-graphql supports that major.',
  'GHSA-c4qx-w738-7hr3':
    'Only mergeIncrementalResult, which nothing calls. @apollo/server 5 does not allow the fixed version, remove it when type-graphql supports graphql 17 and @apollo/server 6 can be used.'
}

/**
 * @param {String} output Output of `pnpm audit --json`
 * @returns {Object[]}
 */
const parseReport = output => {
  let report

  try {
    report = JSON.parse(output)
  } catch {}

  if (!report?.advisories) throw new Error(`pnpm audit failed: ${output}`)

  return Object.values(report.advisories)
}

/**
 * pnpm exits with an error when it finds something, so the exit code can not
 * tell if the audit worked.
 *
 * @param {String} example
 * @param {String[]} [args]
 * @returns {Object[]}
 */
const audit = (example, args = []) => {
  const { stdout, stderr } = spawnSync('pnpm', ['audit', '--json', ...args], {
    cwd: join(EXAMPLES, example),
    encoding: 'utf8'
  })

  return parseReport(stdout || stderr || '')
}

/**
 * @param {{ example: String, all: Object[], production: Object[] }[]} reports
 * @returns {Advisory[]} Sorted by severity
 */
const mergeReports = reports => {
  const merged = new Map()

  for (const { example, all, production } of reports) {
    const inProduction = new Set(
      production.map(a => a.github_advisory_id ?? a.url)
    )

    for (const advisory of all) {
      const id = advisory.github_advisory_id ?? advisory.url
      const entry = merged.get(id) ?? {
        id,
        url: advisory.url,
        package: advisory.module_name,
        severity: advisory.severity,
        title: advisory.title,
        patched: advisory.patched_versions,
        installed: [],
        production: false,
        examples: []
      }

      entry.production ||=
        inProduction.has(id) ||
        advisory.findings.some(({ paths }) =>
          paths.some(path => RUNTIME_PATH.test(path))
        )
      entry.examples.push(example)
      entry.installed = [
        ...new Set([
          ...entry.installed,
          ...advisory.findings.map(({ version }) => version)
        ])
      ]
      merged.set(id, entry)
    }
  }

  return [...merged.values()].sort(
    (a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity)
  )
}

/**
 * @param {Advisory[]} advisories
 * @param {Object<string,string>} accepted
 * @returns {{ blocking: Advisory[], solved: String[] }}
 */
const review = (advisories, accepted) => {
  const ids = new Set(advisories.map(({ id }) => id))

  return {
    blocking: advisories.filter(
      ({ id, production, severity }) =>
        production && !NOT_BLOCKING.has(severity) && !accepted[id]
    ),
    solved: Object.keys(accepted).filter(id => !ids.has(id))
  }
}

const main = () => {
  const isInstalled = example =>
    existsSync(join(EXAMPLES, example, 'node_modules'))
  const all = readdirSync(EXAMPLES)
  const examples = all.filter(isInstalled)
  const skipped = all.filter(example => !isInstalled(example))

  if (!examples.length)
    throw new Error('There are no installed examples, run a build script first')

  const advisories = mergeReports(
    examples.map(example => ({
      example,
      all: audit(example),
      production: audit(example, ['--prod'])
    }))
  )
  const { blocking, solved } = review(advisories, ACCEPTED)

  console.log(`Audited: ${examples.join(', ')}`)
  console.log(`Not installed, skipped: ${skipped.join(', ') || 'none'}\n`)

  for (const advisory of advisories) {
    const scope = advisory.production ? 'production' : 'development'

    console.log(
      `${blocking.includes(advisory) ? 'BLOCKING ' : ''}${advisory.severity} (${scope}) ${advisory.package} ${advisory.installed.join(', ')}, fixed in ${advisory.patched}`
    )
    console.log(`  ${advisory.title}`)
    console.log(`  ${advisory.url}`)
    console.log(`  Examples: ${advisory.examples.join(', ')}`)
    if (ACCEPTED[advisory.id])
      console.log(`  Accepted: ${ACCEPTED[advisory.id]}`)
    console.log('')
  }

  for (const id of solved)
    console.log(`${id} was not found, it may be removed from ACCEPTED`)

  console.log(`${advisories.length} advisories, ${blocking.length} blocking`)

  if (blocking.length) process.exitCode = 1
}

if (require.main === module) main()

module.exports = { ACCEPTED, mergeReports, parseReport, review }

/**
 * @typedef {Object} Advisory
 * @property {String} id
 * @property {String} url
 * @property {String} package
 * @property {String} severity
 * @property {String} title
 * @property {String} patched
 * @property {String[]} installed
 * @property {Boolean} production
 * @property {String[]} examples
 */
