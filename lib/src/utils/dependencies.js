/**
 * Versions installed in the generated projects.
 *
 * Every package needs an explicit range. Installing the latest release instead
 * breaks the generated code as soon as any of them publishes a new major.
 */
const COMMON = {
  dependencies: {
    '@prisma/client': '^6.19.3',
    debug: '^4.4.3',
    'http-errors': '^2.0.1',
    zod: '^4.6.7'
  },
  devDependencies: {
    '@biomejs/biome': '^2.6.12',
    '@types/debug': '^4.1.13',
    '@types/http-errors': '^2.0.5',
    '@types/node': '^24.19.5',
    axios: '^1.23.0',
    'commit-and-tag-version': '^13.6.3',
    dotenv: '^18.0.10',
    nodemon: '^3.1.15',
    prisma: '^6.19.3',
    tsx: '^4.23.18',
    typescript: '^5.9.3',
    // Peer dependency of vitest, yarn does not install it on its own
    vite: '^8.4.6',
    'vite-tsconfig-paths': '^6.1.1',
    vitest: '^5.1.2'
  }
}

// type-graphql only supports graphql 16, which also holds back @apollo/server,
// @as-integrations/express5 and graphql-scalars.
const GRAPHQL = {
  dependencies: {
    '@apollo/server': '^5.5.5',
    'class-validator': '^0.14.4',
    graphql: '^16.16.0',
    'graphql-scalars': '^1.26.0',
    'reflect-metadata': '^0.2.2',
    'type-graphql': '2.0.0-rc.3'
  },
  devDependencies: {
    '@swc/core': '^1.16.32',
    'unplugin-swc': '^1.6.0'
  }
}

const FRAMEWORKS = {
  express: {
    dependencies: {
      '@asteasolutions/zod-to-openapi': '^9.3.0',
      cors: '^2.8.6',
      express: '^5.3.0',
      'swagger-ui-express': '^5.0.1'
    },
    devDependencies: {
      '@types/cors': '^2.8.19',
      '@types/express': '^5.0.6',
      '@types/swagger-ui-express': '^4.1.8'
    },
    graphql: { '@as-integrations/express5': '^1.1.2' }
  },
  fastify: {
    dependencies: {
      '@fastify/cors': '^11.4.3',
      '@fastify/swagger': '^9.10.0',
      '@fastify/swagger-ui': '^6.1.5',
      fastify: '^5.12.10',
      'fastify-type-provider-zod': '^6.1.0'
    },
    devDependencies: {},
    graphql: { '@as-integrations/fastify': '^3.1.0' }
  },
  hono: {
    dependencies: {
      '@hono/node-server': '^1.19.20',
      '@hono/swagger-ui': '^0.6.6',
      '@hono/zod-openapi': '^1.8.0',
      hono: '^4.13.28'
    },
    devDependencies: {},
    graphql: {}
  }
}

const DATABASE_DRIVERS = {
  mongo: { mongodb: '^7.10.1' },
  postgres: { pg: '^8.23.1', 'pg-hstore': '^2.3.4' },
  mysql: { mysql2: '^3.27.0' },
  mariadb: { mariadb: '^3.5.6' },
  sqlite: { sqlite3: '^6.0.1' },
  sqlServer: { tedious: '^20.6.0' }
}

/**
 * Dependencies with install scripts. pnpm skips them, and fails the whole
 * install, unless each one is explicitly allowed or denied.
 */
const PNPM_BUILDS = {
  '@apollo/protobufjs': false,
  '@prisma/client': true,
  '@prisma/engines': true,
  '@scarf/scarf': false,
  '@swc/core': true,
  esbuild: true,
  prisma: true,
  sqlite3: true
}

const sortKeys = object =>
  Object.fromEntries(
    Object.entries(object).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  )

/**
 * @param {Object} args
 * @param {'express'|'fastify'|'hono'} args.framework
 * @param {Boolean} args.graphql
 * @param {import('../../').Config['database']} args.database
 * @returns {ProjectDependencies}
 */
const buildDependencies = ({ framework, graphql, database }) => {
  const driver = DATABASE_DRIVERS[database]

  if (!driver) throw new Error('Database not supported')

  const selected = FRAMEWORKS[framework]

  return {
    dependencies: sortKeys({
      ...COMMON.dependencies,
      ...selected.dependencies,
      ...driver,
      ...(graphql ? { ...GRAPHQL.dependencies, ...selected.graphql } : {})
    }),
    devDependencies: sortKeys({
      ...COMMON.devDependencies,
      ...selected.devDependencies,
      ...(graphql ? GRAPHQL.devDependencies : {})
    })
  }
}

module.exports = { buildDependencies, PNPM_BUILDS }

/**
 * @typedef {Object} ProjectDependencies
 * @property {Object<string,string>} dependencies
 * @property {Object<string,string>} devDependencies
 */
