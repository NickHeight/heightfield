// Heightfield by Nick Height
// Generate a self-contained SVG. Calling landscape() selects the original view.
function landscape(seed) {
  if (arguments.length === 0) seed = 1
  if (typeof seed !== 'number') {
    throw new TypeError('The seed must be a number.')
  }
  if (!Number.isInteger(seed) || seed < 1 || seed > 2147483647) {
    throw new RangeError('The seed must be an integer from 1 to 2147483647.')
  }

  // A local 32-bit linear congruential generator makes each scene replayable.
  // imul keeps the low 32 bits. The unsigned shift maps them back to [0, 2^32).
  let state = (Math.imul(seed, 0x45d9f3b) ^ 5867) >>> 0
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }

  const between = (lo, hi) => lo + (hi - lo) * random()
  const round = Math.round
  const width = 1440
  const paper = '#f6f5ec'
  const suns = ['#ef603a', '#dd8451', '#de5140', '#e99433']
  const sunX = seed === 1 ? 1080 : round(between(948, 1190))
  const sunY = seed === 1 ? 266 : round(between(225, 305))
  const sun = suns[(seed - 1) % suns.length]

  let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 760" preserveAspectRatio="none">'
  svg += `<title>Heightfield ${seed} by Nick Height</title>`
  svg += `<path fill="${paper}" d="M0 0h1440v760H0z"/>`
  svg += `<circle cx="${sunX}" cy="${sunY}" r="131" fill="${sun}"/>`

  // Narrow slivers of the paper color break up the sun.
  for (let i = 0; i < 24; i++) {
    const x = round(between(790, 1460))
    const y = round(between(210, 351))
    const w = round(between(22, 235))
    const rise = round(between(1, 4))
    svg += `<path opacity=".62" fill="${paper}" d="M${x} ${y}l${w} -1 -${round(w * 0.4)} ${rise}Z"/>`
  }

  function ridge(points, jitter) {
    // Seed 1 keeps the hand-drawn peaks. Others vary their elevations.
    const nodes = points.map(([x, y]) => [x, y + (seed === 1 ? 0 : between(-jitter, jitter))])

    // Each band interpolates random samples a fixed distance apart. Longer
    // periods get more amplitude, so small crags sit on broad shoulders.
    const noise = [82, 33, 13, 6, 3].map(period => ({
      period,
      amplitude: Math.pow(period, 0.63),
      values: Array.from({ length: Math.ceil(width / period) + 2 }, () => between(-1, 1)),
    }))

    const heights = []
    let index = 0
    for (let x = 0; x <= width; x++) {
      if (x > nodes[index + 1][0]) index++
      const [x0, y0] = nodes[index]
      const [x1, y1] = nodes[index + 1]
      let y = y0 + (x - x0) * (y1 - y0) / (x1 - x0)
      for (const { period, amplitude, values } of noise) {
        const position = x / period
        const i = Math.floor(position)
        const sample = values[i] + (position - i) * (values[i + 1] - values[i])
        y += sample * amplitude * jitter / 46
      }
      heights.push(round(y + between(-1, 1)))
    }
    return heights
  }

  function facets(heights) {
    let marks = ''
    for (let x = 2; x < width; x += 2) {
      const y = heights[x]
      const direction = x > sunX ? -1 : 1
      // Measure slope toward the sun over a 26-pixel span. SVG's y axis
      // points down, so a positive slope puts this face in the light.
      const right = heights[Math.min(width, x + 13)]
      const left = heights[Math.max(0, x - 13)]
      const slope = (right - left) / 26 * direction
      if (slope < -0.14 && random() < 0.94) continue

      const length = round(Math.min(180, Math.max(2, (slope + 0.19) * between(40, 160))))
      const lean = 0.48 + 0.21 * Math.cos(x * 0.035) + between(-0.1, 0.1)
      const dx = round(length * lean) * -direction
      const w = round(between(1, 7))
      const dy = -length + round(between(1, 9))
      marks += `M${x} ${y + 1}l${dx} ${length} ${w - dx} ${dy}Z`

      // Fork the longer marks near the bottom.
      if (length > 48) {
        const fork = round(dx * 0.4)
        marks += `M${x + dx} ${y + length}l${fork} 18 ${4 - fork} -26Z`
      }
    }
    return marks
  }

  function trees(heights, size) {
    let silhouettes = ''
    let x = 0
    while (x <= width) {
      const height = round(size * between(0.15, 1.15) * (1 + 0.3 * Math.sin(0.025 * x)))
      const halfWidth = Math.max(1, round(height * 0.17))
      silhouettes += `M${x} ${heights[x] - height}l-${halfWidth} ${height + 7}h${halfWidth * 2}Z`
      x += round(between(size * 0.06, size * 0.25)) + 1
    }
    return silhouettes
  }

  function range(points, dark, light, jitter, forest = 0) {
    const heights = ridge(points, jitter)
    let path = `M0 ${heights[0]}`
    for (let x = 2; x <= width; x += 2) path += ` ${x} ${heights[x]}`
    svg += `<path fill="${dark}" d="${path}V760H0Z"/>`
    if (light) svg += `<path fill="${light}" d="${facets(heights)}"/>`
    if (forest) svg += `<path fill="${dark}" d="${trees(heights, forest)}"/>`
  }

  // Paint from far to near. Each range hides the foot of the previous one.
  range([
    [0, 470], [210, 537], [560, 496], [794, 337], [835, 363],
    [931, 300], [1000, 337], [1200, 230], [1280, 259], [1440, 176],
  ], '#d2d6c6', '#e5e6d9', 42)
  range([
    [0, 500], [370, 572], [680, 460], [779, 422], [905, 294], [949, 327],
    [990, 300], [1065, 380], [1230, 304], [1330, 232], [1440, 335],
  ], '#a8bdaf', '#e1e4d7', 49)
  range([
    [0, 517], [216, 535], [386, 595], [580, 540], [810, 390], [889, 414],
    [996, 321], [1037, 340], [1134, 221], [1176, 243], [1211, 306], [1294, 346], [1440, 309],
  ], '#70958b', '#d4ddd0', 58)
  range([
    [0, 521], [245, 579], [405, 636], [691, 541], [773, 494], [868, 465],
    [937, 402], [974, 417], [1054, 370], [1128, 418], [1300, 496], [1440, 358],
  ], '#4b796f', '#91afa0', 38, 5)
  range([
    [0, 511], [183, 561], [391, 621], [607, 578], [713, 610],
    [950, 523], [1085, 482], [1282, 360], [1440, 328],
  ], '#305f57', '#5b8779', 32, 12)
  range([
    [0, 484], [151, 531], [240, 581], [342, 604], [603, 658], [720, 636],
    [785, 611], [922, 590], [1139, 530], [1220, 556], [1440, 478],
  ], '#1e4b44', null, 26, 18)
  range([
    [0, 564], [174, 595], [449, 686], [625, 698], [786, 678],
    [927, 627], [1075, 613], [1252, 536], [1440, 470],
  ], '#123b35', null, 23, 30)
  range([
    [0, 576], [223, 644], [418, 695], [674, 711],
    [877, 692], [1107, 644], [1301, 615], [1440, 567],
  ], '#0b2e2a', null, 17, 55)

  const flock = [[801, 245, 1], [855, 214, 0.85], [834, 232, 0.53], [885, 211, 0.43], [779, 273, 0.45]]
  for (const [x, y, scale] of flock) {
    svg += `<path transform="translate(${x} ${y}) scale(${scale})" fill="#173b36" `
    svg += 'd="M-16 -4Q-7 -5 0 0Q4 -8 16 -10Q5 -5 1 4Q-7 -2 -16 -4"/>'
  }
  return svg + '</svg>'
}

if (typeof module === 'object' && module) module.exports = landscape
