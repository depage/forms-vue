<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue'
import { useDpForm } from '../composables/useDpFormContext'
import { useDpIcons } from '../composables/useDpIcons'
import { htmlEscape } from '../helpers/util'
import { flattenListOptions, type ListOption } from '../helpers/listOptions'
import DpCombobox from './DpCombobox.vue'

export interface DpSingleInputProps {
  name: string
  modelValue?: string | null
  formName?: string
  list?: Record<string, string | Record<string, string>> | string[]
  /**
   * The rendering of the choice: radio buttons (the default), a
   * native select or a combobox (searchable dropdown, chips in the
   * multiple skin of DpMultipleInput). The value and the validation
   * are the same for all three.
   */
  skin?: 'radio' | 'select' | 'combobox'
  label?: string
  labelHtml?: string
  title?: string
  lang?: string
  defaultValue?: string
  marker?: string
  required?: boolean
  readonly?: boolean
  disabled?: boolean
  errorMessage?: string
  helpMessage?: string
  helpMessageHtml?: string
  dataAttr?: Record<string, string>
  externalError?: string
  /**
   * Per-option icons: option key → icon name. The name is resolved in the
   * host-provided icon registry (`useDpIcons`); an unknown name — or no
   * registry — renders no icon. Rendered inline in each radio label, so
   * the icon takes its color from the css `color` property.
   */
  icons?: Record<string, string>
}

const props = withDefaults(defineProps<DpSingleInputProps>(), {
  modelValue: undefined,
  formName: '',
  list: () => ({}),
  skin: 'radio',
  label: undefined,
  labelHtml: '',
  title: '',
  lang: '',
  defaultValue: '',
  marker: '*',
  required: false,
  readonly: false,
  disabled: false,
  errorMessage: 'Please choose an option',
  helpMessage: '',
  helpMessageHtml: '',
  dataAttr: () => ({}),
  externalError: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const form = useDpForm()
const dpIcons = useDpIcons()
const internalValue = ref<string | null>(props.modelValue ?? null)
const touched = ref(false)

watch(() => props.modelValue, (v) => { internalValue.value = v ?? null })

const effectiveValue = computed(() =>
  internalValue.value !== null ? internalValue.value : props.defaultValue ?? '',
)

function validate(): boolean {
  const value = effectiveValue.value
  if (value === '') return !props.required
  return listContains(props.list, value)
}

/** Recursively checks whether `value` exists as a selectable option key. */
function listContains(list: DpSingleInputProps['list'], value: string): boolean {
  if (Array.isArray(list)) {
    return list.some((option, idx) => String(idx) === value)
  }
  for (const [key, option] of Object.entries(list ?? {})) {
    if (option && typeof option === 'object') {
      if (listContains(option as DpSingleInputProps['list'], value)) return true
    } else if (String(key) === String(value)) {
      return true
    }
  }
  return false
}

if (form) {
  form.register({
    name: props.name,
    touch: () => { touched.value = true },
    validate,
    getValue: () => (effectiveValue.value === '' ? null : effectiveValue.value),
    getLabel: () => props.label ?? props.name,
    setValue: (v: unknown) => { internalValue.value = v as string },
    isDisabled: () => props.disabled,
  })
}

function onPick(value: string) {
  touched.value = true
  internalValue.value = value
  emit('update:modelValue', value)
}

// the combobox skin — the flat option list of the field's `list`
// (optgroup shape becomes the group field), the pick goes through the
// same onPick as the radio and the select
const comboboxOptions = computed<ListOption[]>(() => flattenListOptions(props.list))

function onComboboxPick(value: string | string[]) {
  // the single mode of the combobox emits one string — the array
  // branch is unreachable, the cast keeps the shared emit type honest
  onPick(typeof value === 'string' ? value : '')
}

const errorVisible = computed(
  () => touched.value && !validate() && Boolean(props.errorMessage),
)
const resolvedFormName = computed(() => form?.formName ?? props.formName)
const formId = computed(() =>
  resolvedFormName.value ? `${resolvedFormName.value}-${props.name}` : undefined,
)
const labelHtml = computed(() => props.labelHtml || htmlEscape(props.label ?? props.name))
const markerHtml = computed(() => (props.required ? ` <em>${htmlEscape(props.marker)}</em>` : ''))

const classes = computed(() => {
  let c = 'input-single'
  if (props.required) c += ' required'
  if (props.disabled) c += ' disabled'
  if (props.readonly) c += ' readonly'
  if (touched.value && !validate()) c += ' error'
  c += ' skin-' + htmlEscape(props.skin)
  return c.trim()
})

const entries = computed(() => Object.entries(props.list))

/**
 * The icon component of an option, or `undefined` without one — the
 * option's icon name resolved in the host-provided registry. Rendered
 * inline in the label, so css colors it (currentColor).
 */
function iconFor(key: string): Component | undefined {
  const name = props.icons?.[key]
  return name !== undefined ? dpIcons?.[name] : undefined
}

// Recursively render <option>/<optgroup> elements, supporting nested lists
// (optgroups) and both associative and array (index-as-value) lists.
function renderList(list: Record<string, string | Record<string, string>>, value: string): string {
  let html = ''
  for (const [key, option] of Object.entries(list)) {
    if (option && typeof option === 'object') {
      html += `<optgroup label="${htmlEscape(key)}">${renderList(option as Record<string, string>, value)}</optgroup>`
    } else {
      const selected = String(key) === String(value) ? ' selected' : ''
      html += `<option value="${htmlEscape(key)}"${selected}>${htmlEscape(option as string)}</option>`
    }
  }
  return html
}
const selectHtml = computed(() =>
  renderList(normalizeList(props.list), effectiveValue.value),
)

// Normalize an array list to an object keyed by index (matches PHP behaviour
// for non-associative lists).
function normalizeList(
  list: DpSingleInputProps['list'],
): Record<string, string | Record<string, string>> {
  if (Array.isArray(list)) {
    return Object.fromEntries(list.map((option, idx) => [String(idx), option]))
  }
  return list ?? {}
}
</script>

<template>
  <p :id="formId" :class="classes" :title="title || undefined" :lang="lang || undefined" v-bind="$attrs">
    <template v-if="skin === 'select'">
      <label>
        <span class="depage-label" v-html="`${labelHtml}${markerHtml}`" />
        <span class="select-wrapper">
          <select
            :name="name"
            :required="required || undefined"
            :disabled="disabled || undefined"
            @change="onPick(($event.target as HTMLSelectElement).value)"
            v-html="selectHtml"
          ></select>
        </span>
      </label>
    </template>
    <template v-else-if="skin === 'combobox'">
      <label>
        <span class="depage-label" v-html="`${labelHtml}${markerHtml}`" />
        <DpCombobox
          :model-value="effectiveValue"
          :options="comboboxOptions"
          :disabled="disabled"
          @update:model-value="onComboboxPick"
        />
      </label>
    </template>
    <template v-else>
      <span class="depage-label" v-html="`${labelHtml}${markerHtml}`" />
      <span>
        <span v-for="[key, option] in entries" :key="key">
          <label :class="'input-single-option-' + String(key).replace(/ /g, '-')" :title="typeof option === 'string' ? option : undefined">
            <input
              type="radio"
              :name="name"
              :value="key"
              :checked="String(key) === String(effectiveValue)"
              :required="required || undefined"
              :disabled="disabled || undefined"
              @change="onPick(key)"
            />
            <span><component :is="iconFor(key)" v-if="iconFor(key)" class="input-single-icon" />{{ option }}</span>
          </label>
        </span>
      </span>
    </template>
    <span v-if="errorVisible || externalError" class="errormessage">{{ externalError || errorMessage }}</span>
    <span v-if="helpMessage" class="helpMessage">{{ helpMessage }}</span>
    <span v-else-if="helpMessageHtml" class="helpMessage" v-html="helpMessageHtml" />
  </p>
</template>
