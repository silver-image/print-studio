import test from 'node:test'
import assert from 'node:assert/strict'
import {printSize, businessCard, rollUp} from './print-sizes.mjs'

test('85 × 55 mm business card', () => {
  assert.deepEqual(businessCard(), {fileMm:[91,61], minimumPixels:[1075,721]})
})
for (const [width, px] of [[800,4784],[850,5079],[1000,5965],[1200,7146],[1500,8918]]) {
  test('roll-up ' + width + ' mm includes the cassette once', () => {
    assert.deepEqual(rollUp(width), {fileMm:[width+10,2040], minimumPixels:[px,12048]})
  })
}
const inch = {width:25.4, height:50.8, ppi:300, bleed:0}
test('exact inches have no rounding drift', () => assert.deepEqual(printSize(inch).minimumPixels,[300,600]))
test('invalid inputs do not return misleading values', () => {
  for (const bad of [{width:0},{height:Infinity},{bleed:-1},{width:0.001},{bottom:NaN},{ppi:1.5},{ppi:0}]) {
    assert.throws(() => printSize({...inch,...bad}), RangeError)
  }
  assert.throws(() => rollUp(890), RangeError)
})
