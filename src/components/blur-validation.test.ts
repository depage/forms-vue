import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { DpEmailInput } from './textFamily'
import DpTextInput from './DpTextInput.vue'

describe('blur validation', () => {
  it('shows an error for an invalid email after blur', async () => {
    const wrapper = mount(DpEmailInput, {
      props: { name: 'email', label: 'Email', required: true },
    })
    const input = wrapper.find('input')
    // no error initially
    expect(wrapper.find('.errormessage').exists()).toBe(false)

    await input.setValue('not-an-email')
    await input.trigger('blur')

    expect(wrapper.find('.errormessage').exists()).toBe(true)
  })

  it('clears the error for a valid email after blur', async () => {
    const wrapper = mount(DpEmailInput, {
      props: { name: 'email', label: 'Email', required: true },
    })
    const input = wrapper.find('input')
    await input.setValue('user@example.com')
    await input.trigger('blur')
    expect(wrapper.find('.errormessage').exists()).toBe(false)
  })

  it('shows an error for an invalid generic text validator after blur', async () => {
    const wrapper = mount(DpTextInput, {
      props: { name: 'code', label: 'Code', required: true, validator: '/^[A-Z]+$/' },
    })
    const input = wrapper.find('input')
    await input.setValue('abc123')
    await input.trigger('blur')
    expect(wrapper.find('.errormessage').exists()).toBe(true)
  })
})

describe('error only after interaction', () => {
  it('does not show an error on initial display even for an invalid default value', () => {
    // a required field pre-populated with an invalid value
    const wrapper = mount(DpEmailInput, {
      props: { name: 'email', label: 'Email', required: true, modelValue: 'bad' },
    })
    expect(wrapper.find('.errormessage').exists()).toBe(false)
  })

  it('shows the error only after the user changed or deleted data', async () => {
    const wrapper = mount(DpEmailInput, {
      props: { name: 'email', label: 'Email', required: true, modelValue: 'bad' },
    })
    const input = wrapper.find('input')
    // user clears the (invalid) value -> still invalid -> touched -> error
    await input.setValue('')
    expect(wrapper.find('.errormessage').exists()).toBe(true)
  })

  it('treats typing the same value as an interaction', async () => {
    const wrapper = mount(DpEmailInput, {
      props: { name: 'email', label: 'Email', required: true, modelValue: 'bad' },
    })
    const input = wrapper.find('input')
    await input.setValue('bad')
    await input.trigger('blur')
    expect(wrapper.find('.errormessage').exists()).toBe(true)
  })
})