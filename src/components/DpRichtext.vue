<!--
  DpRichtext.vue

  The richtext field — a tiptap editor in the depage-forms markup (the
  p.input-richtext > .textarea > .textarea-content structure the
  stylesheet expects).

  The value is an html fragment whose elements carry data-dbid
  attributes — the depage xml database ids. The host converts them at
  the value boundary (db:id of its model), the editor keeps them
  through its schema (../richtext/schema.ts). Nodes the editor creates
  get negative placeholder ids; after the host saved them it hands the
  database ids back through the exposed replaceDbidIds() and the
  editor remaps quietly — the remap is not an edit and must not
  trigger another update.

  The allowedTags prop is the editor schema (the legacy option of the
  same name): only the listed tags exist in the document.

  The editor is built with the vue components of @tiptap/vue-3 —
  useEditor() creates and destroys it with the component lifecycle,
  EditorContent mounts its view into the .textarea-content div. The
  component ships through the @depage/forms-vue/richtext entry so the
  tiptap bundle stays out of the main one.

  The format toolbar floats above the selection like the legacy one
  (the Toolbar of the htmlform backend, ported): shown while the
  editor is focused with a real selection, positioned over the
  selection from the prosemirror state (which survives the toolbar
  clicks), hidden on document clicks and scrolling.

  Link editing goes through the optional linkEditor prop — the host
  shows its url dialogue (the depage-cms doc properties use their shy
  dialogue, whose url input takes the drag & drop of tree nodes) and
  resolves the request with the new href ("" removes the link) or null
  (cancel). Without the prop the browser prompt stands in.

  Tree drags dropped onto the editor land as links (the depage node
  payload beside the href carries the label — the page name — which
  becomes the link text); the dropSchemes prop sets the accepted
  schemes. A drag none of them accepts keeps the prosemirror default.

  The existing link attributes (class, data-dbid) survive a change;
  double-clicking a link edits exactly it.
-->
<template>
    <!-- the wrapper is a div, not a p: tiptap renders block content
         inside it, which a p cannot hold (the HTML spec allows only
         phrasing content — Vue warns, and the legacy php markup had
         the same flaw). The css gives the div the treatment the
         p-based rules give the other fields -->
    <div
        class="input-richtext"
        :id="name || undefined"
        :lang="lang || undefined"
        :class="{ focus: focused }"
        @click.stop
    >
        <label v-if="label || labelHtml">
            <span class="depage-label" v-html="labelHtml || label"/>
        </label>

        <!-- the disabled class fades the field like the disabled
             inputs of the form: the vendor rule
             ".depage-form .textarea.disabled {opacity:.4;cursor:default}"
             — the same one the legacy setFormState toggled on the
             textarea wrapper when the document is protected -->
        <div
            class="textarea richtext"
            :class="{ disabled: props.disabled }"
            ref="textareaEl"
        >
            <editor-content
                class="textarea-content"
                :editor="editor"
                @dblclick="onDblClick"
            />
        </div>
    </div>

    <Teleport to="body">
        <ul
            v-show="toolbarShown"
            ref="toolbarEl"
            class="depageEditorToolbar"
            @click.stop
        >
            <li
                v-for="button in toolbarButtons"
                :key="button.tag"
                :class="['format-' + button.className, { active: !!active[button.tag] }]"
                :title="button.title"
                @click="runButton(button)"
            >{{ button.text }}</li>
        </ul>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import type { Editor } from '@tiptap/core'
import type { Level } from '@tiptap/extension-heading'
import type { EditorView } from '@tiptap/pm/view'
import {
    applyDbidIds,
    buildTipTapExtensions,
    removeTrailingBreaks,
    splitTag,
    throttle,
} from '../richtext/schema'
import type { DpRichtextProps } from '../richtext/types'

const props = withDefaults(defineProps<DpRichtextProps>(), {
  name: undefined,
  modelValue: '',
  label: '',
  labelHtml: '',
  lang: '',
  disabled: false,
  allowedTags: () => [],
  table: false,
  linkEditor: undefined,
  dropSchemes: () => ['pageref', 'libref'],
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  /**
   * the editor holds content the host value could not be applied to
   * (a rejected transaction) — the host syncs its field quietly from
   * the editor, without marking it edited
   */
  (e: 'resync', value: string): void
}>()

const textareaEl = ref<HTMLElement | null>(null)
const toolbarEl = ref<HTMLElement | null>(null)
const focused = ref(false)
// true while an external change (the value watch, the id remap of a
// save) feeds the editor — the update events of those dispatches must
// not emit back into the field
let quiet = false

// {{{ toolbar buttons
/**
 * the tags that become toolbar buttons — the format commands the
 * editor can apply to a selection, the tagToFunction of the legacy
 * Toolbar. The structural tags are allowed content but no command:
 * br, li and the table parts never become buttons (a line break is
 * not a format, list items come with the list, tables are not
 * toggled from the toolbar); strong/em are synonyms of b/i, which
 * carry the buttons (the legacy map has no entries for them)
 */
const commandTags = ['a', 'b', 'i', 'u', 's', 'small', 'sub', 'sup', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol']

interface ToolbarButton {
  tag: string
  className: string
  title: string
  text: string
}

/**
 * the buttons of the toolbar — the allowedTags with the "tag.class"
 * entries reduced to the command tags, the paragraph dropped when no
 * other block tag is listed (a paragraph-only field has nothing to
 * toggle back to; the buttonTags of the legacy Toolbar)
 */
const toolbarButtons = computed<ToolbarButton[]>(function () {
  const buttons: ToolbarButton[] = []

  ;(props.allowedTags || []).forEach((entry) => {
    const result = splitTag(entry)

    if (commandTags.indexOf(result.tag) === -1) {
      return
    }

    buttons.push({
      tag: result.tag,
      className: entry.replace('.', '-'),
      title: entry,
      text: result.tag === 'small' ? 's' : result.tag,
    })
  })

  const hasOtherBlocks = buttons.some((button) => {
    return ['ul', 'ol', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].indexOf(button.tag) !== -1
  })

  if (!hasOtherBlocks) {
    const pindex = buttons.findIndex((button) => button.tag === 'p')

    if (pindex !== -1) {
      buttons.splice(pindex, 1)
    }
  }

  return buttons
})

// the active state of the buttons, keyed by the tag
const active = reactive<Record<string, boolean>>({})

function updateActive(): void {
  if (!editor.value) {
    return
  }

  const ed = editor.value

  toolbarButtons.value.forEach((button) => {
    const tag = button.tag

    if (tag === 'a') {
      active[tag] = ed.isActive('link')
    } else if (tag === 'b' || tag === 'strong') {
      active[tag] = ed.isActive('bold')
    } else if (tag === 'i' || tag === 'em') {
      active[tag] = ed.isActive('italic')
    } else if (tag === 'u') {
      active[tag] = ed.isActive('underline')
    } else if (tag === 's') {
      active[tag] = ed.isActive('strike')
    } else if (tag === 'small') {
      active[tag] = ed.isActive('small')
    } else if (tag === 'sub') {
      active[tag] = ed.isActive('subscript')
    } else if (tag === 'sup') {
      active[tag] = ed.isActive('superscript')
    } else if (tag === 'p') {
      active[tag] = ed.isActive('paragraph')
    } else if (tag === 'ul') {
      active[tag] = ed.isActive('bulletList')
    } else if (tag === 'ol') {
      active[tag] = ed.isActive('orderedList')
    } else {
      // h1 … h6
      active[tag] = ed.isActive('heading', { level: Number(tag.slice(1)) })
    }
  })
}

function runButton(button: ToolbarButton): void {
  if (!editor.value || props.disabled) {
    return
  }

  const ed = editor.value
  const tag = button.tag

  if (tag === 'a') {
    editLink(ed)
    return
  }

  const chain = ed.chain().focus()

  if (tag === 'b' || tag === 'strong') {
    chain.toggleMark('bold')
  } else if (tag === 'i' || tag === 'em') {
    chain.toggleMark('italic')
  } else if (tag === 'u') {
    chain.toggleMark('underline')
  } else if (tag === 's') {
    chain.toggleMark('strike')
  } else if (tag === 'small') {
    chain.toggleMark('small')
  } else if (tag === 'sub') {
    chain.toggleMark('subscript')
  } else if (tag === 'sup') {
    chain.toggleMark('superscript')
  } else if (tag === 'p') {
    chain.setParagraph()
  } else if (tag === 'ul') {
    chain.toggleBulletList()
  } else if (tag === 'ol') {
    chain.toggleOrderedList()
  } else {
    // h1 … h6 — the legacy toggles the block back to a paragraph
    // (the tag comes from the h1 … h6 command tags, so the level is
    // within tiptap's Level union)
    const level = Number(tag.slice(1)) as Level
    if (ed.isActive('heading', { level: level })) {
      chain.setParagraph()
    } else {
      chain.setHeading({ level: level })
    }
  }

  chain.run()
}
// }}}

// {{{ toolbar visibility and position
// the element visibility (v-show) and the intent flag — the legacy
// kept its element in the dom during the hide grace (this.visible
// decided what the delayed timer did), a toolbar click blurs the
// editor and hides first, the focus() of the command shows it again
// before the timer runs
const toolbarShown = ref(false)
let toolbarActive = false
let hideTimer: ReturnType<typeof setTimeout> | null = null
let scrollParent: HTMLElement | null = null
let onDocumentClick: (() => void) | null = null
let onScrollParentScroll: (() => void) | null = null

/**
 * the toolbar shows while the editor is focused with a real (non
 * collapsed) selection — the legacy updateToolbar of the tiptap
 * backend; the scroll and document-click listeners go with it
 */
function updateToolbar(): void {
  if (!editor.value) {
    return
  }

  const ed = editor.value

  if (ed.isFocused && !ed.state.selection.empty) {
    showToolbar()
  } else {
    hideToolbar()
  }
}

function showToolbar(): void {
  if (toolbarButtons.value.length === 0) {
    return
  }

  if (hideTimer !== null) {
    clearTimeout(hideTimer)
  }
  toolbarActive = true
  toolbarShown.value = true

  updateActive()
  nextTick(positionToolbar)

  // the legacy: a click outside hides, scrolling hides right away
  if (!onDocumentClick) {
    onDocumentClick = () => {
      hideToolbar()
    }
    document.addEventListener('click', onDocumentClick)
  }

  scrollParent = getScrollParent(textareaEl.value)

  if (!onScrollParentScroll) {
    onScrollParentScroll = () => {
      hideToolbar(true)
    }
  }

  if (scrollParent) {
    scrollParent.addEventListener('scroll', onScrollParentScroll)
  } else {
    window.addEventListener('scroll', onScrollParentScroll)
  }
}

function hideToolbar(immediate?: boolean): void {
  const wait = immediate === true ? 0 : 200

  toolbarActive = false

  if (hideTimer !== null) {
    clearTimeout(hideTimer)
  }

  hideTimer = setTimeout(() => {
    // shown again during the grace period — keep the toolbar
    if (toolbarActive) {
      return
    }

    toolbarShown.value = false
    detachToolbarListeners()
  }, wait)
}

function detachToolbarListeners(): void {
  if (onDocumentClick) {
    document.removeEventListener('click', onDocumentClick)
  }

  if (onScrollParentScroll) {
    if (scrollParent) {
      scrollParent.removeEventListener('scroll', onScrollParentScroll)
    } else {
      window.removeEventListener('scroll', onScrollParentScroll)
    }
  }
}

/**
 * the first scrollable ancestor of the editor — the pane container
 * scrolls the fields, the legacy hides the toolbar on it
 */
function getScrollParent(element: HTMLElement | null): HTMLElement | null {
  let node: HTMLElement | null = element

  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node)
    const overflow = style.overflowY || style.overflow

    if ((overflow === 'auto' || overflow === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node
    }

    node = node.parentNode as HTMLElement | null
  }

  return null
}

/**
 * positions the toolbar centered above the selection — the geometry
 * of the legacy getPosBySelection: the prosemirror state selection
 * (the live window selection collapses when a toolbar button is
 * pressed), page coordinates, the stylesheet centers it through
 * transform: translateX(-50%)
 */
function positionToolbar(): void {
  if (!editor.value || !toolbarEl.value) {
    return
  }

  const ed = editor.value
  const view = ed.view
  const selection = ed.state.selection

  const from = view.coordsAtPos(selection.from)
  const to = view.coordsAtPos(selection.to)

  if (!from || !to) {
    return
  }

  const scrollTop = document.documentElement.scrollTop || document.body.scrollTop
  const scrollLeft = document.documentElement.scrollLeft || document.body.scrollLeft

  const left = Math.min(from.left, to.left)
  const right = Math.max(from.right, to.right)
  let top = Math.min(from.top, to.top) + scrollTop - toolbarEl.value.offsetHeight * 1.5

  let x = left + (right - left) * 0.5 + scrollLeft

  if (top < 60) {
    top = 60
  }

  toolbarEl.value.style.top = top + 'px'
  toolbarEl.value.style.left = x + 'px'
}
// }}}

// {{{ links
/**
 * the link editor — the host dialogue (linkEditor) above the
 * selection, the browser prompt when no host hook is given. The
 * existing link attributes (class, data-dbid) survive the change, an
 * empty url removes the link.
 */
function editLink(ed: Editor, currentHref?: string): void {
  const attributes = ed.isActive('link') ? ed.getAttributes('link') : null
  const href = currentHref !== undefined ? currentHref : (attributes ? attributes.href : '')

  // the anchor point: the selection center, above the selection —
  // the geometry of the legacy getPosBySelection()
  const view = ed.view
  const selection = ed.state.selection
  const from = view.coordsAtPos(selection.from)
  const to = view.coordsAtPos(selection.to)

  if (!from || !to) {
    return
  }

  const scrollTop = document.documentElement.scrollTop || document.body.scrollTop
  const scrollLeft = document.documentElement.scrollLeft || document.body.scrollLeft

  const left = Math.min(from.left, to.left)
  const right = Math.max(from.right, to.right)

  const x = left + (right - left) * 0.5 + scrollLeft
  const y = Math.min(from.top, to.top) + scrollTop

  const resolve = (value: string | null): void => {
    if (value === null) {
      // cancelled — the editor takes the focus back (the legacy did).
      // Tiptap 3 has no editor.focus(): focus is a command
      ed.commands.focus()
      return
    }

    applyLink(ed, attributes, value)
  }

  if (props.linkEditor) {
    props.linkEditor({ href, x, y, resolve })
    return
  }

  resolve(window.prompt('URL', href))
}

/**
 * applies the url to the link mark at the selection — an empty url
 * removes the link, the existing attributes survive
 */
function applyLink(ed: Editor, attributes: Record<string, unknown> | null, href: string): void {
  const chain = ed.chain().focus().extendMarkRange('link')

  if (href !== '') {
    chain.setLink(Object.assign({}, attributes || {}, { href })).run()
  } else {
    chain.unsetLink().run()
  }
}

/**
 * the range of the link mark at a position — the linkMarkFor walk of
 * the legacy tiptap backend
 */
function linkRangeAt(ed: Editor, pos: number): { from: number, to: number } | null {
  let found: { from: number, to: number } | null = null

  ed.state.doc.descendants((node, offset) => {
    const current = found

    if (current || !node.isText) {
      return
    }

    const link = node.marks.find((mark) => mark.type.name === 'link')

    if (link) {
      const from = offset
      const to = offset + node.nodeSize

      if (pos >= from && pos <= to) {
        found = { from, to }
      }
    }
  })

  return found
}

function onDblClick(event: MouseEvent): void {
  const target = event.target as Element | null
  const anchor = target && typeof target.closest === 'function' ? target.closest('a') : null

  if (!anchor || !editor.value || props.disabled) {
    return
  }

  const ed = editor.value

  // select the link first, so the dialogue replaces exactly it —
  // the legacy setTextSelection() before showLinkDialog()
  const range = linkRangeAt(ed, ed.view.posAtDOM(anchor, 0))

  if (range) {
    ed.commands.setTextSelection(range)
  }

  editLink(ed, anchor.getAttribute('href') || '')
}
// }}}

// {{{ drag & drop
/**
 * the host's tree drags — the depage-cms trees carry a node as a JSON
 * payload beside the href (application/x-depage-node: {href, label,
 * type}). A drag the dropSchemes accept lands as a link — the href as
 * the link, the dragged label as the text (the href itself when the
 * payload carries none); the schema decides the rest — a field whose
 * allowedTags lack the "a" cannot hold a link, its drops keep the
 * default. A foreign drag (a plain text selection) keeps the
 * prosemirror default — it lands as text.
 */

// the custom type the tree drags carry the node payload as
const DRAG_NODE_TYPE = 'application/x-depage-node'

interface DragNodePayload {
  href?: string
  label?: string
}

/**
 * the node payload a drag carries — null for a foreign drag or a
 * malformed payload
 */
function readDragNode(dataTransfer: DataTransfer): DragNodePayload | null {
  let raw: string

  try {
    raw = dataTransfer.getData(DRAG_NODE_TYPE)
  } catch (e) {
    return null
  }

  if (!raw) {
    return null
  }

  try {
    const node = JSON.parse(raw)

    if (node && typeof node === 'object' && typeof node.href === 'string' && node.href !== '') {
      return node as DragNodePayload
    }

    return null
  } catch (e) {
    return null
  }
}

/**
 * the handleDrop editor prop — prosemirror asks it before it inserts
 * the drop itself: true means handled (the event is prevented, the
 * default text insertion never runs). The insertion is the same
 * content the link dialogue produces — a text node with the link mark
 * — at the drop point; the dbid extension gives the new mark its
 * placeholder id, the save remap carries on as usual.
 */
function onDepageDrop(view: EditorView, event: DragEvent): boolean {
  const ed = editor.value

  if (!ed || !ed.isEditable) {
    return false
  }

  // the link mark carries the drop — a schema without one cannot hold
  // a link
  const linkMark = view.state.schema.marks.link

  if (!linkMark) {
    return false
  }

  const dataTransfer = event.dataTransfer

  if (!dataTransfer) {
    return false
  }

  // the depage payload first — the text/plain href is the fallback
  // (a drag without the payload: the href becomes the text)
  const node = readDragNode(dataTransfer)
  const href = node ? node.href : dataTransfer.getData('text/plain')

  if (!href) {
    return false
  }

  // the scheme filter — the host's dropSchemes
  const separator = href.indexOf('://')

  if (separator < 1 || props.dropSchemes.indexOf(href.slice(0, separator)) === -1) {
    return false
  }

  // the drop point — without one the default insertion would fail
  // the same way
  const coords = view.posAtCoords({ left: event.clientX, top: event.clientY })

  if (!coords) {
    return false
  }

  const text = node && typeof node.label === 'string' && node.label !== '' ? node.label : href

  ed.commands.insertContentAt(coords.pos, {
    type: 'text',
    text: text,
    // the prosemirror json spelling — markFromJSON reads attrs
    marks: [{ type: 'link', attrs: { href: href } }],
  })

  view.focus()

  return true
}
// }}}

// {{{ value sync
/**
 * semantic html comparison — the editor normalizes the content
 * (attribute order, entity encoding), so a plain string compare would
 * see changes that are not there and re-render the editor on every
 * group rebuild
 */
function sameContent(a: string, b: string): boolean {
  if (a === b) {
    return true
  }

  const pa = new DOMParser().parseFromString('<body>' + (a || '') + '</body>', 'text/html').body
  const pb = new DOMParser().parseFromString('<body>' + (b || '') + '</body>', 'text/html').body

  return pa.isEqualNode(pb)
}

// the html the editor last emitted — the echo guard of the watch
let lastEmitted = ''

/**
 * applies an external value to the editor — with one retry: a
 * mismatched transaction can be transient (the view mid-update), a
 * second failure resyncs the field quietly from the editor (the resync
 * emit — no update:modelValue, which would mark the field edited and
 * feed the save loop)
 */
function applyExternal(value: string, isRetry: boolean): void {
  quiet = true

  try {
    editor.value?.commands.setContent(removeTrailingBreaks(value || ''))
  } catch (e) {
    if (!isRetry) {
      setTimeout(() => {
        if (!editor.value) {
          return
        }

        if (sameContent(value, editor.value.getHTML()) || editor.value.isFocused) {
          return
        }

        applyExternal(value, true)
      }, 0)
    } else {
      console.error('depage-forms: richtext content could not be applied', e)

      if (editor.value) {
        emit('resync', editor.value.getHTML())
      }
    }
  } finally {
    Promise.resolve().then(() => {
      quiet = false
    })
  }
}

/**
 * the external value changes (remote refresh, carried edits, rebuilds,
 * the id remap of a save) feed the editor — without emitting back into
 * the field. The value is only applied when it is genuinely the
 * editor's next content:
 *
 * - it is not missing (a null must never clear the editor)
 * - it already matches what the editor holds (the remap, the rebuilds)
 * - it matches the last emit (the echo of the editor's own update —
 *   the host wrote it back)
 * - the editor is focused (the user types ahead of the throttled emit
 *   — a host value at that moment is at most informational, applying
 *   it would clobber the typing; the dom model already carries the
 *   emitted values)
 */
watch(
    () => props.modelValue,
    (value) => {
      if (!editor.value) {
        return
      }

      if (value === null || value === undefined) {
        return
      }

      if (sameContent(value, editor.value.getHTML()) || sameContent(value, lastEmitted)) {
        return
      }

      if (editor.value.isFocused) {
        return
      }

      applyExternal(value, false)
    },
)

watch(
    () => props.disabled,
    (disabled) => {
      if (editor.value) {
        // the second argument suppresses the update event — the
        // editable state is not a content change, and the event
        // would dirty the field and feed the save
        editor.value.setEditable(!disabled, false)
      }
    },
)
// }}}

// the toolbar state follows the editor state (the legacy wires focus,
// blur and selectionUpdate to updateToolbar)
function onEditorState(): void {
  updateActive()
  updateToolbar()
}

// {{{ editor
/**
 * the throttled emission of the editor content into the field — the
 * trailing throttle of the htmlform backend. The quiet flag suppresses
 * the emission while an external change feeds the editor (the value
 * watch, the id remap of a save): those are not edits and must not
 * dirty the field
 */
const emitUpdate = throttle(() => {
  if (quiet || !editor.value) {
    return
  }

  const html = editor.value.getHTML()
  lastEmitted = html
  emit('update:modelValue', html)
}, 300)

/**
 * the editor — useEditor creates it on mount (the extensions are the
 * allowedTags schema, the content the field value with its data-dbid
 * attributes) and destroys it on unmount; EditorContent moves its view
 * into the .textarea-content div
 */
const editor = useEditor({
  extensions: buildTipTapExtensions(props.allowedTags),
  // a protected document renders the field read-only from the start
  // — the editable view prop reads the option, so no setEditable
  // call (and no spurious update event) is needed on mount
  editable: !props.disabled,
  // remove the stray line breaks the php side adds to empty
  // paragraphs — otherwise they would end up as hard breaks in
  // the document
  content: removeTrailingBreaks(props.modelValue || ''),
  editorProps: {
    // pasted content gets the same cleanup as the content the
    // editor is initialized with
    transformPastedHTML: (html: string) => removeTrailingBreaks(html),
    // the host's tree drags land as links (see onDepageDrop) —
    // prosemirror asks this before its own text insertion
    handleDrop: (view, event) => onDepageDrop(view, event),
  },
  onUpdate: () => {
    emitUpdate()
  },
  onFocus: () => {
    focused.value = true
    onEditorState()
  },
  onBlur: () => {
    focused.value = false
    onEditorState()
    // the value of the field is in sync when the editor loses
    // focus — the legacy did the same over the input
    emitUpdate.cancel()

    if (!quiet && editor.value) {
      const html = editor.value.getHTML()
      lastEmitted = html
      emit('update:modelValue', html)
    }
  },
  onSelectionUpdate: onEditorState,
})

/**
 * the api the host remaps the ids of a save with: replaceDbidIds puts
 * the database ids the server stored the created nodes with back into
 * the editor (quietly — the remap is not an edit), getHtml reads the
 * remapped content. Exposed for the host to register (the doc
 * properties store of depage-cms does exactly that).
 */
defineExpose({
  get editor(): Editor | undefined {
    return editor.value
  },

  getHtml(): string {
    return editor.value ? editor.value.getHTML() : ''
  },

  replaceDbidIds(ids: Record<string, string | number>): boolean {
    if (!editor.value) {
      return false
    }

    // the remap is not an edit: the update events of its dispatch
    // are synchronous and must not reach the field — the host
    // syncs the value itself (through the exposed getHtml)
    emitUpdate.cancel()
    quiet = true

    try {
      return applyDbidIds(editor.value, ids)
    } finally {
      Promise.resolve().then(() => {
        quiet = false
      })
    }
  },
})
// }}}

onMounted(() => {
  // the editor is created editable/disabled from the option, so no
  // setEditable call is needed here
  onEditorState()
})

onBeforeUnmount(() => {
  if (hideTimer !== null) {
    clearTimeout(hideTimer)
  }
  toolbarActive = false
  toolbarShown.value = false
  detachToolbarListeners()
  emitUpdate.cancel()

  // the editor itself is destroyed by useEditor
})
</script>
