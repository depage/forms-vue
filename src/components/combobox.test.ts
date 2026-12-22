import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DpSingleInput from './DpSingleInput.vue'
import DpMultipleInput from './DpMultipleInput.vue'

const list = { en: 'English', de: 'German' }
const optgroupList = {
  'group one': { a: 'Alpha', b: 'Beta' },
  'group two': { c: 'Gamma' },
}

/** The payload of the last emitted event (the lib target has no Array.at). */
function lastEmit(
  wrapper: { emitted: (event: string) => unknown[][] | undefined },
  event: string,
): unknown {
  const events = wrapper.emitted(event)
  return events && events.length > 0 ? events[events.length - 1][0] : undefined
}

describe('DpSingleInput skin=combobox', () => {
  it('renders the control, the list closed', () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, skin: 'combobox' },
    })
    expect(wrapper.find('.depage-combobox').exists()).toBe(true)
    expect(wrapper.find('.depage-combobox-search').exists()).toBe(true)
    expect(wrapper.find('.depage-combobox-options').exists()).toBe(false)
  })

  it('opens the list on a control click', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    const options = wrapper.findAll('.depage-combobox-option')
    expect(options.length).toBe(2)
    expect(options[0].text()).toBe('English')
    expect(options[1].text()).toBe('German')
  })

  it('emits the picked value and closes on mousedown', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    const de = wrapper.findAll('.depage-combobox-option')[1]
    await de.trigger('mousedown')
    expect(lastEmit(wrapper, 'update:modelValue')).toBe('de')
    expect(wrapper.find('.depage-combobox-options').exists()).toBe(false)
  })

  it('shows the selected label in the input', () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, modelValue: 'de', skin: 'combobox' },
    })
    const input = wrapper.find('.depage-combobox-search').element as HTMLInputElement
    expect(input.value).toBe('German')
  })

  it('falls back to the raw value for a value outside the list', () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, modelValue: 'fr', skin: 'combobox' },
    })
    const input = wrapper.find('.depage-combobox-search').element as HTMLInputElement
    expect(input.value).toBe('fr')
  })

  it('filters the options by the search text', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    await wrapper.find('.depage-combobox-search').setValue('ger')
    const options = wrapper.findAll('.depage-combobox-option')
    expect(options.length).toBe(1)
    expect(options[0].text()).toBe('German')
  })

  it('picks with the keyboard: ArrowDown highlights the first, Enter selects', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, skin: 'combobox' },
    })
    const input = wrapper.find('.depage-combobox-search')
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.findAll('.depage-combobox-option')[0].classes()).toContain('active')
    await input.trigger('keydown', { key: 'Enter' })
    expect(lastEmit(wrapper, 'update:modelValue')).toBe('en')
    expect(wrapper.find('.depage-combobox-options').exists()).toBe(false)
  })

  it('ArrowDown again walks to the next option', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, skin: 'combobox' },
    })
    const input = wrapper.find('.depage-combobox-search')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.findAll('.depage-combobox-option')[1].classes()).toContain('active')
  })

  it('Escape closes the list', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    await wrapper.find('.depage-combobox-search').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('.depage-combobox-options').exists()).toBe(false)
  })

  it('renders the optgroup headers', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list: optgroupList, skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    const groups = wrapper.findAll('.depage-combobox-group')
    expect(groups.length).toBe(2)
    expect(groups[0].text()).toBe('group one')
    expect(groups[1].text()).toBe('group two')
    expect(wrapper.findAll('.depage-combobox-option').length).toBe(3)
  })

  it('does not open when disabled', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, disabled: true, skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    expect(wrapper.find('.depage-combobox-options').exists()).toBe(false)
  })

  it('closes on a document click outside the control', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    expect(wrapper.find('.depage-combobox-options').exists()).toBe(true)
    document.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.depage-combobox-options').exists()).toBe(false)
  })
})

describe('DpMultipleInput skin=combobox', () => {
  it('renders a chip per picked option', () => {
    const wrapper = mount(DpMultipleInput, {
      props: { name: 'langs', formName: 'f', label: 'Languages', list, modelValue: ['en'], skin: 'combobox' },
    })
    const chips = wrapper.findAll('.depage-combobox-chip')
    expect(chips.length).toBe(1)
    expect(chips[0].text()).toContain('English')
  })

  it('keeps the chips when the control is clicked (no label activation on the remove control)', async () => {
    const wrapper = mount(DpMultipleInput, {
      props: { name: 'langs', formName: 'f', label: 'Languages', list, modelValue: ['en'], skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    // the chip survives the control click — the remove control is a
    // span, so the label activation never lands on it
    expect(wrapper.findAll('.depage-combobox-chip').length).toBe(1)
    expect(wrapper.findAll('.depage-combobox-option').length).toBe(1)
    expect(wrapper.findAll('.depage-combobox-option')[0].text()).toBe('German')
  })

  it('excludes the picked options from the dropdown and adds the rest', async () => {
    const wrapper = mount(DpMultipleInput, {
      props: { name: 'langs', formName: 'f', label: 'Languages', list, modelValue: ['en'], skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    const options = wrapper.findAll('.depage-combobox-option')
    expect(options.length).toBe(1)
    expect(options[0].text()).toBe('German')
    await options[0].trigger('mousedown')
    expect(lastEmit(wrapper, 'update:modelValue')).toEqual(['en', 'de'])
  })

  it('removes an option through the chip remove control', async () => {
    const wrapper = mount(DpMultipleInput, {
      props: { name: 'langs', formName: 'f', label: 'Languages', list, modelValue: ['en', 'de'], skin: 'combobox' },
    })
    const remove = wrapper.findAll('.depage-combobox-remove')[0]
    await remove.trigger('click')
    expect(lastEmit(wrapper, 'update:modelValue')).toEqual(['de'])
  })

  it('removes an option with Enter on the focused remove control', async () => {
    const wrapper = mount(DpMultipleInput, {
      props: { name: 'langs', formName: 'f', label: 'Languages', list, modelValue: ['en', 'de'], skin: 'combobox' },
    })
    const remove = wrapper.findAll('.depage-combobox-remove')[1]
    await remove.trigger('keydown', { key: 'Enter' })
    expect(lastEmit(wrapper, 'update:modelValue')).toEqual(['en'])
  })

  it('Backspace on an empty query removes the last chip', async () => {
    const wrapper = mount(DpMultipleInput, {
      props: { name: 'langs', formName: 'f', label: 'Languages', list, modelValue: ['en', 'de'], skin: 'combobox' },
    })
    const input = wrapper.find('.depage-combobox-search')
    await input.trigger('keydown', { key: 'Backspace' })
    expect(lastEmit(wrapper, 'update:modelValue')).toEqual(['en'])
  })

  it('stops accepting options at maxItems', async () => {
    const wrapper = mount(DpMultipleInput, {
      props: { name: 'langs', formName: 'f', label: 'Languages', list, modelValue: ['en'], maxItems: 1, skin: 'combobox' },
    })
    const input = wrapper.find('.depage-combobox-search').element as HTMLInputElement
    expect(input.disabled).toBe(true)
    await wrapper.find('.depage-combobox-control').trigger('click')
    expect(wrapper.find('.depage-combobox-options').exists()).toBe(false)
  })
})

describe('DpSingleInput skin=combobox — the empty-value default', () => {
  const listWithDefault = { '': 'Default', en: 'English', de: 'German' }

  it('shows the default label as the gray placeholder while the empty value is set', () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list: listWithDefault, modelValue: '', skin: 'combobox' },
    })
    const input = wrapper.find('.depage-combobox-search').element as HTMLInputElement
    // the default shows as the placeholder (the browser styles it
    // gray), not as the text of the input
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('Default')
  })

  it('keeps the default option in the list and returns to it', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list: listWithDefault, modelValue: 'de', skin: 'combobox' },
    })
    const input = wrapper.find('.depage-combobox-search').element as HTMLInputElement
    expect(input.value).toBe('German')
    await wrapper.find('.depage-combobox-control').trigger('click')
    const def = wrapper.findAll('.depage-combobox-option').find((option) => option.text() === 'Default')
    expect(def).toBeTruthy()
    await def!.trigger('mousedown')
    expect(lastEmit(wrapper, 'update:modelValue')).toBe('')
  })

  it('shows the default placeholder again after picking it', async () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list: listWithDefault, modelValue: '', skin: 'combobox' },
    })
    await wrapper.find('.depage-combobox-control').trigger('click')
    const en = wrapper.findAll('.depage-combobox-option').find((option) => option.text() === 'English')
    await en!.trigger('mousedown')
    await wrapper.setProps({ modelValue: 'en' })
    expect((wrapper.find('.depage-combobox-search').element as HTMLInputElement).value).toBe('English')
    await wrapper.find('.depage-combobox-control').trigger('click')
    const def = wrapper.findAll('.depage-combobox-option').find((option) => option.text() === 'Default')
    await def!.trigger('mousedown')
    await wrapper.setProps({ modelValue: '' })
    const input = wrapper.find('.depage-combobox-search').element as HTMLInputElement
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('Default')
  })

  it('shows no placeholder when the list carries no default', () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, modelValue: '', skin: 'combobox' },
    })
    const input = wrapper.find('.depage-combobox-search').element as HTMLInputElement
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('')
  })
})
