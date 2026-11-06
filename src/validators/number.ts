import { Validator, type ValidationParameters } from './base'

/**
 * Number validator — numeric value within an optional [min, max] range.
 *
 * Port of `Depage\HtmlForm\Validators\Number`.
 */
export class NumberValidator extends Validator {
  validate(value: unknown, parameters: ValidationParameters = {}): boolean {
    const min = (parameters['min'] as number | null | undefined) ?? null
    const max = (parameters['max'] as number | null | undefined) ?? null

    if (typeof value !== 'number' || Number.isNaN(value)) {
      return false
    }
    return (value >= min! || min === null) && (value <= max! || max === null)
  }
}