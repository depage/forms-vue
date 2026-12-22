import { describe, it, expect } from 'vitest'
import { placeDropdown } from './dropdownPosition'

const viewport = { width: 1000, height: 800 }

describe('placeDropdown', () => {
  it('places the list below the control when there is room', () => {
    const style = placeDropdown({ top: 100, bottom: 130, left: 50, width: 300 }, viewport)

    expect(style.position).toBe('fixed')
    expect(style.top).toBe('132px')
    expect(style.bottom).toBeUndefined()
    expect(style.left).toBe('50px')
    expect(style.width).toBe('300px')
    // min(200, the 670px of room below minus the gap)
    expect(style.maxHeight).toBe('200px')
  })

  it('flips above the control when below is too small and above is roomier', () => {
    const style = placeDropdown({ top: 700, bottom: 730, left: 50, width: 300 }, viewport)

    // below: 800 - 730 = 70 < the 96px minimum; above: 700 > 70
    expect(style.bottom).toBe('102px') // 800 - 700 + 2 — the bottom edge above the control
    expect(style.top).toBeUndefined()
    expect(style.maxHeight).toBe('200px') // min(200, 700 - 2)
  })

  it('stays below when there is little room on both sides', () => {
    // the control straddles the middle: 10px above, 20px below
    const style = placeDropdown({ top: 10, bottom: 780, left: 50, width: 300 }, viewport)

    expect(style.top).toBe('782px')
    expect(style.maxHeight).toBe('18px') // min(200, 20 - 2)
  })

  it('caps the height with the space below', () => {
    const style = placeDropdown({ top: 650, bottom: 680, left: 50, width: 300 }, viewport)

    // below: 800 - 680 = 120 >= 96 — below, capped at 120 - 2
    expect(style.top).toBe('682px')
    expect(style.maxHeight).toBe('118px')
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
