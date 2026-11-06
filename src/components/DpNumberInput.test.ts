import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DpNumberInput from './DpNumberInput.vue'

describe('DpNumberInput', () => {
  it('renders type=number with min/max/step', () => {
    const wrapper = mount(DpNumberInput, {
      props: { name: 'n', formName: 'f', min: 0, max: 10, step: 2, label: 'Number' },
    })
    const html = wrapper.html()
    expect(html).toContain('class="input-number"')
    expect(html).toContain('id="f-n"')
    expect(html).toContain('type="number"')
    expect(html).toContain('min="0"')
    expect(html).toContain('max="10"')
    expect(html).toContain('step="2"')
  })

  it('emits numeric values on input', async () => {
    const wrapper = mount(DpNumberInput, {
      props: { name: 'n', modelValue: null },
    })
    const input = wrapper.find('input')
    await input.setValue('42')
    expect(wrapper.emitted('update:modelValue')?.[0][0]).toBe(42)
  })
})