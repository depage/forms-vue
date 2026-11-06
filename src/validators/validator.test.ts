import { describe, it, expect } from 'vitest'
import { validatorFactory } from './validator'
import { RegEx } from './regex'
import { Email } from './email'
import { NumberValidator } from './number'
import { Range } from './range'
import { Url } from './url'
import { Tel } from './tel'
import { Closure } from './closure'

describe('validatorFactory', () => {
  it('returns a pass-through validator by default', () => {
    expect(validatorFactory(undefined).validate('anything')).toBe(true)
  })

  it('creates a RegEx validator for /regex/ strings', () => {
    const v = validatorFactory('/^[a-z]+$/')
    expect(v.validate('abc')).toBe(true)
    expect(v.validate('ab1')).toBe(false)
  })

  it('creates a RegEx validator for RegExp objects', () => {
    const v = validatorFactory(/^[0-9]+$/)
    expect(v.validate('123')).toBe(true)
    expect(v.validate('abc')).toBe(false)
  })

  it('creates a Closure validator for functions', () => {
    const v = validatorFactory((val: unknown) => val === 'ok')
    expect(v.validate('ok')).toBe(true)
    expect(v.validate('nope')).toBe(false)
  })

  it('creates named validators', () => {
    expect(validatorFactory('email')).toBeInstanceOf(Email)
    expect(validatorFactory('number')).toBeInstanceOf(NumberValidator)
    expect(validatorFactory('range')).toBeInstanceOf(Range)
    expect(validatorFactory('url')).toBeInstanceOf(Url)
    expect(validatorFactory('tel')).toBeInstanceOf(Tel)
  })
})

describe('RegEx', () => {
  it('matches the entire string (HTML5-compliant)', () => {
    const v = new RegEx()
    v.setRegEx('/\\d{4}-\\d{2}-\\d{2}/')
    expect(v.validate('2024-01-05')).toBe(true)
    expect(v.validate('2024-01-05 extra')).toBe(false)
  })

  it('provides a pattern attribute without slashes', () => {
    const v = new RegEx()
    v.setRegEx('/^ab+$/')
    expect(v.getPatternAttribute()).toBe('^ab+$')
  })
})

describe('Email', () => {
  const v = new Email()
  it('accepts valid emails', () => {
    expect(v.validate('user@example.com')).toBe(true)
  })
  it('rejects invalid emails', () => {
    expect(v.validate('not-an-email')).toBe(false)
    expect(v.validate('a@b')).toBe(false)
  })
})

describe('NumberValidator', () => {
  const v = new NumberValidator()
  it('accepts numbers within range', () => {
    expect(v.validate(5, { min: 0, max: 10 })).toBe(true)
    expect(v.validate(0, { min: 0, max: 10 })).toBe(true)
  })
  it('rejects out-of-range numbers', () => {
    expect(v.validate(11, { min: 0, max: 10 })).toBe(false)
    expect(v.validate(-1, { min: 0, max: 10 })).toBe(false)
  })
})

describe('Range', () => {
  const v = new Range()
  it('validates step', () => {
    expect(v.validate(2, { min: 0, max: 10, step: 2 })).toBe(true)
    expect(v.validate(3, { min: 0, max: 10, step: 2 })).toBe(false)
  })
})

describe('Url', () => {
  const v = new Url()
  it('validates urls', () => {
    expect(v.validate('https://example.com/path')).toBe(true)
    expect(v.validate('not a url')).toBe(false)
  })
})

describe('Tel', () => {
  const v = new Tel()
  it('validates telephone numbers', () => {
    expect(v.validate('+49 30 123456')).toBe(true)
    expect(v.validate('abc')).toBe(false)
  })
})

describe('Closure', () => {
  it('uses the provided function', () => {
    const v = new Closure()
    v.setFunc((val: unknown) => val === 'yes')
    expect(v.validate('yes')).toBe(true)
    expect(v.validate('no')).toBe(false)
  })
})