import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DpForm from './DpForm.vue'
import DpFieldset from './DpFieldset.vue'
import DpTextInput from './DpTextInput.vue'
import { DpEmailInput } from './textFamily'
import DpCountryInput from './DpCountryInput.vue'
import DpBooleanInput from './DpBooleanInput.vue'
import DpSingleInput from './DpSingleInput.vue'
import DpAddress from './DpAddress.vue'

describe('DpForm integration', () => {
  it('validates nested fieldset and returns values', async () => {
    const wrapper = mount(DpForm, {
      props: { name: 'f', submitLabel: '' },
      slots: {
        default: `
          <DpFieldset name="personal" :label="'Personal'">
            <DpTextInput name="firstname" :label="'First name'" :required="true" />
            <DpEmailInput name="email" :label="'Email'" />
            <DpBooleanInput name="newsletter" :label="'Newsletter'" />
          </DpFieldset>
          <DpCountryInput name="country" :label="'Country'" />
        `,
      },
      global: {
        components: {
          DpFieldset,
          DpTextInput,
          DpEmailInput,
          DpCountryInput,
          DpBooleanInput,
        },
      },
    })

    const form = wrapper.findComponent(DpForm)
    // empty required field -> invalid
    expect(form.vm.validate()).toBe(false)

    // fill firstname
    const firstname = wrapper.findAll('input').find((i) => i.attributes('name') === 'firstname')!
    await firstname.setValue('Ada')

    expect(form.vm.validate()).toBe(true)
    const values = form.vm.getValues()
    expect(values.firstname).toBe('Ada')

    const withLabel = form.vm.getValuesWithLabel()
    expect(withLabel.firstname.label).toBe('First name')
  })

  it('renders DpAddress within a form', () => {
    const wrapper = mount(DpForm, {
      props: { name: 'af', submitLabel: '' },
      slots: { default: `<DpAddress name="address" :label="'Address'" />` },
      global: {
        components: { DpAddress },
      },
    })
    const html = wrapper.html()
    expect(html).toContain('<fieldset')
    expect(html).toContain('name="address1"')
    expect(html).toContain('name="city"')
    expect(html).toContain('name="country"')
    expect(html).toContain('name="state"')
  })
})