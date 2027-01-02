const { mkdirSync, readdirSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const ROOT = join(__dirname, '..')
const EXAMPLES = join(ROOT, 'example')
const OUTPUT = join(ROOT, 'projectStructureExamples')
// Installed or generated content, it is not part of the repository
const IGNORED = new Set(['.env', '.git', 'dev.db', 'generated', 'node_modules'])

const compare = (a, b) =>
  b.isDirectory() - a.isDirectory() || (a.name < b.name ? -1 : 1)

/**
 * List the content of a directory as a tree, with the directories first.
 * @param {String} directory
 * @param {String} [prefix]
 * @returns {String[]}
 */
const buildTree = (directory, prefix = '') => {
  const entries = readdirSync(directory, { withFileTypes: true })
    .filter(({ name }) => !IGNORED.has(name))
    .sort(compare)

  return entries.flatMap((entry, index) => {
    const isLast = index === entries.length - 1
    const line = `${prefix}${isLast ? '└── ' : '├── '}${entry.name}`

    if (!entry.isDirectory()) return [line]

    return [
      line,
      ...buildTree(
        join(directory, entry.name),
        `${prefix}${isLast ? '    ' : '│   '}`
      )
    ]
  })
}

const listExamples = () => {
  mkdirSync(OUTPUT, { recursive: true })

  for (const example of readdirSync(EXAMPLES))
    writeFileSync(
      join(OUTPUT, `${example}.txt`),
      `${buildTree(join(EXAMPLES, example)).join('\n')}\n`
    )
}

if (require.main === module) listExamples()

module.exports = { buildTree, EXAMPLES, OUTPUT }
