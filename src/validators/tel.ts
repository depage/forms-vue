import { Validator } from './base'

/**
 * Telephone number validator.
 *
 * Port of `Depage\HtmlForm\Validators\Tel`. Accepts international prefixes,
 * spaces, dashes and parentheses.
 */
export class Tel extends Validator {
  validate(value: unknown): boolean {
    if (typeof value !== 'string') return false
    if (value === '') return true // empty handled by isEmpty()
    return /^[+()\-\s.0-9]{3,}$/.test(value)
  }
}