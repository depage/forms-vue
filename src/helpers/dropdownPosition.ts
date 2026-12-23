/**
 * Placement of the combobox dropdown.
 *
 * The list teleports to the body and positions itself fixed next to
 * the control, so no scrollable frame between the control and the
 * viewport can clip it (the doc properties pane, a dialog body). The
 * placement is pure math over the control's rect and the viewport —
 * testable without a layout engine.
 *
 * The above placement anchors the list's bottom edge, so it does not
 * need to know its own height; the height cap follows the space the
 * placement has.
 */

export interface DropdownRect {
  top: number
  bottom: number
  left: number
  width: number
}

export interface DropdownStyle {
  position: 'fixed'
  left: string
  width: string
  /** set for the below placement */
  top?: string
  /** set for the above placement — the list grows up from this edge */
  bottom?: string
  maxHeight: string
  /** which side of the control the list opens on */
  placement: 'below' | 'above'
}

/** the gap between the control and the list */
const GAP = -1
/** the list never grows taller than this (the stylesheet's cap) */
const MAX_HEIGHT = 200
/** below this many pixels of room the list is not usable — flip up */
const MIN_LIST_HEIGHT = 96

/**
 * Places the dropdown: below the control while there is room for a
 * usable list, above it when there is not and more room is above; the
 * width follows the control, clamped into the viewport.
 */
export function placeDropdown(
  control: DropdownRect,
  viewport: { width: number; height: number },
): DropdownStyle {
  const spaceBelow = viewport.height - control.bottom
  const spaceAbove = control.top
  const below = spaceBelow >= MIN_LIST_HEIGHT || spaceAbove <= spaceBelow

  const width = Math.min(control.width, viewport.width)
  let left = control.left
  if (left + width > viewport.width) {
    left = Math.max(0, viewport.width - width)
  }
  if (left < 0) {
    left = 0
  }

  const maxHeight = Math.max(0, Math.min(MAX_HEIGHT, (below ? spaceBelow : spaceAbove) - GAP))

  const style: DropdownStyle = {
    position: 'fixed',
    left: left + 'px',
    width: width + 'px',
    maxHeight: maxHeight + 'px',
    placement: below ? 'below' : 'above',
  }

  if (below) {
    style.top = control.bottom + GAP + 'px'
  } else {
    style.bottom = viewport.height - control.top + GAP + 'px'
  }

  return style
}
