const writeFile = require('../utils/writeFile')
const { renderTemplate } = require('../utils/renderTemplate')

/**
 * Serialize a dependency map with the indentation of the template.
 * @param {Object<string,string>} dependencies
 * @returns {String}
 */
const toJson = dependencies =>
  JSON.stringify(dependencies, null, 2).replaceAll('\n', '\n  ')

/**
 * @param {PackageConfig} packageConfig
 * @returns {Promise<void>}
 */
module.exports = async ({
  author,
  projectName,
  projectDescription,
  projectVersion,
  license,
  mainFile,
  dependencies,
  devDependencies
}) => {
  const sanitizedName = projectName
    .toLowerCase()
    .replaceAll(' ', '-')
    .replaceAll('/', '-')

  const content = renderTemplate('config/package.json.ejs', {
    sanitizedName,
    projectVersion,
    mainFile,
    projectDescription,
    author,
    license,
    dependencies: toJson(dependencies),
    devDependencies: toJson(devDependencies)
  })

  await writeFile(`${projectName}/package.json`, content)
}

/**
 * @typedef {Object} PackageConfig params to create the package.json file
 * @property {String} author
 * @property {String} projectName
 * @property {String} projectDescription
 * @property {String} projectVersion
 * @property {'unlicensed'|'mit'|'apache-2.0'|'mpl-2.0'|'lgpl-3.0'|'gpl-3.0'|'agpl-3.0'} license
 * @property {String} mainFile
 * @property {Object<string,string>} dependencies
 * @property {Object<string,string>} devDependencies
 */
