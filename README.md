# @depage/forms-vue

Vue 3 companion library for [depage-forms](https://github.com/depage/depage-forms),
recreating its input and container elements as Vue components with **matching
markup and validation**.

Built with **bun**, **Vite** (library mode), **Vitest** and **TypeScript**.

## Install

```bash
bun add @depage/forms-vue
```

Then import the stylesheet once:

```ts
import '@depage/forms-vue/style.css'
```

## Quick start

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { DpForm, DpFieldset, DpTextInput, DpEmailInput, DpBooleanInput, DpCountryInput } from '@depage/forms-vue'

const form = ref()
const values = ref(null)
const data = ref({ name: '', email: '', newsletter: false })
</script>

<template>
  <DpForm ref="form" name="contact" submit-label="Send">
    <DpFieldset name="personal" label="Personal">
      <DpTextInput v-model="data.name" name="name" label="Name" required />
      <DpEmailInput v-model="data.email" name="email" label="Email" />
      <DpBooleanInput v-model="data.newsletter" name="newsletter" label="Subscribe" />
    </DpFieldset>
    <DpCountryInput name="country" label="Country" />
  </DpForm>
</template>
```

Every input binds two ways with `v-model` and emits the correctly **typecast**
value (string / number / boolean / array), mirroring the PHP `setValue()` +
`typeCastValue()` behaviour.

## Components

### Containers

| Component | Mirrors PHP | Notes |
|---|---|---|
| `DpForm` | `HtmlForm` | Renders `<form class="depage-form">`; exposes `validate()`, `getValues()`, `getValuesWithLabel()` via `defineExpose`. Provides the form context to nested inputs. |
| `DpFieldset` | `Fieldset` | Renders `<fieldset>` + `<legend>`. |
| `DpStep` | `Step` | Groups elements; renders children only (no wrapper). `active` toggles visibility. |
| `DpAddress` | `Address` | A fieldset composing address inputs (address1/address2/zip/city/country/state). |

### Inputs

| Component | `type` / skin | Value type |
|---|---|---|
| `DpTextInput` | `text` (configurable) | string |
| `DpTextarea` | textarea | string |
| `DpNumberInput` | `number` | number |
| `DpRangeInput` | `range` | number |
| `DpEmailInput` | `email` | string |
| `DpUrlInput` | `url` | string |
| `DpTelInput` | `tel` | string |
| `DpPasswordInput` | `password` | string |
| `DpSearchInput` | `search` | string |
| `DpColorInput` | `color` | string |
| `DpDateInput` | `date` | string |
| `DpTimeInput` | `time` | string |
| `DpMonthInput` | `month` | string |
| `DpWeekInput` | `week` | string |
| `DpDatetimeLocalInput` | `datetime-local` | string |
| `DpBooleanInput` | checkbox | boolean |
| `DpSingleInput` | radio (default) / select | string |
| `DpMultipleInput` | checkbox (default) / select | string[] |
| `DpHiddenInput` | hidden | string |
| `DpCountryInput` | select | string |
| `DpStateInput` | select | string |

Richtext is planned but **not yet implemented** (see `vue/PLAN.md`).

## Shared props

Every input accepts the options mirroring the PHP `Abstracts\Input` defaults:

- `name`, `label`, `labelHtml`, `title`, `lang`
- `defaultValue`, `marker` (default `"*"`), `required`, `readonly`, `disabled`
- `autofocus`, `autocapitalize`, `autocorrect`, `autocomplete`
- `errorMessage`, `helpMessage`, `helpMessageHtml`
- `validator` (a `/regex/` string, `RegExp`, or function)
- `dataAttr`

Element-specific props mirror their PHP counterparts: `placeholder`,
`maxlength`, `list` (datalist), `rows`/`cols`/`autogrow` (textarea),
`min`/`max`/`step` (number/range), `skin`/`list` (single/multiple),
`maxItems` (multiple), `prefix`/labels (address).

## Markup & validation parity

- The rendered markup uses the same structure, class names and `id` scheme as
  the PHP output (`.input-{type}` wrapper, `.depage-label`, `.errormessage`,
  `.helpMessage`, datalist ids `{form}-{name}-list`, etc.).
- Validation matches the PHP validators (RegEx full-string, Email, Number
  min/max, Range step, Url normalize, Tel, Closure) and per-type `isEmpty()`
  rules (accepting `'0'`, `false` and numeric `0`).
- **Validation runs on blur** (matching the PHP `jsValidation: 'blur'` default):
  when a field loses focus its value is validated. The default validator for a
  field is derived from its input type (e.g. `type="email"` uses the Email
  validator) unless an explicit `validator` prop is given.
- **Errors are only shown after interaction** — the error message and the
  `error` class do not appear on initial display, even for a field that is
  already invalid. They appear only once the user has changed or cleared the
  value (the field becomes "touched").
- Deferred components: **Richtext**, **File** (server upload semantics),
  **Captcha**, **Creditcard**, **Stepnav**, **Button**.

### Intentional deviations from the PHP literal output

1. **Error messages** — the PHP `data-errormessage` attribute was only a JS
   helper; it is omitted. Instead the error message is rendered directly by the
   component as a `<span class="errormessage">` when the field is invalid and
   has a non-null value.
2. **Boolean attributes** — Vue renders HTML5 boolean attributes in their
   standard compact form (`required`, `disabled`, `readonly`, `checked`,
   `autofocus`) rather than the verbose `required="required"` form. The
   attributes are functionally and visually identical.

## Development

```bash
bun install
bun test          # run vitest
bun run build     # build library dist/ + type declarations
```

## License

MIT