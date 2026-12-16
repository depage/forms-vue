import { describe, it, expect } from 'vitest'
import { splitTag, removeTrailingBreaks, buildTipTapExtensions, throttle } from './schema'

describe('splitTag', () => {
  it('splits plain tags', () => {
    expect(splitTag('p').tag).toBe('p')
    expect(splitTag('h1').tag).toBe('h1')
  })

  it('splits tag.class entries', () => {
    const result = splitTag('h1.teaser')
    expect(result.tag).toBe('h1')
    expect(result.className).toBe('teaser')
    expect(result.attributes.class).toBe('teaser')
  })
})

describe('removeTrailingBreaks', () => {
  it('removes the trailing breaks of a block', () => {
    expect(removeTrailingBreaks('<p>text<br></p>')).toBe('<p>text</p>')
    expect(removeTrailingBreaks('<p><br></p>')).toBe('<p></p>')
    expect(removeTrailingBreaks('<p>x<br><br></p>')).toBe('<p>x</p>')
  })

  it('keeps the breaks inside a block', () => {
    expect(removeTrailingBreaks('<p>a<br>b</p>')).toBe('<p>a<br>b</p>')
  })

  it('works in nested blocks', () => {
    expect(removeTrailingBreaks('<p><strong>a<br></strong></p>')).toBe('<p><strong>a</strong></p>')
  })

  it('passes empty input through', () => {
    expect(removeTrailingBreaks('')).toBe('')
    expect(removeTrailingBreaks(null)).toBe(null)
  })
})

describe('buildTipTapExtensions', () => {
  const names = (tags: string[]): string[] => buildTipTapExtensions(tags).map((e) => e.name)

  it('always carries the dbid extension', () => {
    expect(names(['p'])).toContain('depageDbid')
    expect(names([])).toContain('depageDbid')
  })

  it('maps the tags onto the extensions', () => {
    const basic = names(['p', 'small', 'sub', 'sup'])

    // the StarterKit rides along as one configured extension, the
    // standalone ones carry their names
    expect(basic).toContain('depageDbid')
    expect(basic).toContain('starterKit')
    expect(basic).toContain('paragraph')
    expect(basic).toContain('small')
    expect(basic).toContain('subscript')
    expect(basic).toContain('superscript')
  })

  it('only registers the listed marks and blocks', () => {
    const plain = names(['p'])

    expect(plain).toContain('paragraph')
    expect(plain).not.toContain('heading')
    expect(plain).not.toContain('link')
    expect(plain).not.toContain('table')
    expect(plain).not.toContain('small')

    const full = names(['a', 'h1', 'h2', 'blockquote', 'table'])

    expect(full).toContain('link')
    expect(full).toContain('heading')
    expect(full).toContain('blockquote')
    expect(full).toContain('table')
    expect(full).toContain('tableRow')
    expect(full).toContain('tableCell')
    expect(full).toContain('tableHeader')
    expect(full).toContain('depageTabCellNavigation')
  })

  it('handles the tag.class entries', () => {
    expect(names(['p.teaser', 'h1.head'])).toContain('heading')
  })
})

describe('throttle', () => {
  it('calls leading and once trailing', async () => {
    const calls: number[] = []
    const throttled = throttle((n: number) => { calls.push(n) }, 30)

    throttled(1)
    expect(calls).toEqual([1])

    throttled(2)
    throttled(3)
    expect(calls).toEqual([1])

    await new Promise((resolve) => setTimeout(resolve, 60))
    // the trailing call carries the last arguments
    expect(calls).toEqual([1, 3])
  })

  it('cancel drops the pending trailing call', async () => {
    const calls: number[] = []
    const throttled = throttle((n: number) => { calls.push(n) }, 30)

    throttled(1)
    throttled(2)
    throttled.cancel()

    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(calls).toEqual([1])
  })
})
