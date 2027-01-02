const versions = require('../versions/package.json')
const mongoVersions = require('../versions/mongo/package.json')

// Packages of each stack. Their versions live in the package.json files of
// lib/src/versions, where Dependabot can update them.
const COMMON = {
  dependencies: ['debug', 'http-errors', 'zod'],
  devDependencies: [
    '@biomejs/biome',
    '@types/debug',
    '@types/http-errors',
    '@types/node',
    'axios',
    'commit-and-tag-version',
    // Only for development, the server gets its variables from the environment
    'dotenv',
    'nodemon',
    'tsx',
    'typescript',
    // Peer dependency of vitest, yarn does not install it on its own
    'vite',
    'vitest'
  ]
}

const GRAPHQL = [
  '@apollo/server',
  'class-validator',
  'graphql',
  'graphql-scalars',
  'reflect-metadata',
  'type-graphql'
]

const FRAMEWORKS = {
  express: {
    dependencies: [
      '@asteasolutions/zod-to-openapi',
      'cors',
      'express',
      'swagger-ui-express'
    ],
    devDependencies: [
      '@types/cors',
      '@types/express',
      '@types/swagger-ui-express'
    ],
    graphql: ['@as-integrations/express5']
  },
  fastify: {
    dependencies: [
      '@fastify/cors',
      '@fastify/swagger',
      '@fastify/swagger-ui',
      'fastify',
      'fastify-type-provider-zod'
    ],
    devDependencies: [],
    graphql: ['@as-integrations/fastify']
  },
  hono: {
    dependencies: [
      '@hono/node-server',
      '@hono/swagger-ui',
      '@hono/zod-openapi',
      'hono'
    ],
    devDependencies: [],
    graphql: []
  }
}

const DATABASE_DRIVERS = {
  mongo: ['@prisma/client', 'mongodb'],
  postgres: ['@prisma/client', '@prisma/adapter-pg'],
  mysql: ['@prisma/client', '@prisma/adapter-mariadb'],
  mariadb: ['@prisma/client', '@prisma/adapter-mariadb'],
  sqlite: ['@prisma/client', '@prisma/adapter-better-sqlite3'],
  sqlServer: ['@prisma/client', '@prisma/adapter-mssql']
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

/**
 * @param {String[]} packages
 * @param {Object<string,string>} ranges
 * @returns {Object<string,string>}
 */
const withRanges = (packages, ranges) =>
  Object.fromEntries(
    [...packages].sort().map(name => {
      if (!ranges[name]) throw new Error(`${name} does not have a version`)

      return [name, ranges[name]]
    })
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
  const ranges = {
    ...versions.dependencies,
    ...(database === 'mongo' ? mongoVersions.dependencies : {})
  }

  // The CLI has to match the client, so it does not have its own version
  ranges.prisma = ranges['@prisma/client']

  return {
    dependencies: withRanges(
      [
        ...COMMON.dependencies,
        ...selected.dependencies,
        ...driver,
        ...(graphql ? [...GRAPHQL, ...selected.graphql] : [])
      ],
      ranges
    ),
    devDependencies: withRanges(
      [...COMMON.devDependencies, ...selected.devDependencies, 'prisma'],
      ranges
    )
  }
}

module.exports = { buildDependencies, PNPM_BUILDS }

/**
 * @typedef {Object} ProjectDependencies
 * @property {Object<string,string>} dependencies
 * @property {Object<string,string>} devDependencies
 */
