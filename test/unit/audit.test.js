const { mergeReports, parseReport, review } = require('../../scripts/audit')

const advisory = (id, severity, extra = {}) => ({
  github_advisory_id: id,
  module_name: `package-${id}`,
  severity,
  title: `Title of ${id}`,
  patched_versions: '>=2.0.0',
  findings: [{ version: '1.0.0', paths: [`.>package-${id}`] }],
  ...extra
})

describe('parseReport', () => {
  it('returns the advisories', () => {
    const output = JSON.stringify({ advisories: { 1: advisory('A', 'low') } })

    expect(parseReport(output)).toEqual([advisory('A', 'low')])
  })

  it.each(['', 'not json', '{"error":{"code":"ERR_PNPM_AUDIT"}}'])(
    'fails when the audit did not run: %j',
    output => {
      expect(() => parseReport(output)).toThrow('pnpm audit failed')
    }
  )
})

describe('mergeReports', () => {
  it('lists each advisory once, with all the examples that have it', () => {
    const shared = advisory('A', 'high')
    const merged = mergeReports([
      { example: 'express', all: [shared], production: [] },
      {
        example: 'hono',
        all: [shared, advisory('B', 'critical')],
        production: [shared]
      }
    ])

    expect(merged).toEqual([
      expect.objectContaining({
        id: 'B',
        production: false,
        examples: ['hono']
      }),
      expect.objectContaining({
        id: 'A',
        package: 'package-A',
        installed: ['1.0.0'],
        patched: '>=2.0.0',
        production: true,
        examples: ['express', 'hono']
      })
    ])
  })

  it('takes tsx as a production dependency, the projects start with it', () => {
    const fromPath = (id, path) =>
      advisory(id, 'high', { findings: [{ version: '1.0.0', paths: [path] }] })
    const all = [
      fromPath('A', '.>tsx>esbuild'),
      fromPath('B', '.>vite>esbuild'),
      fromPath('C', '.>tsx-other')
    ]
    const merged = mergeReports([{ example: 'hono', all, production: [] }])

    expect(
      merged.filter(({ production }) => production).map(({ id }) => id)
    ).toEqual(['A'])
  })

  it('does not merge advisories without an id', () => {
    const all = [
      advisory(undefined, 'low', { url: 'https://example.com/1' }),
      advisory(undefined, 'critical', { url: 'https://example.com/2' })
    ]
    const merged = mergeReports([{ example: 'hono', all, production: all }])

    expect(review(merged, {}).blocking).toHaveLength(1)
  })
})

describe('review', () => {
  const found = (id, severity, production) => ({ id, severity, production })

  it.each(['high', 'critical', 'unknown'])(
    'blocks %s advisories of production dependencies',
    severity => {
      const advisories = [found('A', severity, true)]

      expect(review(advisories, {}).blocking).toEqual(advisories)
    }
  )

  it('does not block development or lower severity advisories', () => {
    const advisories = [
      found('A', 'critical', false),
      found('B', 'moderate', true)
    ]

    expect(review(advisories, {}).blocking).toEqual([])
  })

  it('does not block accepted advisories', () => {
    const advisories = [found('A', 'high', true), found('B', 'high', true)]
    const { blocking } = review(advisories, { A: 'No fix available' })

    expect(blocking).toEqual([advisories[1]])
  })

  it('reports the accepted advisories that are already solved', () => {
    const { solved } = review([found('A', 'high', true)], {
      A: 'No fix available',
      C: 'No fix available'
    })

    expect(solved).toEqual(['C'])
  })
})
