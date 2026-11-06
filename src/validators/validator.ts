import { Validator } from './base'
import { RegEx } from './regex'
import { Email } from './email'
import { NumberValidator } from './number'
import { Range } from './range'
import { Url } from './url'
import { Tel } from './tel'
import { Closure } from './closure'

export type { Validator }

/**
 * Static validator factory. Picks the validator type depending on `spec`:
 *
 * - `/regex/`  -> RegEx validator (delimiter-aware)
 * - RegExp     -> RegEx validator
 * - function   -> Closure validator
 * - string     -> named validator (email, number, range, url, tel)
 * - otherwise  -> a basic (pass-through) validator
 */
export function validatorFactory(
  spec: string | RegExp | ((value: unknown, parameters?: Record<string, unknown>) => boolean) | undefined,
): Validator {
  if (spec == null) {
    return new Validator()
  }

  // closure
  if (typeof spec === 'function') {
    const closure = new Closure()
    closure.setFunc(spec)
    return closure
  }

  // regular expression object
  if (spec instanceof RegExp) {
    const regex = new RegEx()
    regex.setRegEx(spec)
    return regex
  }

  // "/regex/" string
  if (
    typeof spec === 'string' &&
    spec.length >= 2 &&
    spec.startsWith('/') &&
    spec.endsWith('/')
  ) {
    const regex = new RegEx()
    regex.setRegEx(spec)
    return regex
  }

  if (typeof spec === 'string') {
    const type = spec.toLowerCase()
    switch (type) {
      case 'email':
        return new Email()
      case 'number':
        return new NumberValidator()
      case 'range':
        return new Range()
      case 'url':
        return new Url()
      case 'tel':
        return new Tel()
      default:
        return new Validator()
    }
  }

  return new Validator()
}