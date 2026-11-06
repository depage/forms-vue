/**
 * HTML escaping helpers matching the PHP `htmlEscape()` / `HtmlDOM` behavior.
 */

export function htmlEscape(value: unknown): string {
  if (value == null) return ''
  const s = String(value)
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export function htmlAttrEscape(value: unknown): string {
  return htmlEscape(value)
}

/**
 * Strip control characters and (optionally) normalize unicode, mirroring the
 * PHP `Text::typeCastValue()`.
 */
export function normalizeString(value: string, normalize = true): string {
  let s = value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u200B-\u200D\uFEFF]/g, '')
  if (normalize && typeof s.normalize === 'function') {
    try {
      s = s.normalize('NFC')
    } catch {
      // ignore normalization errors
    }
  }
  return s
}

/**
 * Parse a localized numeric string to a number using the same rules as the PHP
 * `Number::typeCastValue()`. Returns null when not parseable.
 */
export function parseNumber(value: string): number | null {
  let pString = value.replace(/ /g, '')

  // assume if we have more than one mark it's a thousand mark -> remove them
  const commaCount = (pString.match(/,/g) || []).length
  const pointCount = (pString.match(/\./g) || []).length
  if (commaCount > 1) pString = pString.replace(/,/g, '')
  if (pointCount > 1) pString = pString.replace(/\./g, '')

  const commaSet = pString.lastIndexOf(',')
  const pointSet = pString.lastIndexOf('.')
  if (commaSet > pointSet) {
    pString = pString.replace(/\./g, '')
  } else if (commaSet < pointSet) {
    pString = pString.replace(/,/g, '')
  }
  pString = pString.replace(/,/g, '.')

  if (pString !== '' && /^[-+]?\d*\.?\d*$/.test(pString)) {
    return parseFloat(pString)
  }
  return null
}

/**
 * Format a number to a normalized string (avoiding localization issues),
 * mirroring `Number::getStringValue()`.
 */
export function formatNumber(value: number | null | undefined, step?: number | null): string {
  if (value == null) return ''
  let decimals = 0
  if (step != null) {
    const s = String(step)
    const pos = s.indexOf('.')
    if (pos >= 0) decimals = s.length - pos - 1
  }
  return value.toFixed(decimals)
}