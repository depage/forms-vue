<script setup lang="ts">
// The richtext field (@depage/forms-vue/richtext) — the tiptap editor
// of the depage-cms doc properties, without the host's model behind
// it: the value is plain html whose elements carry data-dbid ids, the
// content the xml database stores.
import { computed, ref } from 'vue'
import { DpRichtext } from '../../src/richtext'
import '../../src/styles/depage-forms.scss'

const value = ref('<p data-dbid="1">Hello <strong data-dbid="2">world</strong></p>')

const editor = ref<InstanceType<typeof DpRichtext> | null>(null)

/**
 * plays the save of the host: new nodes come back from the editor with
 * negative placeholder ids, the server stores them with new database
 * ids and reports the mapping — here the mapping is faked with
 * counting ids and put back with replaceDbidIds()
 */
function fakeSave(): void {
  const api = editor.value as unknown as {
    getHtml(): string
    replaceDbidIds(ids: Record<string, string>): boolean
  } | null

  if (!api) {
    return
  }

  const html = api.getHtml()
  const map: Record<string, string> = {}
  let next = 100

  html.replace(/data-dbid="(-\d+)"/g, (match, id: string) => {
    map[id] = String(next++)
    return match
  })

  if (api.replaceDbidIds(map)) {
    value.value = api.getHtml()
  }
}

/**
 * the value display — one top-level node per line, so the fragment of
 * the stored html stays readable (the pre wraps the long lines)
 */
const formatted = computed(() => {
  if (!value.value) {
    return ''
  }

  const doc = new DOMParser().parseFromString('<body>' + value.value + '</body>', 'text/html')
  const lines: string[] = []

  doc.body.childNodes.forEach((node) => {
    if (node.nodeType === 1) {
      // the html serialization of the node — the XMLSerializer would
      // add the xhtml namespace declaration to the first element
      lines.push((node as Element).outerHTML)
    } else if (node.nodeType === 3 && (node as Text).data.trim() !== '') {
      lines.push((node as Text).data.trim())
    }
  })

  return lines.join('\n')
})
</script>

<template>
  <div class="example">
    <h2>Richtext</h2>
    <p>
      The editor schema is the <code>allowedTags</code> list — only those
      tags exist in the document. Links are edited through the
      <code>linkEditor</code> prop; without one the browser prompt stands
      in. "Simulate save" replays the id mapping of the depage xml
      database (placeholder ids → database ids).
    </p>
    <DpRichtext
      ref="editor"
      v-model="value"
      name="richtext-demo"
      label="Text"
      :allowed-tags="[
        'p', 'br', 'b', 'strong', 'i', 'em', 'small', 'sub', 'sup', 'u', 's',
        'a', 'ul', 'ol', 'h1', 'h2', 'blockquote', 'table',
      ]"
    />
    <p>
      <button class="button" @click="fakeSave">Simulate save</button>
    </p>
    <pre v-if="value" class="example-values">{{ formatted }}</pre>
  </div>
</template>

<style scoped>
/* The field box like the demo's plain textareas — the UA border and
   padding (the depage-forms.scss rules for the box are scoped under
   .depage-form, which the demo does not wrap around). The content
   keeps the demo font instead of the monospace of a textarea. */
.example :deep(.textarea) {
  border: 1px solid rgb(118, 118, 118);
  padding: 2px;
  background: #fff;
  min-height: 4em;
  font-family: inherit;
  font-size: 1em;
  color: #000;
}

/* the value display — the demo convention plus the wrapping of the
   long lines (a serialized table stays readable) */
.example-values {
  background: #f4f4f4;
  padding: 0.75em;
  border-radius: 4px;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: break-word;
}
</style>
