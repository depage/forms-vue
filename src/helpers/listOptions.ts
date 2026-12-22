/**
 * Option flattening for the combobox skin of the choice inputs.
 *
 * The `list` prop of DpSingleInput/DpMultipleInput is an option map
 * (key → label), a plain array (index as key, like the php library), or
 * nested maps (the optgroups). The combobox renders one flat list, so
 * the nested shape is flattened here — an option of a nested map
 * carries its optgroup label, the dropdown renders the group headers.
 */

/** One flattened option — `group` is the optgroup label, if any. */
export interface ListOption {
  value: string
  label: string
  group?: string
  disabled?: boolean
}

/**
 * Flattens a depage option list into the flat array the combobox
 * renders. Array lists are keyed by their index (the php behaviour —
 * the value of an option is the key, the label its text); nested maps
 * become optgroups whose label is the map key. The map type is the
 * index-signature form (lazy) — the `Record<string, …>` alias of the
 * choice inputs nests two levels, the flatten goes as deep as the list.
 */
export type OptionMap = { [key: string]: string | OptionMap }

export function flattenListOptions(
  list: OptionMap | string[] | null | undefined,
  group?: string,
): ListOption[] {
  const options: ListOption[] = []

  const entries: Array<[string, string | OptionMap]> = Array.isArray(list)
    ? list.map((option, idx) => [String(idx), option] as [string, string | OptionMap])
    : Object.entries(list ?? {})

  for (const [key, option] of entries) {
    if (option !== null && typeof option === 'object') {
      options.push(...flattenListOptions(option as OptionMap, key))
    } else {
      options.push({ value: key, label: String(option), group })
    }
  }

  return options
}
