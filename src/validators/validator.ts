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
 * JSON validator spec as returned by `HtmlForm::toJson()` (the serialized
 * form document). Validators that can not be executed on the client are
 * flagged with `serverOnly: true`.
 */
export interface ValidatorSpec {
  type: string
  pattern?: string
  patternAttribute?: string
  class?: string
  serverOnly?: boolean
}

/**
 * Turns a JSON validator spec into a client-side validator.
 *
 * "serverOnly" validators (PHP closures, custom validator classes) return the
 * permissive base validator: the server remains authoritative for them.
 */
export function validatorFromSpec(spec: ValidatorSpec | null | undefined): Validator {
  if (!spec || spec.serverOnly) {
    return new Validator()
  }

  switch (spec.type) {
    case 'regex':
      return validatorFactory(spec.pattern ?? undefined)
    case 'email':
    case 'number':
    case 'range':
    case 'url':
    case 'tel':
      return validatorFactory(spec.type)
    default:
      return new Validator()
  }
}

/**
 * Static validator factory. Picks the validator type depending on `spec`:
 *
 * - `/regex/`  -> RegEx validator (delimiter-aware)
 * - RegExp     -> RegEx validator
 * - function   -> Closure validator
 * - string     -> named validator (email, number, range, url, tel)
 * - spec object -> validatorFromSpec()
 * - otherwise  -> a basic (pass-through) validator
 */
export function validatorFactory(
  spec:
    | string
    | RegExp
    | ValidatorSpec
    | ((value: unknown, parameters?: Record<string, unknown>) => boolean)
    | undefined,
): Validator {
  if (spec != null && typeof spec === 'object' && !(spec instanceof RegExp)) {
    return validatorFromSpec(spec as ValidatorSpec)
  }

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