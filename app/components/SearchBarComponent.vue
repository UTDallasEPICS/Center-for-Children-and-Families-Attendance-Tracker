<script setup lang="ts">
defineProps<{ placeholder?: string }>()
const model = defineModel<string>({ default: '' })
</script>

<template>
  <UInput
  v-model="model"
  :placeholder="placeholder"
  icon="i-lucide-search"
  class="w-full"
  :ui="{  
  base: 'focus:!border-(--ui-border) focus:!ring-0'      }"
  />
</template>