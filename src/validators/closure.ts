import { Validator, type ValidationParameters } from './base'

/**
 * Closure validator — validates via a user-supplied function.
 *
 * Port of `Depage\HtmlForm\Validators\Closure`.
 */
export class Closure extends Validator {
  private func: (value: unknown, parameters?: ValidationParameters) => boolean = () => true

  setFunc(func: (value: unknown, parameters?: ValidationParameters) => boolean): void {
    this.func = func
  }

  validate(value: unknown, parameters: ValidationParameters = {}): boolean {
    return this.func(value, parameters)
  }
}