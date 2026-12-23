<!--
  DpCombobox.vue

  The combobox control of the `skin="combobox"` choice inputs — a text
  input with a dropdown list of the options, chips for the picked ones
  in the multiple mode. DpSingleInput and DpMultipleInput render it
  inside their label in place of the `<select>` of the `skin="select"`;
  the component is internal — the hosts own the field wrapper, the
  label, the validation and the value, the combobox only renders the
  control and emits the picked value(s).

  The interaction follows the SdCombobox of the scriptdock editor
  (the port source): the list opens on focus/click, the search text
  filters the options (case-insensitive substring on the label), the
  keyboard walks the list (arrows, enter, escape, backspace removes the
  last chip), an option is picked with mousedown so the input keeps the
  focus. Clicking outside closes the list.

  The markup is spans and one input — the field wrapper is a `p`, which
  the html spec only allows phrasing content in (the same rule that
  moved the richtext wrapper to a div), and the control sits inside a
  `<label>`, which is phrasing-only as well. The a11y roles carry the
  semantics: the input is a combobox (aria-expanded, aria-controls,
  aria-activedescendant), the list is a listbox, the options are
  options; the optgroup headers are presentation.

  The options are the flat `ListOption` array of
  `helpers/listOptions.ts` — the hosts flatten their `list` prop (the
  optgroup shape becomes the `group` field) before rendering.
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type { ListOption } from '../helpers/listOptions'
import { placeDropdown, type DropdownStyle } from '../helpers/dropdownPosition'

const props = withDefaults(
  defineProps<{
    modelValue?: string | string[] | null
    options?: ListOption[]
    multiple?: boolean
    /** the multiple mode stops accepting options at this count; null is unlimited */
    max?: number | null
    searchable?: boolean
    disabled?: boolean
    placeholder?: string
  }>(),
  {
    modelValue: null,
    options: () => [],
    multiple: false,
    max: null,
    searchable: true,
    disabled: false,
    placeholder: '',
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | string[]): void
}>()

const root = ref<HTMLElement>()
const controlEl = ref<HTMLElement>()
const input = ref<HTMLInputElement>()
const listEl = ref<HTMLElement>()
const open = ref(false)
const query = ref('')
const activeIndex = ref(-1)

// the placement of the teleported list (placeDropdown) plus the font
// copied from the control — the list lives at the body, it does not
// inherit the control's font context through the dom anymore. Set
// before the list renders, so it never flashes unpositioned
type ListStyle = DropdownStyle & Partial<Record<'fontSize' | 'fontFamily' | 'lineHeight', string>>

const listStyle = ref<ListStyle>({
  position: 'fixed',
  left: '0px',
  width: '0px',
  maxHeight: '0px',
  placement: 'below',
})

const uid = useId()
const listId = `dp-combobox-${uid}-list`

/** The picked values — one string or an array, depending on the mode. */
const values = computed<string[]>(() => {
  if (props.multiple) {
    return Array.isArray(props.modelValue) ? props.modelValue : []
  }

  if (props.modelValue === null || props.modelValue === undefined) {
    return []
  }

  if (props.modelValue === '') {
    // the empty value is a real option when the list carries one
    // (the colorscheme "Default") — the field holds it then, its
    // label shows as the gray placeholder below
    return props.options.some((option) => option.value === '') ? [''] : []
  }

  return [props.modelValue as string]
})

/**
 * The empty-value option of the list — the "Default" the field falls
 * back to. It stays a selectable entry (it is the only way back to
 * the default state after a real value is picked); while the field
 * holds it, the input shows its label as a gray placeholder instead
 * of a picked value.
 */
const defaultOption = computed<ListOption | null>(() => props.options.find((option) => option.value === '') ?? null)

const showingDefault = computed(
  () => !props.multiple && props.modelValue === '' && defaultOption.value !== null,
)

const selectedOptions = computed<ListOption[]>(() =>
  values.value.map(
    (value) =>
      props.options.find((option) => option.value === value) ?? {
        value,
        label: String(value),
      },
  ),
)

const atMax = computed(
  () => props.multiple && props.max !== null && props.max !== undefined && props.max > 0 && values.value.length >= props.max,
)

/**
 * The dropdown options — filtered by the search text, and (multiple
 * mode) without the already picked ones, which the chips carry. The
 * group headers are rendered from the `group` field, they are no
 * options and take no part in the keyboard navigation.
 */
const filteredOptions = computed<ListOption[]>(() => {
  const search = props.searchable ? query.value.trim().toLowerCase() : ''

  return props.options.filter((option) => {
    if (props.multiple && values.value.includes(option.value)) {
      return false
    }

    return !search || option.label.toLowerCase().includes(search)
  })
})

const activeOption = computed<ListOption | null>(() => filteredOptions.value[activeIndex.value] ?? null)

/** What the input shows: the search text while open, otherwise the value. */
const displayValue = computed(() => {
  if (props.multiple) {
    return query.value
  }

  if (props.searchable && open.value) {
    return query.value
  }

  // the default (the empty value) shows as the gray placeholder, not
  // as the text of the input
  if (showingDefault.value) {
    return ''
  }

  return selectedOptions.value[0]?.label ?? ''
})

const inputPlaceholder = computed(() => {
  if (atMax.value) {
    return ''
  }

  if (props.multiple) {
    return props.placeholder
  }

  if (props.searchable && open.value) {
    return selectedOptions.value[0]?.label || 'Search…'
  }

  if (showingDefault.value) {
    return defaultOption.value?.label ?? props.placeholder
  }

  return props.placeholder
})

function optionId(index: number): string {
  return `${listId}-option-${index}`
}

/** The group header above an option — the first option of its group. */
function showsGroupHeader(index: number): boolean {
  const option = filteredOptions.value[index]

  return Boolean(option?.group) && (index === 0 || filteredOptions.value[index - 1]?.group !== option?.group)
}

function firstEnabledIndex(): number {
  return filteredOptions.value.findIndex((option) => !option.disabled)
}

/**
 * The placement of the list — fixed next to the control (the list
 * teleports to the body, so no scrollable frame clips it). Computed
 * before the list renders and re-computed on scroll/resize, so the
 * open list stays glued to the control while the page or a pane
 * scrolls.
 */
function updatePosition(): void {
  const control = controlEl.value

  if (!control) {
    return
  }

  const rect = control.getBoundingClientRect()
  // the list teleports to the body — it does not inherit the font
  // context of the control's parent through the dom anymore; copying
  // the control's computed font keeps the menu rendering like the
  // fields around it
  const font = window.getComputedStyle(control)

  listStyle.value = {
    ...placeDropdown(
      { top: rect.top, bottom: rect.bottom, left: rect.left, width: rect.width },
      { width: window.innerWidth, height: window.innerHeight },
    ),
    fontSize: font.fontSize,
    fontFamily: font.fontFamily,
    lineHeight: font.lineHeight,
  }
}

function reposition(): void {
  if (open.value) {
    updatePosition()
  }
}

function openList() {
  if (props.disabled || atMax.value) {
    return
  }

  // before the list renders — the first paint is already placed
  updatePosition()
  open.value = true

  if (props.searchable) {
    query.value = ''
  }

  activeIndex.value = firstEnabledIndex()
}

function closeList() {
  open.value = false
  query.value = ''
  activeIndex.value = -1
}

function onControlClick(event: MouseEvent) {
  if (props.disabled) {
    return
  }

  // the chip remove buttons are buttons, not the control
  if ((event.target as HTMLElement).closest('.depage-combobox-remove')) {
    return
  }

  openList()
  input.value?.focus()
}

function onInput(event: Event) {
  if (props.disabled) {
    return
  }

  query.value = (event.target as HTMLInputElement).value

  if (!open.value) {
    updatePosition()
    open.value = true
  }

  activeIndex.value = firstEnabledIndex()
}

/** Moves the active option by `delta`, wrapping, skipping disabled ones. */
function move(delta: number) {
  const options = filteredOptions.value
  const count = options.length

  if (count === 0) {
    activeIndex.value = -1
    return
  }

  let next = activeIndex.value

  for (let step = 0; step < count; step++) {
    next = next < 0 ? (delta > 0 ? 0 : count - 1) : (next + delta + count) % count

    if (!options[next]?.disabled) {
      activeIndex.value = next

      void nextTick(() => {
        document.getElementById(optionId(next))?.scrollIntoView?.({ block: 'nearest' })
      })

      return
    }
  }

  activeIndex.value = -1
}

function select(option: ListOption) {
  if (props.disabled || option.disabled) {
    return
  }

  if (props.multiple) {
    if (values.value.includes(option.value) || atMax.value) {
      return
    }

    emit('update:modelValue', [...values.value, option.value])
    query.value = ''
    activeIndex.value = firstEnabledIndex()
    input.value?.focus()

    return
  }

  emit('update:modelValue', option.value)
  closeList()
  input.value?.focus()
}

function remove(value: string) {
  if (props.disabled) {
    return
  }

  emit(
    'update:modelValue',
    values.value.filter((one) => one !== value),
  )
  input.value?.focus()
}

function removeLast() {
  if (values.value.length === 0) {
    return
  }

  remove(values.value[values.value.length - 1])
}

function onKeydown(event: KeyboardEvent) {
  if (props.disabled) {
    return
  }

  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      if (!open.value) {
        // openList highlights the first enabled option — no extra
        // move, the first press lands on the first option (the
        // SdCombobox original moved past it here)
        openList()
      } else {
        move(1)
      }
      break
    case 'ArrowUp':
      event.preventDefault()
      if (!open.value) {
        openList()
      }
      move(-1)
      break
    case 'Enter':
      event.preventDefault()
      if (activeOption.value) {
        select(activeOption.value)
      } else if (filteredOptions.value.length === 1) {
        select(filteredOptions.value[0])
      }
      break
    case 'Escape':
      event.preventDefault()
      closeList()
      break
    case 'Backspace':
      if (props.multiple && query.value === '') {
        event.preventDefault()
        removeLast()
      }
      break
    case 'Tab':
      closeList()
      break
  }
}

// the click-outside close of the SdCombobox's `onClickOutside` — the
// library stays dependency-free (vueuse is not a dep here). The list
// teleports to the body — a click in it is no outside click.
function onDocumentClick(event: MouseEvent) {
  if (!root.value) {
    return
  }

  const target = event.target as Node

  if (root.value.contains(target)) {
    return
  }

  if (listEl.value && listEl.value.contains(target)) {
    return
  }

  closeList()
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  // scroll events do not bubble — the capture phase catches the
  // scrolls of every frame (the doc properties pane, a dialog body),
  // so the open list stays glued to the control
  document.addEventListener('scroll', reposition, true)
  window.addEventListener('resize', reposition)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('scroll', reposition, true)
  window.removeEventListener('resize', reposition)
})

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) {
      closeList()
    }
  },
)

watch(filteredOptions, (options) => {
  if (activeIndex.value >= options.length) {
    activeIndex.value = options.length - 1
  }
})

watch(atMax, (max) => {
  if (max) {
    closeList()
  }
})
</script>

<template>
  <span
    ref="root"
    class="depage-combobox"
    :class="{ open, disabled, multiple, 'open-below': open && listStyle.placement === 'below', 'open-above': open && listStyle.placement === 'above' }"
  >
    <span
      ref="controlEl"
      class="depage-combobox-control"
      @click="onControlClick"
    >
      <span
        v-if="multiple"
        class="depage-combobox-chips"
      >
        <span
          v-for="option in selectedOptions"
          :key="option.value"
          class="depage-combobox-chip"
        >
          {{ option.label }}
          <!-- the remove control is a span, not a button: a button
               inside the field label is labelable, and the label
               activation of any click in the label forwards to the
               first labelable descendant — which would be this
               button, removing the chip on every control click (the
               tom-select the php library used had the same div) -->
          <span
            role="button"
            tabindex="0"
            class="depage-combobox-remove"
            :aria-label="'Remove ' + option.label"
            :aria-disabled="disabled || undefined"
            @click.stop="remove(option.value)"
            @keydown.enter.prevent="remove(option.value)"
            @keydown.space.prevent="remove(option.value)"
          >×</span>
        </span>
      </span>

      <input
        ref="input"
        :value="displayValue"
        type="text"
        class="depage-combobox-search"
        role="combobox"
        :readonly="!searchable"
        :disabled="disabled || atMax"
        :placeholder="inputPlaceholder"
        :aria-expanded="open"
        :aria-controls="listId"
        aria-haspopup="listbox"
        :aria-autocomplete="searchable ? 'list' : undefined"
        :aria-activedescendant="activeIndex >= 0 ? optionId(activeIndex) : undefined"
        @focus="openList"
        @input="onInput"
        @keydown="onKeydown"
      />

      <span
        class="depage-combobox-arrow"
        aria-hidden="true"
      >▾</span>
    </span>
  </span>

  <!-- the list teleports to the body and positions itself fixed next
       to the control (placeDropdown) — no scrollable frame clips it,
       and it stays glued while the page or a pane scrolls -->
  <Teleport to="body">
    <span
      v-if="open"
      ref="listEl"
      :id="listId"
      class="depage-combobox-options"
      :style="listStyle"
      role="listbox"
    >
      <template
        v-for="(option, index) in filteredOptions"
        :key="option.value"
      >
        <span
          v-if="showsGroupHeader(index)"
          class="depage-combobox-group"
          role="presentation"
        >{{ option.group }}</span>
        <span
          :id="optionId(index)"
          class="depage-combobox-option"
          :class="{ active: index === activeIndex, disabled: option.disabled }"
          role="option"
          :aria-selected="index === activeIndex"
          :aria-disabled="option.disabled || undefined"
          @mousedown.prevent="select(option)"
          @mouseenter="activeIndex = index"
        >{{ option.label }}</span>
      </template>

      <span
        v-if="filteredOptions.length === 0"
        class="depage-combobox-empty"
        role="presentation"
      >No matching options.</span>
    </span>
  </Teleport>
</template>
