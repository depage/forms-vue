import { Validator, type ValidationParameters } from './base'

function encodeUrlPath(path: string): string {
  if (encodeURIComponent(path).replace(/%/g, '%25').replace(/\+/g, '%2B') !== path) {
    return encodeURIComponent(path)
  }
  return path
}

/**
 * URL: normalize then validate.
 *
 * Port of `Depage\HtmlForm\Validators\Url`.
 */
export class Url extends Validator {
  validate(value: unknown, _parameters: ValidationParameters = {}): boolean {
    if (typeof value !== 'string' || value === '') {
      return false
    }
    const normalized = Url.normalizeUrl(value)
    if (normalized === '') {
      return false
    }
    try {
      const u = new URL(normalized)
      return Boolean(u.hostname) && /^https?:$/i.test(u.protocol)
    } catch {
      return false
    }
  }

  static normalizeUrl(url: string): string {
    if (!url) return ''
    const trimmed = url.trim()
    let scheme = ''
    let rest = trimmed
    const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//.exec(trimmed)
    if (schemeMatch) {
      scheme = schemeMatch[1].toLowerCase() + '://'
      rest = trimmed.slice(schemeMatch[0].length)
    }

    let authority = ''
    let path = ''
    let query = ''
    let fragment = ''
    const restMatch = /^([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/.exec(rest)
    if (restMatch) {
      authority = restMatch[1] ?? ''
      path = restMatch[2] ?? ''
      query = restMatch[3] ?? ''
      fragment = restMatch[4] ?? ''
    }

    const encodedPath = path
      .split('/')
      .map((seg) => encodeUrlPath(seg))
      .join('/')

    let result = scheme + authority + encodedPath + query + fragment
    if (!scheme && result === '') return ''
    return result
  }
}