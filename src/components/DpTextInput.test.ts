import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DpTextInput from './DpTextInput.vue'

describe('DpTextInput', () => {
  it('renders basic markup', () => {
    const wrapper = mount(DpTextInput, {
      props: {
        name: 'test',
        label: 'Label',
      },
    })
    expect(wrapper.html()).toMatchInlineSnapshot(`
      "<p class="input-text"><label><span class="depage-label">Label</span><input name="test" type="text" value="">
          <!--v-if-->
        </label>
        <!-- appended content inside the wrapper paragraph — the doc
               properties file fields put their "choose" button here (the
               legacy inserted it after the label), position: absolute
               relative to the wrapper -->
        <!--v-if-->
        <!--v-if-->
      </p>"
    `)
  })

  it('renders required + marker', () => {
    const wrapper = mount(DpTextInput, {
      props: {
        name: 'test',
        label: 'Label',
        required: true,
      },
    })
    const html = wrapper.html()
    expect(html).toMatch(/<input[^>]*\brequired\b/)
    expect(html).toContain('<em>*</em>')
    expect(html).toContain('class="input-text required"')
  })

  it('renders placeholder/maxlength/datalist', () => {
    const wrapper = mount(DpTextInput, {
      props: {
        name: 'food',
        formName: 'myform',
        placeholder: 'Food',
        maxlength: 10,
        list: ['apple', 'banana'],
        label: 'Favourite food',
      },
    })
    const html = wrapper.html()
    expect(html).toContain('placeholder="Food"')
    expect(html).toContain('maxlength="10"')
    expect(html).toContain('list="myform-food-list"')
    expect(html).toContain('<datalist id="myform-food-list">')
    expect(html).toContain('<option value="apple">')
  })
})