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
}
