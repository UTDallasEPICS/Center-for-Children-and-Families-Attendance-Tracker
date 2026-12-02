<script setup lang="ts">
import { computed, ref } from 'vue'

/**
 * The daily check-in code block from the Site Overview right rail: a button
 * that reveals the site's four-digit code as a row of large tiles.
 *
 * The code is hidden until a site manager asks for it, so it is not left on
 * screen for passers-by to read.
 */
const props = withDefaults(
  defineProps<{
    /** The site's daily code. Each character renders as its own tile. */
    code: string
    /** Button caption. */
    label?: string
  }>(),
  { label: 'Show Daily Check-In Code' },
)

const revealed = ref(false)

const digits = computed(() => props.code.split(''))
</script>

<template>
  <div class="flex flex-col gap-4">
    <button
      type="button"
      class="w-full rounded-lg px-4 py-3 text-sm text-white transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
      style="background: var(--color-brand-green);"
      :aria-expanded="revealed"
      @click="revealed = !revealed"
    >
      {{ revealed ? 'Hide Daily Check-In Code' : label }}
    </button>

    <div v-if="revealed" class="flex justify-between gap-3">
      <div
        v-for="(digit, index) in digits"
        :key="`${index}-${digit}`"
        class="flex aspect-square flex-1 items-center justify-center rounded-lg border border-gray-200 bg-white text-4xl shadow-sm"
        style="color: var(--color-text-main);"
      >
        {{ digit }}
      </div>
    </div>
  </div>
</template>
