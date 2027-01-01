/**
 * Versions installed in the generated projects.
 *
 * Every package needs an explicit range. Installing the latest release instead
 * breaks the generated code as soon as any of them publishes a new major.
 */
const COMMON = {
  dependencies: {
    debug: '^4.4.3',
    dotenv: '^18.0.10',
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
    nodemon: '^3.1.15',
    tsx: '^4.23.18',
    typescript: '^7.1.2',
    // Peer dependency of vitest, yarn does not install it on its own
    vite: '^8.4.6',
    vitest: '^5.1.2'
  }
}

// type-graphql only supports graphql 16, which also holds back @apollo/server,
// @as-integrations/express5 and graphql-scalars.
const GRAPHQL = {
  dependencies: {
    '@apollo/server': '^5.5.5',
    'class-validator': '^0.15.1',
    graphql: '^16.16.0',
    'graphql-scalars': '^1.26.0',
    'reflect-metadata': '^0.2.2',
    'type-graphql': '2.0.0-rc.3'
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
      'fastify-type-provider-zod': '^7.0.0'
    },
    devDependencies: {},
    graphql: { '@as-integrations/fastify': '^3.1.0' }
  },
  hono: {
    dependencies: {
      '@hono/node-server': '^2.2.0',
      '@hono/swagger-ui': '^0.6.6',
      '@hono/zod-openapi': '^1.8.0',
      hono: '^5.0.5'
    },
    devDependencies: {},
    graphql: {}
  }
}

const PRISMA = '^7.10.1'
// Last major with MongoDB support, Prisma 7 does not have a connector for it
const PRISMA_MONGO = '^6.19.3'

const DATABASE_DRIVERS = {
  mongo: { '@prisma/client': PRISMA_MONGO, mongodb: '^7.10.1' },
  postgres: { '@prisma/client': PRISMA, '@prisma/adapter-pg': PRISMA },
  mysql: { '@prisma/client': PRISMA, '@prisma/adapter-mariadb': PRISMA },
  mariadb: { '@prisma/client': PRISMA, '@prisma/adapter-mariadb': PRISMA },
  sqlite: {
    '@prisma/client': PRISMA,
    '@prisma/adapter-better-sqlite3': PRISMA
  },
  sqlServer: { '@prisma/client': PRISMA, '@prisma/adapter-mssql': PRISMA }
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
  'better-sqlite3': true,
  esbuild: true,
  prisma: true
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
      prisma: driver['@prisma/client']
    })
  }
}

module.exports = { buildDependencies, PNPM_BUILDS }

/**
 * @typedef {Object} ProjectDependencies
 * @property {Object<string,string>} dependencies
 * @property {Object<string,string>} devDependencies
 */
