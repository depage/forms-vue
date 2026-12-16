import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import DpRichtext from './DpRichtext.vue'

/*
 * The component smoke tests — the tiptap editor runs in jsdom here
 * (no view geometry, but document and transactions work), which is
 * enough for the value roundtrips the hosts rely on.
 */

function mountField(props: Record<string, unknown> = {}) {
    return mount(DpRichtext, {
        props: {
            name: 'field-1',
            modelValue: '',
            allowedTags: ['p', 'b', 'a'],
            ...props,
        },
        attachTo: document.body,
    })
}

describe('DpRichtext', () => {
  it('creates the editor and keeps the dbids of the content', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
    })

    await nextTick()

    const html = (wrapper.vm as any).getHtml()

    expect(html).toContain('Hello')
    expect(html).toContain('data-dbid="5"')

    wrapper.unmount()
  })

  it('removes the stray trailing breaks of the value', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="7"><br></p>',
    })

    await nextTick()

    expect((wrapper.vm as any).getHtml()).toBe('<p data-dbid="7"></p>')

    wrapper.unmount()
  })

  it('emits the html on edit', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
    })

    await nextTick()

    const vm = wrapper.vm as any

    vm.editor.commands.focus('end')
    vm.editor.commands.insertContent(' world')

    const emitted = wrapper.emitted('update:modelValue')

    expect(emitted).toBeTruthy()
    expect(emitted![emitted!.length - 1][0]).toContain('Hello world')

    wrapper.unmount()
  })

  it('remaps the placeholder ids of a save back into the editor', async () => {
    const wrapper = mountField()

    await nextTick()

    const vm = wrapper.vm as any

    // the editor creates the node — the schema gives it a negative
    // placeholder id
    vm.editor.commands.setContent('<p>Brand new</p>')

    const placeholder = /data-dbid="(-\d+)"/.exec(vm.getHtml())

    expect(placeholder, vm.getHtml()).toBeTruthy()

    const changed = vm.replaceDbidIds({ [placeholder![1]]: '42' })

    expect(changed).toBe(true)
    expect(vm.getHtml()).toContain('data-dbid="42"')
    expect(vm.getHtml()).not.toContain(placeholder![1])

    wrapper.unmount()
  })

  it('renders disabled fields read-only and faded', async () => {
    const wrapper = mountField({ disabled: true })

    await nextTick()

    expect((wrapper.vm as any).editor.isEditable).toBe(false)
    expect(wrapper.find('.textarea').classes()).toContain('disabled')

    await wrapper.setProps({ disabled: false })

    expect((wrapper.vm as any).editor.isEditable).toBe(true)
    expect(wrapper.find('.textarea').classes()).not.toContain('disabled')

    wrapper.unmount()
  })

  it('applies an external value change', async () => {
    const wrapper = mountField()

    await nextTick()

    await wrapper.setProps({ modelValue: '<p data-dbid="9">Remote</p>' })
    await nextTick()

    const html = (wrapper.vm as any).getHtml()

    expect(html).toContain('Remote')
    expect(html).toContain('data-dbid="9"')

    wrapper.unmount()
  })
})
