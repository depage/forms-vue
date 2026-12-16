/*
 * @depage/forms-vue/richtext
 *
 * The richtext entry of the library — DpRichtext (tiptap) plus the
 * schema helpers. Separate from the main entry on purpose: the tiptap
 * bundle stays out of it, so hosts that never show a richtext field
 * never load tiptap. depage-cms loads this entry through an async
 * component — the bundle lands in the chunk of the first richtext
 * field, like the backend of the legacy htmlform form did.
 *
 * The peer dependencies (vue, the @tiptap packages, linkifyjs) are
 * resolved from the host application — single instances, the host's
 * versions.
 */

export { default as DpRichtext } from '../components/DpRichtext.vue'
export type { DpRichtextProps, DpRichtextLinkRequest } from './types'

export {
    applyDbidIds,
    buildTipTapExtensions,
    removeTrailingBreaks,
    splitTag,
    throttle,
} from './schema'
export type { SplitTag, ThrottledFunction } from './schema'
