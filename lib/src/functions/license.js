const https = require('node:https')
const writeFile = require('../utils/writeFile')

const htmlUnescape = str =>
  str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#x60;/g, '`')

/**
 * @param {LicenseConfig} config
 * @returns {Promise<String>}
 */
const getLicense = ({ author, license, year, projectDescription }) => {
  return new Promise((resolve, reject) => {
    const request = https.get(
      `https://choosealicense.com/licenses/${license}/`,
      res => {
        let result = ''
        res.setEncoding('utf8')
        res.on('data', chunk => {
          result += chunk
        })
        res.on('end', () => {
          const tag = result.indexOf('id="license-text"')

          if (res.statusCode !== 200 || tag === -1)
            return reject(new Error(`The license ${license} was not found`))

          const begin = result.indexOf('>', tag) + 1
          const end = result.indexOf('</pre>', begin)
          result = htmlUnescape(result.slice(begin, end))

          switch (license) {
            case 'mit':
              result = result
                .replace('[year]', year)
                .replace('[fullname]', author)
              break
            case 'apache-2.0':
              result = result
                .replace('[yyyy]', year)
                .replace('[name of copyright owner]', author)
              break
            case 'gpl-3.0':
            case 'agpl-3.0':
              result = result
                .replace('<year>', year)
                .replace('<name of author>', author)
                .replace(
                  "<one line to give the program's name and a brief idea of what it does.>",
                  projectDescription
                )
              break
          }

          resolve(result)
        })
        res.on('error', reject)
      }
    )

    request.on('error', reject)
  })
}

/**
 * @param {LicenseConfig} config
 * @returns {Promise<Void>}
 */
module.exports = async ({
  author,
  license,
  year,
  projectDescription,
  projectName
}) => {
  const data = {
    content: '',
    file: 'LICENSE'
  }

  data.content = await getLicense({
    author,
    license,
    year,
    projectDescription
  })
  await writeFile(`${projectName}/${data.file}`, data.content)
}

/**
 * @typedef {Object} LicenseConfig
 * @property {String} author of the project
 * @property {'mit'|'apache-2.0'|'gpl-3.0'|'agpl-3.0'} license type
 * @property {Number} year of the license
 * @property {String} projectDescription
 * @property {String} projectName
 */
