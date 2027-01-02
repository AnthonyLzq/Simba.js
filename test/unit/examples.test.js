const { readdirSync, readFileSync } = require('node:fs')
const { join } = require('node:path')

const { buildTree, EXAMPLES, OUTPUT } = require('../../scripts/listExamples')

describe('project structure examples', () => {
  it.each(readdirSync(EXAMPLES))('%s is up to date', example => {
    const content = readFileSync(join(OUTPUT, `${example}.txt`), 'utf8')

    expect(content.trim().split('\n')).toEqual(
      buildTree(join(EXAMPLES, example))
    )
  })
})
