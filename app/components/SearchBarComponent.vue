<script setup lang="ts">
import { Search } from 'lucide-vue-next'

defineProps<{
  placeholder?: string
}>()

const model = defineModel<string>({default: ''})
const emit = defineEmits<{
  (e: 'search', query: string): void
}>()
</script>

<template>
  <div class="flex items-center gap-2 px-4 bg-white border border-gray-200 rounded-lg h-12">
    <Search :size="16" class="shrink-0 text-gray-400" />
    <input
      v-model="model"
      type="text"
      class="flex-1 outline-none bg-transparent text-sm text-color-text-main font-sans font-normal"
      :placeholder="placeholder || 'Search child by name, DOB or ID.'"
      @INPUT = "emit('search', model)"
    />
  </div>
</template>