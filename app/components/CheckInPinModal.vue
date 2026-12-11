<template>
  <PopupModals v-model="isOpen">
    <div class="px-5 pb-7 pt-9 text-center">
      <p class="mb-[22px] text-base font-medium text-[#1a1a1a]">
        Enter 4-digit PIN to check {{ checkedIn ? "out" : "in" }}
      </p>

      <div class="mb-9 flex justify-center gap-1.5">
        <input
          v-for="(digit, index) in pinDigits"
          :key="index"
          :ref="(el) => (inputRefs[index] = el as HTMLInputElement)"
          v-model="pinDigits[index]"
          type="text"
          inputmode="numeric"
          maxlength="1"
          class="h-12 w-10 rounded-md border bg-white text-center text-xl font-normal text-[#1a1a1a] transition-colors duration-200 focus:border-[#E87500] focus:outline-none"
          :class="pinDigits[index] ? 'border-[#E87500]' : 'border-[#E5E5E5]'"
          @input="handleInput(index, $event)"
          @keydown="handleKeydown(index, $event)"
          @paste="handlePaste"
        />
      </div>

      <p v-if="errorMessage" class="-mt-6 mb-4 text-sm text-red-500">
        {{ errorMessage }}
      </p>

      <button
        type="button"
        :disabled="!isPinComplete"
        class="flex h-12 w-full items-center justify-center rounded-lg bg-[#E87500] text-sm font-medium text-white transition-colors duration-300 hover:bg-[#d06a00] disabled:cursor-not-allowed disabled:opacity-50"
        @click="handleConfirm"
      >
        {{ checkedIn ? "Check Out" : "Check In" }}
      </button>
    </div>
  </PopupModals>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted } from "vue"

const isOpen = defineModel<boolean>({ default: false })

defineProps<{
  checkedIn?: boolean
}>()

const emit = defineEmits<{
  confirm: [pin: string]
  cancel: []
}>()

const pinDigits = ref<string[]>(["", "", "", ""])
const inputRefs = ref<(HTMLInputElement | null)[]>([])
const errorMessage = ref("")

const isPinComplete = computed(() => pinDigits.value.every((digit) => digit !== ""))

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

  errorMessage.value = ""
}

function handleKeydown(index: number, event: KeyboardEvent) {
  if (event.key === "Backspace" && !pinDigits.value[index] && index > 0) {
    nextTick(() => inputRefs.value[index - 1]?.focus())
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
  console.log("PIN Modal: Confirm button clicked")

  if (!isPinComplete.value) {
    console.log("PIN Modal: PIN is incomplete")
    return
  }

  console.log("PIN Modal: Emitting confirm event")

  emit("confirm", pinDigits.value.join(""))
}

// PopupModals mounts its slot fresh on each open, so this focuses the first box every time
onMounted(() => {
  nextTick(() => inputRefs.value[0]?.focus())
})
</script>
