const writeFile = require('../utils/writeFile')
const { renderTemplate } = require('../utils/renderTemplate')
const { PNPM_BUILDS } = require('../utils/dependencies')

/**
 * pnpm reads its build approvals from pnpm-workspace.yaml, other package
 * managers do not need the file.
 *
 * @param {Object} args
 * @param {String} args.projectName
 * @param {String} args.managerName
 * @returns {Promise<void>}
 */
module.exports = async ({ projectName, managerName }) => {
  if (managerName !== 'pnpm') return

  await writeFile(
    `${projectName}/pnpm-workspace.yaml`,
    renderTemplate('config/pnpm-workspace.yaml.ejs', { builds: PNPM_BUILDS })
  )
}
