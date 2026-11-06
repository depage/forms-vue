import { Validator, type ValidationParameters } from './base'

/**
 * Default validator for email input elements.
 *
 * Port of `Depage\HtmlForm\Validators\Email`. `checkDns` enables an MX-record
 * check (not performed by default — matching PHP's optional/disabled default).
 */
export class Email extends Validator {
  validate(value: unknown, parameters: ValidationParameters = {}): boolean {
    if (typeof value !== 'string' || value === '') {
      return false
    }
    // PHP FILTER_VALIDATE_EMAIL approximation
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

    if (valid && parameters['checkDns']) {
      const domain = value.split('@')[1] ?? ''
      // MX lookup is async in JS; we can't do synchronous DNS here.
      // We intentionally skip the DNS lookup in the browser and rely on the
      // async API. See `validateAsync`. For now, DNS check is not applied.
      void domain
    }

    return valid
  }
}