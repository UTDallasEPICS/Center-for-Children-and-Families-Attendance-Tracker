<template>
  <PopupModals v-model="isOpen">
    <div class="px-5 pb-7 pt-9 text-center">
      <p
        class="mb-[22px] transition-colors duration-200"
        :class="{
          'text-base font-medium text-[#1a1a1a]': pinStatus === 'idle',
          'text-2xl font-normal text-green-600': pinStatus === 'success',
          'text-2xl font-normal text-red-600': pinStatus === 'error',
        }"
      >
        <template v-if="pinStatus === 'success'">Success!!</template>
        <template v-else-if="pinStatus === 'error'">{{ message || "Incorrect PIN" }}</template>
        <template v-else>Enter 4-digit PIN to check {{ checkedIn ? "out" : "in" }}</template>
      </p>

      <div class="mb-9 flex justify-center gap-1.5">
        <input
          v-for="(digit, index) in pinDigits"
          :key="index"
          :ref="(el) => (inputRefs[index] = el as HTMLInputElement)"
          v-model="pinDigits[index]"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          maxlength="1"
          :disabled="pinStatus === 'success' || submitting"
          class="h-12 w-10 rounded-md border bg-white text-center text-xl font-normal text-[#1a1a1a] transition-all duration-200 focus:outline-none"
          :class="boxClass(index)"
          @input="handleInput(index, $event)"
          @keydown="handleKeydown(index, $event)"
          @paste="handlePaste"
          @focus="($event.target as HTMLInputElement).select()"
        />
      </div>

      <button
        type="button"
        :disabled="!isPinComplete || submitting || pinStatus === 'success'"
        class="flex h-12 w-full items-center justify-center rounded-lg bg-[#E87500] text-sm font-medium text-white transition-colors duration-300 hover:bg-[#d06a00] disabled:cursor-not-allowed disabled:opacity-50"
        @click="handleConfirm"
      >
        {{ submitting ? "Checking..." : checkedIn ? "Check Out" : "Check In" }}
      </button>
    </div>
  </PopupModals>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted } from "vue"

type Status = "idle" | "success" | "error"

const isOpen = defineModel<boolean>({ default: false })

const props =defineProps<{
  checkedIn?: boolean
  submitting?: boolean
  result?: Status
  message?: string
}>()

const emit = defineEmits<{
  confirm: [pin: string]
  cancel: []
}>()

const pinDigits = ref<string[]>(["", "", "", ""])
const inputRefs = ref<(HTMLInputElement | null)[]>([])
const pinStatus = ref<Status>("idle")

const isPinComplete = computed(() => pinDigits.value.every((digit) => digit !== ""))

function boxClass(index: number) {

  if (pinStatus.value === "success") {
    return "border-[#00A63E] shadow-[0_4px_8px_#00A63E73]"
  }

  if (pinStatus.value === "error") {
    return "border-[#E7000B] shadow-[0_4px_8px_#E7000B73]"
  }

  return pinDigits.value[index]
    ? "border-[#E87500] shadow-[0_2px_6px_#E8750059]"
    : "border-[#E5E5E5] focus:border-[#E87500]"
}

function reset() {
  pinDigits.value = ["", "", "", ""]
  pinStatus.value = "idle"
}

watch(isOpen, async (open) => {
  reset()
  if (open) {
    await nextTick()
    inputRefs.value[0]?.focus()
  }
})

watch(
  () => props.result,
  (r) => {
    if (r) pinStatus.value = r
  }
)

function handleInput(index: number, event: Event) {
  const target = event.target as HTMLInputElement
  const value = target.value.replace(/\D/g, "")

  if (value) {
    pinDigits.value[index] = value.slice(-1)
    if (index < 3) {
      nextTick(() => inputRefs.value[index + 1]?.focus())
    }
  } else {
    pinDigits.value[index] = ""
  }

}

function handleKeydown(index: number, event: KeyboardEvent) {
  if (event.key === "Backspace" && !pinDigits.value[index] && index > 0) {
    nextTick(() => inputRefs.value[index - 1]?.focus())
  }

  if (event.key === "ArrowLeft" && index > 0) {

    event.preventDefault()
    inputRefs.value[index - 1]?.focus()
    return
  }

  if (event.key === "ArrowRight" && index < 3) {
    event.preventDefault()
    inputRefs.value[index + 1]?.focus()
    return
  }

  if (event.key === "Enter" && isPinComplete.value) {
    handleConfirm()
    return
  }

  if (
    !/[0-9]/.test(event.key) &&
    !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter"].includes(event.key)
  ) {
    event.preventDefault()
  }
}

function handlePaste(event: ClipboardEvent) {
  event.preventDefault()
  const pasted = event.clipboardData?.getData("text") || ""
  const digits = pasted.replace(/\D/g, "").slice(0, 4).split("")

  digits.forEach((digit, i) => (pinDigits.value[i] = digit))

  const focusIndex = Math.min(digits.length, 3)
  nextTick(() => inputRefs.value[focusIndex]?.focus())
}

function handleConfirm() {
  
  if (!isPinComplete.value || props.submitting || pinStatus.value === "success") return
  emit ("confirm", pinDigits.value.join(""))
}

// PopupModals mounts its slot fresh on each open, so this focuses the first box every time
onMounted(() => {
  nextTick(() => inputRefs.value[0]?.focus())
})
</script>
