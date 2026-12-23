<script setup lang="ts">
import { computed, markRaw, ref, type Component } from 'vue'
import Home from './examples/Home.vue'
import SimpleForm from './examples/SimpleForm.vue'
import AllElements from './examples/AllElements.vue'
import Lists from './examples/Lists.vue'
import Reallife from './examples/Reallife.vue'
import Closure from './examples/Closure.vue'
import Populate from './examples/Populate.vue'
import Showcase from './examples/Showcase.vue'
import Richtext from './examples/Richtext.vue'
import Variables from './examples/Variables.vue'

interface Example {
  id: string
  label: string
  component: Component
}

const examples: Example[] = [
  { id: 'home', label: 'Home', component: markRaw(Home) },
  { id: 'simple', label: 'Simple', component: markRaw(SimpleForm) },
  { id: 'elements', label: 'All elements', component: markRaw(AllElements) },
  { id: 'lists', label: 'Lists', component: markRaw(Lists) },
  { id: 'reallife', label: 'Real life', component: markRaw(Reallife) },
  { id: 'closure', label: 'Closure', component: markRaw(Closure) },
  { id: 'populate', label: 'Populate', component: markRaw(Populate) },
  { id: 'showcase', label: 'Showcase', component: markRaw(Showcase) },
  { id: 'richtext', label: 'Richtext', component: markRaw(Richtext) },
  { id: 'variables', label: 'Variables', component: markRaw(Variables) },
]

const currentId = ref('home')
const current = computed(() => examples.find((e) => e.id === currentId.value) ?? examples[0])
</script>

<template>
  <div class="demo-layout">
    <aside class="demo-nav">
      <h1 class="demo-title">depage-forms-vue</h1>
      <nav>
        <ul>
          <li v-for="example in examples" :key="example.id">
            <button
              type="button"
              :class="{ active: example.id === currentId }"
              @click="currentId = example.id"
            >
              {{ example.label }}
            </button>
          </li>
        </ul>
      </nav>
    </aside>
    <main class="demo-main">
      <component :is="current.component" />
    </main>
  </div>
</template>

<style scoped>
.demo-layout {
  display: flex;
  min-height: 100vh;
  font-family: sans-serif;
}
.demo-nav {
  width: 220px;
  background: #1c2938;
  color: #fff;
  padding: 1.5em 1em;
  flex-shrink: 0;
}
.demo-title {
  font-size: 1.1em;
  margin: 0 0 1.2em;
  color: #7fd1ff;
}
.demo-nav ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.demo-nav li {
  margin-bottom: 0.3em;
}
.demo-nav button {
  width: 100%;
  text-align: left;
  background: transparent;
  border: none;
  color: #9fb3c8;
  padding: 0.45em 0.6em;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.95em;
}
.demo-nav button:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}
.demo-nav button.active {
  background: #2f88d0;
  color: #fff;
}
.demo-main {
  flex: 1;
  padding: 2.5em;
  max-width: 720px;
}
</style>