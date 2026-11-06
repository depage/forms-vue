/**
 * Base validator class.
 *
 * TypeScript port of `Depage\HtmlForm\Validators\Validator`.
 */

export interface ValidationParameters {
  [key: string]: unknown
}

export class Validator {
  /**
   * Everything is valid by default. Overridden in specific validators.
   */
  validate(_value: unknown, _parameters: ValidationParameters = {}): boolean {
    return true
  }

  /**
   * Returns the validator's regular expression as an HTML5 pattern attribute.
   */
  getPatternAttribute(): string {
    return ''
  }
}