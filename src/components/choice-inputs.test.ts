import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import DpBooleanInput from './DpBooleanInput.vue'
import DpTextarea from './DpTextarea.vue'
import DpSingleInput from './DpSingleInput.vue'
import DpMultipleInput from './DpMultipleInput.vue'
import { DpIconsKey } from '../composables/useDpIcons'

describe('DpBooleanInput', () => {
  it('renders a checkbox', () => {
    const wrapper = mount(DpBooleanInput, {
      props: { name: 'news', label: 'Newsletter', formName: 'f' },
    })
    const html = wrapper.html()
    expect(html).toContain('class="input-boolean"')
    expect(html).toContain('type="checkbox"')
    expect(html).toContain('value="true"')
  })

  it('emits boolean values', async () => {
    const wrapper = mount(DpBooleanInput, { props: { name: 'news', modelValue: false } })
    await wrapper.find('input').setValue(true)
    expect(wrapper.emitted('update:modelValue')?.[0][0]).toBe(true)
  })
})

describe('DpTextarea', () => {
  it('renders a textarea with rows/cols', () => {
    const wrapper = mount(DpTextarea, {
      props: { name: 'c', label: 'Comment', rows: 4, cols: 40 },
    })
    const html = wrapper.html()
    expect(html).toContain('class="input-textarea"')
    expect(html).toContain('<textarea')
    expect(html).toContain('rows="4"')
    expect(html).toContain('cols="40"')
  })
})

describe('DpSingleInput', () => {
  const list = { en: 'English', de: 'German' }

  it('renders radio buttons by default', () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list },
    })
    const html = wrapper.html()
    expect(html).toContain('class="input-single skin-radio"')
    expect(html).toContain('type="radio"')
    expect(wrapper.findAll('input').length).toBe(2)
  })

  it('renders a select when skin=select', () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', label: 'Language', list, skin: 'select' },
    })
    const html = wrapper.html()
    expect(html).toContain('<select')
    expect(html).toContain('<option value="en"') 
  })

  it('selects the current value', () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', list, modelValue: 'de' },
    })
    const radios = wrapper.findAll('input')
    expect(radios[1].attributes('checked')).toBeDefined()
  })
})

describe('DpSingleInput icons', () => {
  const StubIcon = defineComponent({ render: () => h('svg') })

  it("renders each option's icon from the provided registry", () => {
    const wrapper = mount(DpSingleInput, {
      props: {
        name: 'align',
        list: { '0': 'Left', '50': 'Center' },
        icons: { '0': 'align-left', '50': 'align-center' },
      },
      global: {
        provide: {
          [DpIconsKey]: { 'align-left': StubIcon, 'align-center': StubIcon },
        },
      },
    })
    // one icon per option, inside the option label
    expect(wrapper.findAll('.input-single-icon').length).toBe(2)
    expect(wrapper.html()).toContain('input-single-icon')
  })

  it('renders no icon without a registry, and none for an unknown name', () => {
    const withoutRegistry = mount(DpSingleInput, {
      props: { name: 'align', list: { '0': 'Left' }, icons: { '0': 'align-left' } },
    })
    expect(withoutRegistry.findAll('.input-single-icon').length).toBe(0)

    const withRegistry = mount(DpSingleInput, {
      props: { name: 'align', list: { '0': 'Left' }, icons: { '0': 'no-such-icon' } },
      global: { provide: { [DpIconsKey]: { 'align-left': StubIcon } } },
    })
    expect(withRegistry.findAll('.input-single-icon').length).toBe(0)
  })

  it('renders no icons for a field without the icons prop', () => {
    const wrapper = mount(DpSingleInput, {
      props: { name: 'lang', formName: 'f', list: { en: 'English', de: 'German' } },
      global: { provide: { [DpIconsKey]: { 'align-left': StubIcon } } },
    })
    expect(wrapper.findAll('.input-single-icon').length).toBe(0)
  })
})

describe('DpMultipleInput', () => {
  const list = { a: 'A', b: 'B', c: 'C' }

  it('renders checkboxes with array name', () => {
    const wrapper = mount(DpMultipleInput, {
      props: { name: 'items', formName: 'f', label: 'Items', list },
    })
    const html = wrapper.html()
    expect(html).toContain('name="items[]"')
    expect(wrapper.findAll('input').length).toBe(3)
  })

  it('emits array values', async () => {
    const wrapper = mount(DpMultipleInput, {
      props: { name: 'items', formName: 'f', list, modelValue: [] },
    })
    const boxes = wrapper.findAll('input')
    await boxes[0].setValue(true)
    expect(wrapper.emitted('update:modelValue')?.[0][0]).toEqual(['a'])
  })
})