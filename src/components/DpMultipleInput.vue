<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDpForm } from '../composables/useDpFormContext'
import { htmlEscape } from '../helpers/util'
import { flattenListOptions, type ListOption } from '../helpers/listOptions'
import DpCombobox from './DpCombobox.vue'

export interface DpMultipleInputProps {
  name: string
  modelValue?: string[] | null
  formName?: string
  list?: Record<string, string | Record<string, string>> | string[]
  /**
   * The rendering of the choice: checkboxes (the default), a native
   * multiple select or a combobox (searchable dropdown, chips for the
   * picked options). The value and the validation are the same for all
   * three.
   */
  skin?: 'checkbox' | 'select' | 'combobox'
  maxItems?: number | null
  label?: string
  labelHtml?: string
  title?: string
  lang?: string
  defaultValue?: string[]
  marker?: string
  required?: boolean
  disabled?: boolean
  errorMessage?: string
  helpMessage?: string
  helpMessageHtml?: string
  dataAttr?: Record<string, string>
  externalError?: string
}

const props = withDefaults(defineProps<DpMultipleInputProps>(), {
  modelValue: undefined,
  formName: '',
  list: () => ({}),
  skin: 'checkbox',
  maxItems: null,
  label: undefined,
  labelHtml: '',
  title: '',
  lang: '',
  defaultValue: () => [],
  marker: '*',
  required: false,
  disabled: false,
  errorMessage: 'Please choose at least one option',
  helpMessage: '',
  helpMessageHtml: '',
  dataAttr: () => ({}),
  externalError: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
}>()

const form = useDpForm()
const internalValue = ref<string[] | null>(props.modelValue ?? null)
const touched = ref(false)

watch(() => props.modelValue, (v) => { internalValue.value = v ?? null })

const selectedValues = computed(() => {
  const base = internalValue.value !== null ? internalValue.value : props.defaultValue ?? []
  return base
})

function toggle(key: string, checked: boolean) {
  touched.value = true
  let list = [...(internalValue.value ?? props.defaultValue ?? [])]
  if (checked) {
    if (!list.includes(key)) list.push(key)
  } else {
    list = list.filter((k) => k !== key)
  }
  // apply maxItems truncation like PHP typeCastValue
  if (props.maxItems) list = list.slice(0, props.maxItems)
  internalValue.value = list
  emit('update:modelValue', list)
}

function isChecked(key: string) {
  return selectedValues.value.includes(key)
}

function onMultiSelect(el: HTMLSelectElement) {
  touched.value = true
  const list = Array.from(el.selectedOptions).map((o) => o.value)
  internalValue.value = list
  emit('update:modelValue', list)
}

// the combobox skin — the flat option list of the field's `list`
// (optgroup shape becomes the group field); the combobox carries the
// chips and enforces maxItems itself (it stops accepting options at
// the max), the pick writes the whole list like the select does
const comboboxOptions = computed<ListOption[]>(() => flattenListOptions(props.list))

function onComboboxPick(value: string | string[]) {
  touched.value = true
  const list = Array.isArray(value) ? value : value === '' ? [] : [value]
  internalValue.value = list
  emit('update:modelValue', list)
}

function validate(): boolean {
  if (props.maxItems && selectedValues.value.length > props.maxItems) return false
  if (props.required) return selectedValues.value.length > 0
  return true
}

if (form) {
  form.register({
    name: props.name,
    touch: () => { touched.value = true },
    validate,
    getValue: () => selectedValues.value,
    getLabel: () => props.label ?? props.name,
    setValue: (v: unknown) => { internalValue.value = (v as string[]) ?? [] },
    isDisabled: () => props.disabled,
  })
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
  let c = 'input-multiple'
  if (props.required) c += ' required'
  if (props.disabled) c += ' disabled'
  if (touched.value && !validate()) c += ' error'
  c += ' skin-' + htmlEscape(props.skin)
  return c.trim()
})

const entries = computed(() => Object.entries(props.list))

// Recursively render <option>/<optgroup> elements (optgroups + array lists).
function renderList(
  list: Record<string, string | Record<string, string>>,
  value: string[],
): string {
  let html = ''
  for (const [key, option] of Object.entries(list)) {
    if (option && typeof option === 'object') {
      html += `<optgroup label="${htmlEscape(key)}">${renderList(option as Record<string, string>, value)}</optgroup>`
    } else {
      const selected = value.includes(key) ? ' selected' : ''
      html += `<option value="${htmlEscape(key)}"${selected}>${htmlEscape(option as string)}</option>`
    }
  }
  return html
}
const selectHtml = computed(() =>
  renderList(normalizeList(props.list), selectedValues.value),
)

// Normalize an array list to an object keyed by index (matches PHP behaviour
// for non-associative lists).
function normalizeList(
  list: DpMultipleInputProps['list'],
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
        <select
          :name="name + '[]'"
          multiple
          :required="required || undefined"
          :disabled="disabled || undefined"
          :data-max-items="maxItems || undefined"
          @change="onMultiSelect(($event.target as HTMLSelectElement))"
          v-html="selectHtml"
        ></select>
      </label>
    </template>
    <template v-else-if="skin === 'combobox'">
      <label>
        <span class="depage-label" v-html="`${labelHtml}${markerHtml}`" />
        <DpCombobox
          :model-value="selectedValues"
          :options="comboboxOptions"
          :multiple="true"
          :max="maxItems"
          :disabled="disabled"
          @update:model-value="onComboboxPick"
        />
      </label>
    </template>
    <template v-else>
      <span class="depage-label" v-html="`${labelHtml}${markerHtml}`" />
      <span>
        <span v-for="[key, option] in entries" :key="key">
          <label :class="'input-multiple-option-' + String(key).replace(/ /g, '-')" :title="typeof option === 'string' ? option : undefined">
            <input
              type="checkbox"
              :name="name + '[]'"
              :value="key"
              :checked="isChecked(key)"
              :disabled="disabled || undefined"
              @change="toggle(key, ($event.target as HTMLInputElement).checked)"
            />
            <span>{{ option }}</span>
          </label>
        </span>
      </span>
    </template>
    <span v-if="errorVisible || externalError" class="errormessage">{{ externalError || errorMessage }}</span>
    <span v-if="helpMessage" class="helpMessage">{{ helpMessage }}</span>
    <span v-else-if="helpMessageHtml" class="helpMessage" v-html="helpMessageHtml" />
  </p>
</template>