const test = require('node:test')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { spawnSync } = require('node:child_process')
const { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const vm = require('node:vm')
const landscape = require('./terrain.js')

test('the original artwork is byte-for-byte reproducible', () => {
  // Fingerprints of the original SVG strings, including the hand-placed first scene.
  const snapshots = [
    [1, '54853108a8756bb9dc9b98fb31a57760bbfe750d793f1245b25dcabda934bdb4'],
    [2, '79fbd1bb007b3236ea8eb0fb73d67e0eb7fa965f82b046463f9a01b0111f8ff4'],
    [17, '50d230d1a6b6cefb3e0d4a70c37dd4b3561e1df0908dd4b67fe2bafb4ad62af8'],
    [2147483647, '54fbe94a2548bdef7e76f58cd744bd58e7aa0ec5f5f5017e433120948841a2cf'],
  ]
  for (const [seed, expected] of snapshots) {
    const actual = createHash('sha256').update(landscape(seed)).digest('hex')
    assert.equal(actual, expected, 'seed ' + seed)
  }
})

test('the default scene is seed 1 and each call has independent state', () => {
  const scene = landscape(17)
  assert.notEqual(scene, landscape(18))
  assert.equal(landscape(), landscape(1))
  assert.equal(scene, landscape(17))
})

test('each document is a static, self-contained SVG', () => {
  for (const seed of [1, 2, 3, 17, 100, 2147483647]) {
    const svg = landscape(seed)
    assert.match(svg, /^<svg .*viewBox="0 0 1440 760"/)
    assert.ok(svg.endsWith('</svg>'))
    assert.doesNotMatch(svg, /NaN|Infinity|undefined|<script|href=|<foreignObject|url\(/i)
    assert.ok(svg.includes('<title>Heightfield ' + seed + ' by Nick Height</title>'))
  }
})

test('a classic browser script exposes the same landscape function without a loader', () => {
  const context = {}
  vm.runInNewContext(readFileSync(join(__dirname, 'terrain.js'), 'utf8'), context)
  assert.equal(typeof context.landscape, 'function')
  assert.equal(context.landscape(17), landscape(17))
  assert.throws(() => context.landscape('17'), /seed/i)
})

test('no input coercion, including objects with custom conversion hooks', () => {
  const trap = { [Symbol.toPrimitive]() { assert.fail('seed must never be coerced') } }
  for (const seed of [
    undefined, null, true, false, 1n, [1], new Number(1), trap, Symbol('1'),
    '1', '1.0', '1e1', '0x11', '17</title><script>alert(1)</script>',
  ]) {
    assert.throws(() => landscape(seed), TypeError)
  }
})

test('only whole numbers in the inclusive seed range are accepted', () => {
  for (const seed of [-1, -0, 0, 0.5, 1.1, NaN, Infinity, -Infinity, 2147483648, 2 ** 32 + 1]) {
    assert.throws(() => landscape(seed), RangeError)
  }
})

// Isolate every CLI run from the checkout and clean up even when a check fails.
function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), 'heightfield-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  function run(...args) {
    const result = spawnSync(process.execPath, [join(__dirname, 'render.js'), ...args], {
      cwd: dir, encoding: 'utf8', timeout: 10000, windowsHide: true,
    })
    assert.ifError(result.error)
    return result
  }
  return { dir, run }
}

test('CLI help succeeds without creating a file', t => {
  const { dir, run } = workspace(t)
  const result = run('--help')
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /node render\.js 17 range\.svg/)
  assert.deepEqual(readdirSync(dir), [])
})

test('CLI supports spaces, Unicode, and exactly the same output as the API', t => {
  const { dir, run } = workspace(t)
  const name = 'Alpes été.svg'
  const result = run('17', name)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(readFileSync(join(dir, name), 'utf8'), landscape(17))
})

test('CLI refuses to replace an existing file', t => {
  const { dir, run } = workspace(t)
  const file = join(dir, 'range.svg')
  writeFileSync(file, 'keep me')
  const result = run('1', file)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /already exists/i)
  assert.equal(readFileSync(file, 'utf8'), 'keep me')
})

test('CLI rejects ambiguous seeds, malformed arguments, and non-SVG output', t => {
  const { dir, run } = workspace(t)
  for (const args of [
    [], ['17'], ['17', 'range.svg', 'extra'], ['17', 'range.txt'],
    ...['0', '-1', '2147483648', '1.2', '0x11', '17evil', ' 17', '017', '1e1', '1\n', '<svg>']
      .map(seed => [seed, 'range.svg']),
  ]) {
    const result = run(...args)
    assert.equal(result.status, 1, JSON.stringify(args))
    assert.ok(result.stderr.length > 0)
  }
  assert.deepEqual(readdirSync(dir), [])
})
