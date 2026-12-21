/** Work in hundredths of a millimetre. One inch contains 2540 such units. */
function units(value, field, min) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > 100000) {
    throw new RangeError(field + ' must be a number from ' + min + ' to 100000 mm')
  }
  const scaled = Math.round(value * 100)
  if (scaled / 100 !== value) throw new RangeError(field + ' supports up to two decimal places')
  return scaled
}

export function printSize({width, height, bleed, bottom = 0, ppi}) {
  if (!Number.isInteger(ppi) || ppi < 1 || ppi > 2400) throw new RangeError('Choose an integer from 1 to 2400 PPI')
  const b = units(bleed, 'bleed', 0)
  const w = units(width, 'width', 0.01) + 2 * b
  const h = units(height, 'height', 0.01) + 2 * b + units(bottom, 'bottom', 0)
  const pixels = u => Math.ceil((u * ppi) / 2540)
  return {fileMm: [w / 100, h / 100], minimumPixels: [pixels(w), pixels(h)]}
}

export const businessCard = () => printSize({width:85, height:55, bleed:3, ppi:300})
export function rollUp(width = 850) {
  if (![800,850,1000,1200,1500].includes(width)) throw new RangeError('Choose a Silver Image roll-up width in mm')
  return printSize({width, height:2000, bleed:5, bottom:30, ppi:150})
}
