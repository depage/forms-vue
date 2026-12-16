/*
 * richtext/schema.ts
 *
 * The tiptap richtext backend of the DpRichtext component — a port of
 * the tiptap backend of the @depage/htmlform editor (the vendor module
 * the legacy form runs on).
 *
 * The contract with the depage xml model (saveNodes, content-mode
 * entries):
 *
 * - the stored content of a richtext node carries db:id attributes on
 *   its elements; the editor works on html with the same ids as
 *   data-dbid attributes — the host converts them at the value
 *   boundary, the editor keeps them through its schema
 * - the nodes and marks the editor creates (and pasted or duplicated
 *   blocks) get negative placeholder ids, so the server can tell them
 *   apart from the stored nodes; the save stores them with new
 *   database ids and reports the mapping — applyDbidIds() puts the
 *   database ids back into the editor, so the next save matches the
 *   nodes by their id instead of storing them again
 * - the allowedTags list is the schema: only the listed tags exist in
 *   the document (tiptap drops everything else)
 *
 * The tiptap modules are imported statically — the entry that pulls
 * this in (@depage/forms-vue/richtext) is the async-loaded subpath, so
 * the tiptap bundle lands in that chunk and loads with the first
 * richtext field.
 */

import { Extension, Mark, mergeAttributes } from '@tiptap/core'
import type { Editor, Extensions } from '@tiptap/core'
import Paragraph from '@tiptap/extension-paragraph'
import Heading from '@tiptap/extension-heading'
import { StarterKit } from '@tiptap/starter-kit'
import { Link, isAllowedUri } from '@tiptap/extension-link'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import Blockquote from '@tiptap/extension-blockquote'
import { Plugin, TextSelection } from '@tiptap/pm/state'
import type { EditorState, Transaction } from '@tiptap/pm/state'
import type { Mark as ProseMirrorMark, Node as ProseMirrorNode } from '@tiptap/pm/model'
import { registerCustomProtocol } from 'linkifyjs'

// {{{ depage protocols
// autolink uses linkifyjs, which only accepts custom schemes before
// it initializes itself — the registration runs when the richtext
// entry loads, i.e. with the first richtext field, before any editor
// exists
for (const scheme of ['pageref', 'libref', 'footnote']) {
    registerCustomProtocol(scheme)
}
// }}}

// {{{ dbid placeholders
/**
 * counter for the placeholder ids of the nodes the editor creates —
 * global (not per editor): one save request carries the content of all
 * richtext fields and the placeholders have to be unique within it, so
 * the mapping the server returns is unambiguous
 */
let dbidPlaceholderCounter = 0

/**
 * the next placeholder id — a string, like the ids the editor reads
 * from the markup
 */
function nextDbidPlaceholder(): string {
    dbidPlaceholderCounter -= 1

    return String(dbidPlaceholderCounter)
}
// }}}

// {{{ splitTag()
export interface SplitTag {
    tag: string
    className?: string
    attributes: Record<string, string>
}

/**
 * splits a tag-string like "h1.classname" into tag, className and
 * attributes (the allowedTags entries)
 */
export function splitTag(tag: string): SplitTag {
    const result = /([a-zA-Z0-9]*)(\.(.*))?/.exec(tag) as RegExpExecArray

    const attributes: Record<string, string> = {}

    if (typeof result[3] !== 'undefined') {
        attributes.class = result[3]
    }

    return {
        tag: result[1],
        className: result[3],
        attributes,
    }
}
// }}}

// {{{ removeTrailingBreaks()
/**
 * removes the <br> elements at the end of a block element — the php
 * side adds a <br> to every empty paragraph and the editor added one
 * for every soft line break; proseMirror renders the line break of an
 * empty paragraph itself and would read the trailing <br> as a hard
 * break the text is typed after. Only trailing breaks go — a <br>
 * inside a paragraph is a soft line break and stays.
 */
export function removeTrailingBreaks(html: string): string
export function removeTrailingBreaks(html: string | null | undefined): string | null | undefined
export function removeTrailingBreaks(html: string | null | undefined): string | null | undefined {
    if (!html) return html

    // use the same parsing context as tiptap does, so the content is
    // not changed in any other way than by removing the breaks
    const body = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html').body as HTMLElement

    const stripBreaks = (node: HTMLElement): void => {
        for (;;) {
            let last: Element | null = null

            for (let child = node.lastChild; child; child = child.previousSibling) {
                if (child.nodeType === 1) {
                    // the last element child
                    last = child as Element
                    break
                }
                if (child.nodeType === 3 && (child as CharacterData).data.trim() === '') {
                    // ignore whitespace between the elements
                    continue
                }
                // there is text content after the breaks — keep them
                return
            }

            if (!last || last.nodeName !== 'BR') return

            node.removeChild(last)
        }
    }

    const elements = body.querySelectorAll('*')

    for (let i = 0; i < elements.length; i++) {
        stripBreaks(elements[i] as HTMLElement)
    }
    stripBreaks(body)

    return body.innerHTML
}
// }}}

// {{{ dbid carriers
interface DbidCarrierBase {
    dbid: unknown
}

interface DbidNodeCarrier extends DbidCarrierBase {
    kind: 'node'
    pos: number
    node: ProseMirrorNode
}

interface DbidMarkCarrier extends DbidCarrierBase {
    kind: 'mark'
    from: number
    to: number
    mark: ProseMirrorMark
}

type DbidCarrier = DbidNodeCarrier | DbidMarkCarrier

interface OpenRange {
    key: string
    from: number
    to: number
    mark: ProseMirrorMark
}

/**
 * key of a mark, to tell the marks of a document apart
 */
function dbidKey(mark: ProseMirrorMark, withoutDbid = false): string {
    const attrs: Record<string, unknown> = { ...mark.attrs }

    if (withoutDbid) {
        delete attrs.dbid
    }

    return mark.type.name + '|' + JSON.stringify(attrs)
}

/**
 * collects the nodes and the mark ranges of a document that carry a
 * dbid — a mark can span several nodes; the server stores every
 * rendered element as a node of its own, so every range of a mark
 * needs a dbid of its own. The carriers come in document order.
 */
function collectDbidCarriers(doc: ProseMirrorNode): DbidCarrier[] {
    const carriers: DbidCarrier[] = []
    const ranges: OpenRange[] = []
    const openRanges = new Map<string, OpenRange>()

    doc.descendants((node, pos) => {
        if (!node.isText) {
            carriers.push({
                kind: 'node',
                pos,
                node,
                dbid: node.attrs.dbid,
            })
        }

        const to = pos + node.nodeSize

        node.marks.forEach((mark) => {
            const key = dbidKey(mark)
            const current = openRanges.get(key)

            if (current && current.to === pos) {
                // the mark continues in this node
                current.to = to
            } else {
                const range: OpenRange = { key, from: pos, to, mark }
                ranges.push(range)
                openRanges.set(key, range)
            }
        })

        return true
    })

    ranges.forEach((range) => {
        carriers.push({
            kind: 'mark',
            from: range.from,
            to: range.to,
            mark: range.mark,
            dbid: range.mark.attrs.dbid,
        })
    })

    carriers.sort((a, b) => {
        const aPos = a.kind === 'node' ? a.pos : a.from
        const bPos = b.kind === 'node' ? b.pos : b.from

        return aPos - bPos
    })

    return carriers
}

/**
 * sets the dbid of a node or of a mark range in a transaction
 */
function setCarrierDbid(tr: Transaction, carrier: DbidCarrier, dbid: string): void {
    if (carrier.kind === 'node') {
        tr.setNodeMarkup(
            carrier.pos,
            undefined,
            Object.assign({}, carrier.node.attrs, { dbid }),
        )
    } else {
        // a mark can not be changed in place, it has to be removed and
        // added again with the new attributes
        tr.removeMark(carrier.from, carrier.to, carrier.mark)
        tr.addMark(
            carrier.from,
            carrier.to,
            carrier.mark.type.create(Object.assign({}, carrier.mark.attrs, { dbid })),
        )
    }
}

/**
 * gives the nodes and marks without a usable dbid a placeholder id —
 * the nodes the editor creates (and the nodes of a pasted or
 * duplicated block, which carry the id of the block they were copied
 * from) get a negative placeholder id; the server stores them with a
 * new database id and reports the mapping. Returns null when every
 * carrier already has a unique dbid.
 */
function assignDbidPlaceholders(state: EditorState): Transaction | null {
    const carriers = collectDbidCarriers(state.doc)
    const used = new Set<string>()
    const changes: DbidCarrier[] = []

    for (const carrier of carriers) {
        const dbid = carrier.dbid

        if (carrier.kind === 'node' && !('dbid' in carrier.node.attrs)) {
            // the node type does not know the attribute
            continue
        }
        if (carrier.kind === 'mark' && !('dbid' in carrier.mark.attrs)) {
            continue
        }

        if (dbid === null || dbid === undefined || dbid === '' || used.has(String(dbid))) {
            changes.push(carrier)
        } else {
            used.add(String(dbid))
        }
    }

    if (changes.length === 0) {
        return null
    }

    const tr = state.tr

    for (const carrier of changes) {
        setCarrierDbid(tr, carrier, nextDbidPlaceholder())
    }

    return tr
}
// }}}

// {{{ applyDbidIds()
/**
 * replaces the placeholder ids of the document with the database ids
 * the server stored the created nodes with. Returns whether the
 * document changed.
 */
export function applyDbidIds(editor: Editor, ids: Record<string, string | number> | null | undefined): boolean {
    const map = new Map<string, string>()

    Object.keys(ids || {}).forEach((placeholder) => {
        map.set(String(placeholder), String((ids as Record<string, string | number>)[placeholder]))
    })

    if (map.size === 0) {
        return false
    }

    const carriers = collectDbidCarriers(editor.state.doc)
    const changes: DbidCarrier[] = []

    for (const carrier of carriers) {
        if (carrier.dbid === null || carrier.dbid === undefined || carrier.dbid === '') {
            continue
        }

        if (map.has(String(carrier.dbid))) {
            changes.push(carrier)
        }
    }

    if (changes.length === 0) {
        return false
    }

    const tr = editor.state.tr

    for (const carrier of changes) {
        setCarrierDbid(tr, carrier, map.get(String(carrier.dbid)) as string)
    }

    editor.view.dispatch(tr)

    return true
}
// }}}

// {{{ buildTipTapExtensions()
/**
 * builds the tiptap extension list from the allowedTags list — with
 * tiptap the allowedTags list is not a filter but the schema: only
 * what is registered here can exist in the document. Tags are mapped
 * onto the corresponding extensions, "tag.class" entries keep their
 * class through generic class-attributes.
 *
 * (ported from the tiptap backend of @depage/htmlform)
 */
export function buildTipTapExtensions(allowedTags?: string[] | null): Extensions {
    const tags = new Set<string>()

    for (const entry of allowedTags || []) {
        tags.add(splitTag(entry).tag)
    }

    const headingLevels = ([1, 2, 3, 4, 5, 6] as const).filter((level) => tags.has('h' + level))

    const classAttribute = {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('class'),
        renderHTML: (attributes: Record<string, unknown>) => (attributes.class ? { class: attributes.class } : {}),
    }

    // depage-xmldb stores a database id in every element of the
    // richtext content — as data-dbid in the html; xmldb's
    // saveNodePatch() needs those ids to only save the parts of the
    // tree that actually changed, so they must survive the schema
    // roundtrip on every node and mark
    const dbidAttribute = {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-dbid'),
        renderHTML: (attributes: Record<string, unknown>) => (attributes.dbid ? { 'data-dbid': attributes.dbid } : {}),
        // a block created by splitting another one is a new node and
        // must get a new id when saving
        keepOnSplit: false,
    }

    // tiptap's configure() takes false or option objects — the boolean
    // of the legacy map becomes {} (defaults) / false
    const on = (enabled: boolean): Record<string, unknown> | false => (enabled ? {} : false)

    const extensions: Extensions = [
        // the dbid attributes only make sense when the content comes
        // from depage-xmldb — the doc properties content always does
        Extension.create({
            name: 'depageDbid',

            // adds the dbid attribute to all node and mark types at
            // once, so it does not have to be repeated for every
            // extension
            addGlobalAttributes() {
                return [{
                    types: '*',
                    attributes: {
                        dbid: dbidAttribute,
                    },
                }]
            },

            // the nodes the editor creates get a placeholder id, so
            // that the server can tell them apart from the stored
            // nodes and report the database ids they were stored with
            addProseMirrorPlugins() {
                return [
                    new Plugin({
                        appendTransaction: (transactions, _oldState, newState) => {
                            if (!transactions.some((tr) => tr.docChanged)) {
                                return null
                            }

                            return assignDbidPlaceholders(newState)
                        },
                    }),
                ]
            },
        }),
        StarterKit.configure({
            // replaced by the extended versions below, so that class
            // attributes survive the roundtrip
            paragraph: false,
            heading: false,
            // the link mark is configured separately below
            link: false,
            bold: on(tags.has('b') || tags.has('strong')),
            italic: on(tags.has('i') || tags.has('em')),
            strike: on(tags.has('s')),
            underline: on(tags.has('u')),
            bulletList: on(tags.has('ul')),
            orderedList: on(tags.has('ol')),
            listItem: on(tags.has('ul') || tags.has('ol')),
            hardBreak: on(tags.has('br')),
            blockquote: false,
            code: false,
            codeBlock: false,
            horizontalRule: false,
        }),
        Paragraph.extend({
            addAttributes() {
                return Object.assign({}, this.parent?.(), { class: classAttribute })
            },
        }),
    ]

    if (headingLevels.length > 0) {
        extensions.push(Heading.extend({
            addAttributes() {
                return Object.assign({}, this.parent?.(), { class: classAttribute })
            },
        }).configure({
            levels: headingLevels,
        }))
    }

    if (tags.has('blockquote') && Blockquote) {
        extensions.push(Blockquote.extend({
            addAttributes() {
                return Object.assign({}, this.parent?.(), { class: classAttribute })
            },
        }))
    }

    if (tags.has('small')) {
        extensions.push(Mark.create({
            name: 'small',

            parseHTML() {
                return [{ tag: 'small' }]
            },

            renderHTML() {
                return ['small', 0]
            },
        }))
    }

    if (tags.has('sub')) {
        extensions.push(Subscript)
    }
    if (tags.has('sup')) {
        extensions.push(Superscript)
    }

    if (tags.has('a')) {
        extensions.push(Link.extend({
            addAttributes() {
                // dbid (data-dbid) comes from the global depageDbid
                // extension
                return Object.assign({}, this.parent?.(), {
                    class: classAttribute,
                })
            },
        }).configure({
            // keep the host dialog in charge of opening links
            openOnClick: false,
            autolink: true,
            linkOnPaste: true,
            // the depage-internal schemes are registered once with
            // linkifyjs above; not passing them here keeps the
            // extension from re-registering them per editor
            protocols: [],
            // …but parse-time validation must still accept them: the
            // default check only allows the standard schemes
            isAllowedUri: (url: string) => !!isAllowedUri(url, ['pageref', 'libref', 'footnote']),
        }))
    }

    if (tags.has('table')) {
        extensions.push(Table.extend({
            // render plain <table><tbody>…</tbody></table> markup
            // without the colgroups and inline widths that the
            // default adds, so the saved html stays compatible with
            // depage's stylesheets and xslt templates
            renderHTML({ HTMLAttributes }) {
                return [
                    'table',
                    mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
                    ['tbody', 0],
                ]
            },
        }).configure({
            // no TableView / tableWrapper div — keep depage's DOM structure
            View: null,
            resizable: false,
        }))
        extensions.push(TableRow)
        extensions.push(TableCell)
        extensions.push(TableHeader)

        // {{{ Tab navigation between cells
        // selects the content of the next/previous cell, so that typing
        // replaces it — the same behaviour as the squire implementation
        extensions.push(Extension.create({
            name: 'depageTabCellNavigation',

            addKeyboardShortcuts() {
                const selectCell = (forward: boolean): boolean => {
                    const editor = this.editor
                    const state = editor.state
                    const $from = state.selection.$from

                    const cells: { pos: number, size: number }[] = []
                    let current = -1

                    state.doc.descendants((node, pos) => {
                        if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') {
                            if (pos < $from.pos && $from.pos < pos + node.nodeSize) {
                                current = cells.length
                            }

                            cells.push({
                                pos,
                                size: node.nodeSize,
                            })
                        }
                    })

                    if (current === -1) return false

                    const index = current + (forward ? 1 : -1)

                    if (index < 0 || index >= cells.length) return false

                    const cell = cells[index]
                    const selection = TextSelection.create(state.doc, cell.pos + 1, cell.pos + cell.size - 1)

                    editor.view.dispatch(state.tr.setSelection(selection).scrollIntoView())

                    return true
                }

                return {
                    Tab: () => selectCell(true),
                    'Shift-Tab': () => selectCell(false),
                }
            },
        }))
        // }}}
    }

    return extensions
}
// }}}

// {{{ throttle()
export interface ThrottledFunction<T extends (...args: any[]) => void> {
    (...args: Parameters<T>): void
    cancel(): void
}

/**
 * the trailing-throttle of the htmlform update handler — leading and
 * trailing call, with a cancel for the id remapping
 */
export function throttle<T extends (...args: any[]) => void>(fn: T, wait: number): ThrottledFunction<T> {
    let timer: ReturnType<typeof setTimeout> | null = null
    let lastArgs: Parameters<T> | null = null

    const call = (): void => {
        timer = null
        const pending = lastArgs
        lastArgs = null
        if (pending) {
            fn.apply(null, pending)
        }
    }

    const throttled = ((...args: Parameters<T>): void => {
        lastArgs = args

        if (timer !== null) {
            return
        }

        // the leading call
        fn.apply(null, args)
        lastArgs = null

        timer = setTimeout(function () {
            // calls during the wait get one trailing call
            if (lastArgs !== null) {
                call()
            } else {
                timer = null
            }
        }, wait)
    }) as ThrottledFunction<T>

    throttled.cancel = function (): void {
        if (timer !== null) {
            clearTimeout(timer)
            timer = null
        }
        lastArgs = null
    }

    return throttled
}
// }}}
