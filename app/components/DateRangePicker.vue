<script setup lang="ts">
import type { DateValue } from '@internationalized/date'

type Range = { start: DateValue | undefined, end: DateValue | undefined }

const { range, label } = useDateRange()

const open = ref(false)

// Holds a half-finished pick (start chosen, end not yet). Null the rest of the time.
const pending = shallowRef<Range | null>(null)

// What the calendar shows: the in-progress pick if there is one, otherwise the shared range.
// The shared range only changes once both ends have been chosen.
const model = computed<Range>({
  get: () => pending.value ?? range.value,
  set: (val) => {
    if (val.start && val.end) {
      range.value = { start: val.start, end: val.end }
      pending.value = null
      open.value = false
    } else {
      pending.value = val
    }
  }
})

// Closing the popover mid-pick throws the half-finished pick away
watch(open, (isOpen) => {
  if (!isOpen) pending.value = null
})
</script>

<template>
  <UPopover v-model:open="open">
    <UButton
      color="neutral"
      variant="outline"
      icon="i-lucide-calendar"
    >
      {{ label }}
    </UButton>

    <template #content>
      <UCalendar
        v-model="model"
        range
        :ui="{
            cellTrigger: [
            'data-[today]:not-data-[selected]:text-amber-600',    
            'data-[selected]:bg-brand-orange', 
            'data-[selected]:text-white', 
            'data-[highlighted]:bg-orange-200',
            'hover:data-[selected]:bg-orange-700',
            'not-data-[selected]:hover:bg-amber-100',
            'not-data-[selected]:text']
        }"
        :number-of-months="1"
        class="p-2"
      />
    </template>
  </UPopover>
</template>