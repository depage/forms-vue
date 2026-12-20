/*
 * richtext/types.ts
 *
 * The types of the DpRichtext component. In a plain module and not in
 * the SFC, because the *.vue shim of the library only declares the
 * default export — the richtext entry re-exports these for the hosts.
 */

export interface DpRichtextLinkRequest {
  /** the current href ("" when the selection holds no link) */
  href: string
  /** the anchor point in page coordinates — the selection center */
  x: number
  y: number
  /** resolve with the new href ("" removes the link) or null to cancel */
  resolve: (href: string | null) => void
}

export interface DpRichtextProps {
  name?: string
  /** the html fragment (data-dbid attributes) */
  modelValue?: string
  label?: string
  labelHtml?: string
  lang?: string
  disabled?: boolean
  /** the editor schema — the allowedTags of the legacy option */
  allowedTags?: string[]
  /** the table fields unwrap the tbody of the html — the host converts, the editor only sees markup */
  table?: boolean
  /** the host link dialogue — without it the browser prompt stands in */
  linkEditor?: (request: DpRichtextLinkRequest) => void
  /**
   * the drag & drop schemes the editor accepts as link drops — a tree
   * node drag whose href starts with "scheme://" lands as a link with
   * the dragged label as the text (the href itself when the payload
   * carries none). The default accepts the depage protocols
   * ("pageref", "libref"); an empty list switches the drop off — the
   * browser default takes over. The schema decides the rest: a field
   * whose allowedTags lack the "a" cannot hold a link, its drops keep
   * the default.
   */
  dropSchemes?: string[]
}
