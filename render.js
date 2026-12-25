const { writeFileSync } = require('node:fs')
const { extname } = require('node:path')
const landscape = require('./terrain.js')

const usage = [
  'Usage: node render.js SEED OUTPUT.svg',
  'Example: node render.js 17 range.svg',
  'Use a decimal integer from 1 to 2147483647, without leading zeros.',
  'The output directory must exist. Existing files are never replaced.',
].join('\n')

function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage)
    return
  }

  const [seed, output] = args
  if (args.length !== 2 || !/^[1-9][0-9]{0,9}$/.test(seed) || extname(output).toLowerCase() !== '.svg') {
    throw new Error(usage)
  }

  // Let the filesystem check and create the file in one exclusive operation.
  writeFileSync(output, landscape(Number(seed)), { flag: 'wx', encoding: 'utf8' })
  console.log('Created ' + output)
}

try {
  main(process.argv.slice(2))
} catch (error) {
  console.error(error.code === 'EEXIST' ? 'Output already exists. Choose another path.' : error.message)
  process.exitCode = 1
}
