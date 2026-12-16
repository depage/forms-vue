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
| `DpForm` | `HtmlForm` | Renders `<form class="depage-form">`; exposes `validate()`, `getValues()`, `getValuesWithLabel()`, `getSteps()`, `goToStep()` via `defineExpose`. Provides the form context to nested inputs. |
| `DpFieldset` | `Fieldset` | Renders `<fieldset>` + `<legend>`. |
| `DpStep` | `Step` | Groups elements; renders children only (no wrapper). Registers itself with the form; with `step-navigation` only the current step is rendered. |
| `DpStepNav` | `Stepnav` | Renders `<ol class="stepnav">` with the current/valid/invalid step state. |
| `DpAddress` | `Address` | A fieldset composing address inputs (address1/address2/zip/city/country/state). |
| `DpServerForm` | `HtmlForm::toJson()` | Rebuilds a form defined in PHP from its JSON document (see below). |
| `DpServerElement` | — | Recursive renderer used by `DpServerForm`. |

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

### Richtext — `@depage/forms-vue/richtext`

`DpRichtext` is a tiptap editor field in the depage-forms markup
(`p.input-richtext > .textarea > .textarea-content`, floating format
toolbar over the selection). It ships as a separate entry, so the
tiptap bundle stays out of the main one — load it where a richtext
field is used (depage-cms loads it async, with the first field):

```ts
import { DpRichtext } from '@depage/forms-vue/richtext'
```

- The `allowedTags` list is the editor schema — only those tags exist
  in the document; `"tag.class"` entries keep their class.
- The value is an html fragment whose elements carry `data-dbid`
  attributes (the depage xml database ids). Nodes the editor creates
  get negative placeholder ids; after a save the host puts the
  database ids back through the exposed `replaceDbidIds()` (and reads
  the remapped content with `getHtml()`), so the next save matches
  the nodes by their id instead of storing them again.
- The optional `linkEditor` prop takes over link editing — the host
  shows its url dialogue and resolves the request with the new href
  (`""` removes the link) or `null` (cancel). Without it the browser
  prompt stands in.
- Peer dependencies: the `@tiptap/*` packages (^3) and `linkifyjs`
  (^4) — resolved from the host application, single instances.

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