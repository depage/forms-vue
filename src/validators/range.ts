import { NumberValidator } from './number'
import type { ValidationParameters } from './base'

/**
 * Range validator — numeric value within [min, max] and stepping by `step`.
 *
 * Port of `Depage\HtmlForm\Validators\Range`.
 */
export class Range extends NumberValidator {
  override validate(value: unknown, parameters: ValidationParameters = {}): boolean {
    if (!super.validate(value, parameters)) {
      return false
    }
    const step = (parameters['step'] as number | null | undefined) ?? null
    if (step == null || typeof value !== 'number' || Math.round(step) === 0) {
      return true
    }
    const min = (parameters['min'] as number | null | undefined) ?? 0
    const diff = (value - min) % step
    return Math.abs(diff) < 1e-9 || Math.abs(diff - step) < 1e-9
  }
}