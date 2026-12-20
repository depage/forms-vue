import { describe, it, expect, vi } from 'vitest'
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

/*
 * The drag & drop of tree nodes — the depage-cms trees drag a node as
 * the JSON node payload beside the text/plain href; the editor drops
 * the accepted drags as links with the dragged label as the text. The
 * handler runs through the handleDrop editor prop (prosemirror's
 * someProp), the drop point is stubbed — jsdom has no view geometry.
 */

const DRAG_NODE_TYPE = 'application/x-depage-node'

/**
 * a drag event with the payload types — the getData the handler reads
 */
function dragEvent(payload: Record<string, string>) {
    return {
        dataTransfer: {
            types: Object.keys(payload),
            getData: (type: string) => payload[type] || '',
        },
        clientX: 0,
        clientY: 0,
    } as unknown as DragEvent
}

/**
 * the depage payload of a tree drag — the href plus the label
 */
function nodeDrag(href: string, label?: string, type = 'pg:text') {
    const payload: Record<string, string> = { 'text/plain': href }

    if (label !== undefined) {
        payload[DRAG_NODE_TYPE] = JSON.stringify({ href: href, label: label, type: type })
    }

    return payload
}

/**
 * the drop — runs the handleDrop editor prop the way prosemirror
 * does (someProp reports a declined handler as undefined, the
 * normalized boolean is what the test asserts); the posAtCoords stub
 * stands in for the jsdom-less geometry
 */
function drop(wrapper: ReturnType<typeof mountField>, payload: Record<string, string>, pos: number | null = 1) {
    const vm = wrapper.vm as any
    const view = vm.editor.view

    if (pos !== null) {
        vi.spyOn(view, 'posAtCoords').mockReturnValue({ pos: pos, inside: true })
    }

    const result = view.someProp('handleDrop', (f: any) => f(view, dragEvent(payload), null, false))

    return result === true
}

describe('DpRichtext drag & drop', () => {
  it('drops a tree node as a link with the dragged label as the text', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
    })

    await nextTick()

    const handled = drop(wrapper, nodeDrag('pageref://219811', 'My Page'))

    expect(handled).toBe(true)

    const html = (wrapper.vm as any).getHtml()

    expect(html).toContain('href="pageref://219811"')
    expect(html).toContain('>My Page</a>')

    wrapper.unmount()
  })

  it('drops a library node the same way', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
    })

    await nextTick()

    const handled = drop(wrapper, nodeDrag('libref:///files/report.pdf', 'report.pdf', 'proj:file'))

    expect(handled).toBe(true)
    expect((wrapper.vm as any).getHtml()).toContain('>report.pdf</a>')

    wrapper.unmount()
  })

  it('falls back to the href as the text without the payload', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
    })

    await nextTick()

    // the text/plain href alone — no label payload
    const handled = drop(wrapper, { 'text/plain': 'pageref://219811' })

    expect(handled).toBe(true)

    const html = (wrapper.vm as any).getHtml()

    expect(html).toContain('href="pageref://219811"')
    expect(html).toContain('>pageref://219811</a>')

    wrapper.unmount()
  })

  it('keeps the default for a foreign drag', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
    })

    await nextTick()

    // a plain http link — no depage scheme accepted
    const handled = drop(wrapper, { 'text/plain': 'https://example.com' })

    expect(handled).toBe(false)
    expect((wrapper.vm as any).getHtml()).not.toContain('example.com')

    wrapper.unmount()
  })

  it('keeps the default for a malformed payload', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
    })

    await nextTick()

    // the node type carries broken JSON — the text/plain href is the
    // fallback, and a plain text href is foreign anyway
    const handled = drop(wrapper, {
      'text/plain': 'not a ref',
      [DRAG_NODE_TYPE]: '{broken',
    })

    expect(handled).toBe(false)

    wrapper.unmount()
  })

  it('honours the dropSchemes prop', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
      dropSchemes: ['libref'],
    })

    await nextTick()

    // the pageref drag — the host only accepts libref
    expect(drop(wrapper, nodeDrag('pageref://219811', 'My Page'))).toBe(false)
    // the libref drag — accepted
    expect(drop(wrapper, nodeDrag('libref:///files/x.pdf', 'x.pdf', 'proj:file'))).toBe(true)

    wrapper.unmount()
  })

  it('switches off with an empty dropSchemes list', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
      dropSchemes: [],
    })

    await nextTick()

    expect(drop(wrapper, nodeDrag('pageref://219811', 'My Page'))).toBe(false)

    wrapper.unmount()
  })

  it('keeps the default for a schema without the link mark', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
      allowedTags: ['p'],
    })

    await nextTick()

    expect(drop(wrapper, nodeDrag('pageref://219811', 'My Page'))).toBe(false)

    wrapper.unmount()
  })

  it('keeps the default for a disabled editor', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
      disabled: true,
    })

    await nextTick()

    expect(drop(wrapper, nodeDrag('pageref://219811', 'My Page'))).toBe(false)

    wrapper.unmount()
  })

  it('gives the dropped link its placeholder dbid', async () => {
    const wrapper = mountField({
      modelValue: '<p data-dbid="5">Hello</p>',
    })

    await nextTick()

    drop(wrapper, nodeDrag('pageref://219811', 'My Page'))

    const html = (wrapper.vm as any).getHtml()
    const placeholder = /data-dbid="(-\d+)"/.exec(html)

    expect(placeholder, html).toBeTruthy()
    // the dbid of the existing paragraph is untouched
    expect(html).toContain('data-dbid="5"')

    wrapper.unmount()
  })
})
