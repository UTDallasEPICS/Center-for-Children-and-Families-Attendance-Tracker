<script setup lang="ts">
import { computed, ref, watch } from 'vue'

/**
 * The daily check-in code block: a button that fetches the site's code and
 * reveals it as a row of tiles.
 *
 * The code is generated and stored server-side by
 * `GET /api/site/code/[site_id]`, which reuses the stored code until it
 * expires at the end of the current shift. It is fetched only when a manager
 * asks for it, so it is not left on screen for passers-by to read.
 */
const props = withDefaults(
  defineProps<{
    /** The site to fetch a code for. */
    siteId: string
    /** Button caption. */
    label?: string
  }>(),
  { label: 'Show Daily Check-In Code' },
)

const revealed = ref(false)
const code = ref<string | null>(null)
const error = ref<string | null>(null)
const pending = ref(false)

const digits = computed(() => (code.value ?? '').split(''))

/** Hide if showing; otherwise show, fetching the code the first time. */
async function toggle() {
  if (revealed.value) {
    revealed.value = false
    return
  }

  revealed.value = true
  if (code.value || pending.value) return

  pending.value = true
  error.value = null

  try {
    code.value = await $fetch<string>(`/api/site/code/${props.siteId}`)
  }
  catch {
    // The endpoint 404s when the site has no upcoming shift to expire against.
    error.value = 'No active shift at this site, so there is no code yet.'
  }
  finally {
    pending.value = false
  }
}

// A different site has a different code.
watch(() => props.siteId, () => {
  revealed.value = false
  code.value = null
  error.value = null
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <button
      type="button"
      class="w-full rounded-lg px-4 py-3 text-sm text-white transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
      style="background: var(--color-brand-green);"
      :aria-expanded="revealed"
      @click="toggle()"
    >
      {{ revealed ? 'Hide Daily Check-In Code' : label }}
    </button>

    <p v-if="revealed && pending" class="text-sm" style="color: var(--color-text-sub-light);">
      Generating code…
    </p>

    <p v-else-if="revealed && error" class="text-sm" style="color: var(--color-error);">
      {{ error }}
    </p>

    <div v-else-if="revealed && code" class="flex justify-between gap-2">
      <div
        v-for="(digit, index) in digits"
        :key="`${index}-${digit}`"
        class="flex aspect-square flex-1 items-center justify-center rounded-lg border border-gray-200 bg-white text-2xl shadow-sm"
        style="color: var(--color-text-main);"
      >
        {{ digit }}
      </div>
    </div>
  </div>
</template>
