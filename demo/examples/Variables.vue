<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import {
  DpForm,
  DpFieldset,
  DpTextInput,
  DpTextarea,
  DpBooleanInput,
  DpSingleInput,
  DpMultipleInput,
} from '../../src'
import { DpRichtext } from '../../src/richtext'

// The runtime variables of the depage-forms stylesheet, with the
// library defaults hardcoded (the sass variables in
// src/styles/depage-forms.scss are the build-time source; these are the
// runtime override points). The control padding also carries vertical
// and horizontal overrides — unset they fall back to the single padding,
// set they drive that axis on its own. The tom-select ($select-*)
// variables are not part of this — they configure the bundled
// tom-select stylesheet, which @depage/forms-vue does not import.
interface VariableSpec {
  /** the css custom property, without the leading dashes */
  prop: string
  label: string
  kind: 'color' | 'size'
  /** the default value, with its unit */
  def: string
  /** the units offered by the size chooser */
  units?: string[]
  /** the smallest value the input accepts (0 for the radius) */
  min?: number
}

const VARIABLES: VariableSpec[] = [
  { prop: 'depage-form-text-color', label: 'Text', kind: 'color', def: '#000000' },
  { prop: 'depage-form-error-color', label: 'Error', kind: 'color', def: '#ff0000' },
  { prop: 'depage-form-selection-color', label: 'Selection text', kind: 'color', def: '#000000' },
  { prop: 'depage-form-selection-background', label: 'Selection background', kind: 'color', def: '#bbddff' },
  { prop: 'depage-form-input-background', label: 'Input background', kind: 'color', def: '#ffffff' },
  { prop: 'depage-form-input-background-focus', label: 'Input background (focus)', kind: 'color', def: '#ffffff' },
  { prop: 'depage-form-input-background-error', label: 'Input background (error)', kind: 'color', def: '#ffffff' },
  { prop: 'depage-form-border-color', label: 'Border', kind: 'color', def: '#999999' },
  { prop: 'depage-form-border-color-focus', label: 'Border (focus)', kind: 'color', def: '#000000' },
  { prop: 'depage-form-border-color-error', label: 'Border (error)', kind: 'color', def: '#ff0000' },
  { prop: 'depage-form-label-error-color', label: 'Label (error)', kind: 'color', def: '#ff0000' },
  { prop: 'depage-form-border-radius', label: 'Border radius', kind: 'size', def: '0', units: ['px', 'em', 'rem', '%'], min: 0 },
  { prop: 'depage-form-outline-offset', label: 'Outline offset', kind: 'size', def: '2px', units: ['px', 'em', 'rem'] },
  { prop: 'depage-form-control-padding', label: 'Control padding', kind: 'size', def: '0.2em', units: ['px', 'em', 'rem'] },
  // unset by default — they fall back to the control padding above
  { prop: 'depage-form-control-padding-vertical', label: 'Padding vertical', kind: 'size', def: '', units: ['px', 'em', 'rem'] },
  { prop: 'depage-form-control-padding-horizontal', label: 'Padding horizontal', kind: 'size', def: '', units: ['px', 'em', 'rem'] },
  { prop: 'depage-form-control-line-height', label: 'Control line height', kind: 'size', def: '1.4em', units: ['px', 'em', 'rem'] },
  { prop: 'depage-form-label-width', label: 'Label width', kind: 'size', def: '33.3333%', units: ['%', 'em', 'px'] },
  { prop: 'depage-form-label-gap', label: 'Label gap', kind: 'size', def: '0.6em', units: ['px', 'em', 'rem'] },
  { prop: 'depage-form-max-width', label: 'Form max width', kind: 'size', def: '40em', units: ['px', 'em', 'rem', '%'] },
]

/**
 * The step of a size input — the fractional units (em, rem) want fine
 * steps, the pixel one a whole-pixel step. The border radius is the one
 * variable that must not go negative.
 */
function stepFor(variable: VariableSpec): string {
  const unit = units[variable.prop]
  return unit === 'px' ? '1' : '0.1'
}

/** The current value of every variable — the panel's source of truth. */
const values = reactive<Record<string, string>>({})
/** the unit chosen per size variable (the number lives in `values`) */
const units = reactive<Record<string, string>>({})

function reset() {
  for (const variable of VARIABLES) {
    if (variable.kind === 'color') {
      values[variable.prop] = variable.def
      continue
    }
    // split the default into number + unit ("0.2em" -> 0.2 + "em")
    const match = /^(.*?)\s*([a-z%]*)$/i.exec(variable.def)
    values[variable.prop] = match ? match[1] : variable.def
    units[variable.prop] = match && match[2] ? match[2] : 'em'
  }
}
reset()

/**
 * The bound style of the example form — only the variables the panel
 * carries land here, on this one element, so the panel form (a separate
 * .depage-form) keeps the library defaults.
 */
const varsStyle = computed<Record<string, string>>(() => {
  const style: Record<string, string> = {}
  for (const variable of VARIABLES) {
    const value = values[variable.prop]
    if (value === undefined || value === '') continue
    style[`--${variable.prop}`] = variable.kind === 'size' ? `${value}${units[variable.prop] ?? ''}` : value
  }
  return style
})

// the example form's fields
const text = ref('Depage is a content management system')
const select = ref('option two')
const combobox = ref('')
const comboboxMultiple = ref<string[]>(['option one'])
const multiple = ref<string[]>(['option one'])
const radio = ref('option one')
const checkbox = ref(true)
const textarea = ref('The form on the left reads its colors, borders and sizes from the css custom properties on the right.')
const errorField = ref('')
const richtext = ref('<p>Richtext at the end of the form — its editor box follows the padding and colors too.</p>')

// the layout switch — the class on the example form drives the field
// layout for the whole set; the "default" value carries no class, the
// others select the labels-on-* variants. The radios live in the panel
// (fieldset "Layout") like the other options
const layout = ref('default')
const layouts = [
  { value: 'default', label: 'Left' },
  { value: 'labels-on-right', label: 'Right' },
  { value: 'labels-on-top', label: 'Top' },
]

const optionList = {
  'option one': 'Label one',
  'option two': 'Label two',
  'option three': 'Label three',
}

// the color choosers: a native picker per color variable, kept in sync
// with the text field (the picker only emits #rrggbb)
function colorInput(value: string): string {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'
}
</script>

<template>
  <div class="example variables-example">
    <h2>Css variables</h2>
    <p>
      The form on the left is styled entirely through the
      <code>--depage-form-*</code> custom properties the stylesheet
      emits — set them on the right and the form follows. The Layout
      fieldset switches the label layout for the whole set. The panel is
      its own <code>depage-form</code> and keeps the library defaults.
    </p>

    <div class="variables-layout">
      <!-- the example form — the variables land on this element, and
           the layout class drives the field layout for the whole set -->
      <DpForm
        name="variablesExample"
        :class="'variables-target' + (layout === 'default' ? '' : ' ' + layout)"
        :style="varsStyle"
        submit-label=""
        @submit.prevent
      >
        <DpFieldset name="fields" label="Example form">
          <DpTextInput v-model="text" name="text" label="Text" />
          <DpSingleInput
            v-model="select"
            name="select"
            label="Select"
            skin="select"
            :list="optionList"
          />
          <DpSingleInput
            v-model="combobox"
            name="combobox"
            label="Combobox"
            skin="combobox"
            :list="optionList"
          />
          <DpMultipleInput
            v-model="comboboxMultiple"
            name="comboboxMultiple"
            label="Combobox (chips)"
            skin="combobox"
            :list="optionList"
          />
          <DpSingleInput
            v-model="radio"
            name="radio"
            label="Radio"
            :list="optionList"
          />
          <DpMultipleInput
            v-model="multiple"
            name="multiple"
            label="Multiple"
            skin="checkbox"
            :list="optionList"
          />
          <DpBooleanInput v-model="checkbox" name="checkbox" label="Checkbox" />
          <DpTextarea v-model="textarea" name="textarea" label="Textarea" :rows="3" />
          <DpTextInput
            v-model="errorField"
            name="errorField"
            label="Required"
            required
            error-message="This field is required"
          />
          <DpRichtext
            v-model="richtext"
            name="richtext"
            label="Richtext"
            :allowed-tags="['p', 'br', 'b', 'strong', 'i', 'em', 'a', 'ul', 'ol']"
          />
        </DpFieldset>
      </DpForm>

      <!-- the panel — its own depage-form, no bound variables -->
      <DpForm name="variablesPanel" class="variables-panel" submit-label="" @submit.prevent>
        <DpFieldset name="layout" label="Layout">
          <div class="variable-row variable-row-layout">
            <label v-for="option in layouts" :key="option.value" class="layout-option">
              <input
                type="radio"
                name="variablesLayout"
                :value="option.value"
                v-model="layout"
              >
              {{ option.label }}
            </label>
          </div>
        </DpFieldset>

        <DpFieldset name="colors" label="Colors">
          <div v-for="variable in VARIABLES.filter((v) => v.kind === 'color')" :key="variable.prop" class="variable-row">
            <label :for="'color-' + variable.prop" class="variable-label">{{ variable.label }}</label>
            <span class="variable-controls">
              <input
                :id="'color-' + variable.prop"
                v-model="values[variable.prop]"
                type="text"
                class="variable-text"
                :spellcheck="false"
              />
              <input
                :value="colorInput(values[variable.prop])"
                type="color"
                class="variable-color"
                :aria-label="variable.label + ' color'"
                @input="values[variable.prop] = ($event.target as HTMLInputElement).value"
              />
            </span>
          </div>
        </DpFieldset>

        <DpFieldset name="sizes" label="Sizes">
          <div v-for="variable in VARIABLES.filter((v) => v.kind === 'size')" :key="variable.prop" class="variable-row">
            <label :for="'size-' + variable.prop" class="variable-label">{{ variable.label }}</label>
            <span class="variable-controls">
              <input
                :id="'size-' + variable.prop"
                v-model="values[variable.prop]"
                type="number"
                :step="stepFor(variable)"
                :min="variable.min"
                class="variable-text"
              />
              <select v-model="units[variable.prop]" class="variable-unit" :aria-label="variable.label + ' unit'">
                <option v-for="unit in variable.units" :key="unit" :value="unit">{{ unit }}</option>
              </select>
            </span>
          </div>
        </DpFieldset>

        <p class="variable-reset">
          <button type="button" class="button" @click="reset">Reset to defaults</button>
        </p>
      </DpForm>
    </div>
  </div>
</template>

<style scoped>
/* the layout switch — radio rows in the panel, like the other options */
.variable-row-layout {
  gap: 0.7em;
}
.layout-option {
  display: flex;
  align-items: center;
  gap: 0.25em;
  font-size: 0.85em;
  cursor: pointer;
}
/* the radio is a plain input inside the panel form — it must not take
   the control box the vendor rules give the form inputs */
.layout-option input {
  width: auto;
  margin: 0;
  padding: 0;
  border: none;
  background: none;
}
/* the example is wider than the demo shell's default column — the form
   itself is capped by --depage-form-max-width, the shell must not clip
   it */
.variables-layout {
  display: flex;
  align-items: flex-start;
  gap: 2em;
}
.variables-target {
  flex: 1 1 auto;
  min-width: 0;
}
.variables-panel {
  flex: 0 0 280px;
  /* a right sidebar — it stays in view while the example form scrolls,
     and scrolls its own rows when it is taller than the viewport */
  position: sticky;
  top: 1em;
  align-self: flex-start;
  max-height: calc(100vh - 2em);
  overflow-y: auto;
}
.variable-row {
  display: flex;
  align-items: center;
  gap: 0.5em;
  margin-bottom: 0.4em;
}
.variable-label {
  flex: 1 1 auto;
  font-size: 0.85em;
}
.variable-controls {
  display: flex;
  align-items: center;
  gap: 0.3em;
  flex: 0 0 auto;
}
.variable-text {
  width: 5em;
  padding: 0.15em 0.3em;
  border: 1px solid #999;
  border-radius: 3px;
  font: inherit;
  font-size: 0.85em;
}
.variable-color {
  width: 1.8em;
  height: 1.6em;
  padding: 0;
  border: 1px solid #999;
  border-radius: 3px;
  background: none;
  cursor: pointer;
}
.variable-unit {
  /* the vendor gives the form's selects a full-width control box — in
     the panel's flex row the select takes its content width */
  width: auto;
  padding: 0.15em 0.2em;
  border: 1px solid #999;
  border-radius: 3px;
  font: inherit;
  font-size: 0.85em;
}
.variable-reset {
  margin: 0.8em 0 0;
}
</style>
