import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DpForm from './DpForm.vue'
import DpTextInput from './DpTextInput.vue'
import DpCountryInput from './DpCountryInput.vue'

describe('DpForm', () => {
  it('renders a depage-form wrapper with submit button', () => {
    const wrapper = mount(DpForm, {
      props: { name: 'myform', submitLabel: 'Send' },
      slots: { default: '' },
    })
    const html = wrapper.html()
    expect(html).toContain('class="depage-form"')
    expect(html).toContain('id="myform"')
    expect(html).toContain('id="myform-submit"')
    expect(html).toContain('value="Send"')
  })

  it('collects values and validates child inputs', async () => {
    const wrapper = mount(DpForm, {
      props: { name: 'myform', submitLabel: '' },
      slots: {
        default: `<DpTextInput name="username" :required="true" />`,
      },
      global: {
        components: { DpTextInput },
      },
    })
    const form = wrapper.findComponent(DpForm)
    // empty required field is invalid
    expect(form.vm.validate()).toBe(false)
    // set a value
    const input = wrapper.find('input')
    await input.setValue('jane')
    expect(form.vm.validate()).toBe(true)
    const values = form.vm.getValues()
    expect(values.username).toBe('jane')
  })
})

describe('DpCountryInput', () => {
  it('renders a select with a placeholder and countries', () => {
    const wrapper = mount(DpCountryInput, {
      props: { name: 'country', formName: 'f', label: 'Country' },
    })
    const html = wrapper.html()
    expect(html).toContain('<select')
    expect(html).toContain('Please Select')
    expect(html).toContain('<option value="de"')
  })
})