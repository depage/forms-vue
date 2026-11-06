import { Validator } from './base'

/**
 * Customizable validator for input elements using a regular expression.
 *
 * Port of `Depage\HtmlForm\Validators\RegEx`. To be HTML5-compliant the
 * regular expression must match the entire string.
 */
export class RegEx extends Validator {
  private regEx: RegExp = new RegExp('')

  setRegEx(regEx: RegExp | string): void {
    if (regEx instanceof RegExp) {
      this.regEx = regEx
      return
    }
    // strip "/" delimiters from "/pattern/" strings
    let source = regEx
    if (source.length >= 2 && source.startsWith('/')) {
      const lastSlash = source.lastIndexOf('/')
      if (lastSlash > 0) {
        source = source.slice(1, lastSlash)
      }
    }
    this.regEx = new RegExp(source)
  }

  validate(value: unknown): boolean {
    if (typeof value !== 'string') {
      return false
    }
    const match = this.regEx.exec(value)
    return Boolean(match) && value === match![0]
  }

  getPatternAttribute(): string {
    // strip leading and trailing "/" delimiters for the HTML5 pattern
    return this.regEx.source
  }
}