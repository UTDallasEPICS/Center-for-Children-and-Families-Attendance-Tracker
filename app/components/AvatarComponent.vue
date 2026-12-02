<script setup lang="ts">
    defineProps({
    avatarUrl: {
        type: String,
        default: null
    },
    initials: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        default: null
    },
    checkedIn: {
        type: Boolean,
        default: false
    },
    /**
     * Background utility for the initials circle. Callers with per-person
     * colours (the Site Manager roster) pass their own; everything else keeps
     * the neutral default.
     */
    bgClass: {
        type: String,
        default: 'bg-[#d4d4d4]'
    },
    /**
     * Sizing utilities for the circle. The default matches the original
     * 48-80px card avatar; compact rows (e.g. WorkerTable) pass a fixed size.
     */
    sizeClass: {
        type: String,
        default: 'min-w-[48px] min-h-[48px] max-h-[80px] max-w-[80px]'
    },
    /** Font size utility for the initials. */
    textClass: {
        type: String,
        default: 'text-base'
    }

})

const getAvatarRingStyle = (checkedIn: boolean) => {
  return checkedIn ? '' : 'outline: 2.5px solid var(--color-brand-orange); outline-offset: 3px;'

}

const getStatusDotStyle = (status: string | null) => {
   if (status === 'green') return 'background: var(--color-success); border: 2px solid white;'
  if (status === 'yellow') return 'background: var(--color-warning); border: 2px solid white;'
  if (status === 'red') return 'background: var(--color-error); border: 2px solid white;'
  return 'background: #d1d5db; border: 2px solid white;'
  }
</script>

<template>
    <div class="relative shrink-0">
        <div
            class="rounded-full flex items-center justify-center text-white overflow-hidden"
            :class="[bgClass, sizeClass, textClass]"
            :style="getAvatarRingStyle(checkedIn)">
            <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover">
            <span v-else>{{ initials }}</span>
        </div>
        <span
            v-if="status"
            class="absolute bottom-0 -right-1 w-3 h-3 rounded-full"
            :style="getStatusDotStyle(status)"
        />
    </div>
</template>
