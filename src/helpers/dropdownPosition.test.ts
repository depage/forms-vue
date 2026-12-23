import { describe, it, expect } from 'vitest'
import { placeDropdown } from './dropdownPosition'

const viewport = { width: 1000, height: 800 }

// GAP is -1: the list overlaps the control by a pixel so its border
// lands on the control's border (a connected, gap-less look) — the
// placement below is control.bottom - 1, and the height cap gains that
// pixel (space - GAP = space + 1).
describe('placeDropdown', () => {
  it('places the list below the control when there is room', () => {
    const style = placeDropdown({ top: 100, bottom: 130, left: 50, width: 300 }, viewport)

    expect(style.position).toBe('fixed')
    expect(style.placement).toBe('below')
    expect(style.top).toBe('129px') // 130 - 1 — the list's border meets the control's
    expect(style.bottom).toBeUndefined()
    expect(style.left).toBe('50px')
    expect(style.width).toBe('300px')
    // min(200, the 670px of room below plus the 1px overlap)
    expect(style.maxHeight).toBe('200px')
  })

  it('flips above the control when below is too small and above is roomier', () => {
    const style = placeDropdown({ top: 700, bottom: 730, left: 50, width: 300 }, viewport)

    // below: 800 - 730 = 70 < the 96px minimum; above: 700 > 70
    expect(style.placement).toBe('above')
    expect(style.bottom).toBe('99px') // 800 - 700 - 1 — the bottom edge below the control's top
    expect(style.top).toBeUndefined()
    expect(style.maxHeight).toBe('200px') // min(200, 700 + 1)
  })

  it('stays below when there is little room on both sides', () => {
    // the control straddles the middle: 10px above, 20px below
    const style = placeDropdown({ top: 10, bottom: 780, left: 50, width: 300 }, viewport)

    expect(style.top).toBe('779px') // 780 - 1
    expect(style.maxHeight).toBe('21px') // min(200, 20 + 1)
  })

  it('caps the height with the space below', () => {
    const style = placeDropdown({ top: 650, bottom: 680, left: 50, width: 300 }, viewport)

    // below: 800 - 680 = 120 >= 96 — below, capped at 120 + 1
    expect(style.top).toBe('679px') // 680 - 1
    expect(style.maxHeight).toBe('121px')
  })

  it('clamps the width and the left edge into the viewport', () => {
    const style = placeDropdown({ top: 100, bottom: 130, left: 900, width: 300 }, viewport)

    // 900 + 300 > 1000 — the right edge pulled back to the viewport
    expect(style.left).toBe('700px')
    expect(style.width).toBe('300px')

    const wide = placeDropdown({ top: 100, bottom: 130, left: 100, width: 1500 }, viewport)

    expect(wide.width).toBe('1000px')
    // 100 + 1000 > 1000 — the left clamps to 0
    expect(wide.left).toBe('0px')
  })
})
