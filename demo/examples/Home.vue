<script setup lang="ts">
// Demos the basic example forms from the depage-forms PHP library
</script>

<template>
  <div>
    <h2>depage-forms-vue — examples</h2>
    <p>
      This demo reproduces the example forms from the upstream
      <code>depage-forms</code> PHP library using the Vue components from this
      package. Use the menu on the left to switch between examples.
    </p>
    <p>
      Each example mirrors the markup, validation and behaviour of the original
      PHP example. Validation runs on blur, and errors only appear after a
      field has been changed or cleared.
    </p>
    <p>
      Submit a form to validate it and inspect the resulting values via
      <code>getValues()</code>.
    </p>
  </div>
</template>