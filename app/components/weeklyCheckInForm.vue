<script setup lang="ts">
type Answer = string | string[]
type Answers = Record<string, Answer>

interface Question {
  key: string
  label: string
  type: 'text' | 'textarea' | 'radio' | 'checkbox'
  required?: boolean
  hint?: string
  options?: { value: string; label: string }[]
  showIf?: (a: Answers) => boolean // same idea as REDCap branching logic
}

const props = defineProps<{
  participant: Participant
  initial?: Answers
  submitLabel?: string
}>()

const emit = defineEmits<{ saved: [answers: Answers] }>()

const attended = (a: Answers) => a.attended === '1'

const QUESTIONS: Question[] = [
  {
    key: 'attended', // childatt_checkin
    label: 'Did the family attend the session?',
    type: 'radio',
    required: true,
    options: [
      { value: '1', label: 'Yes' },
      { value: '2', label: 'No' },
    ],
  },
  {
    key: 'absenceReason', // absence_checkin
    label: 'Please specify reason for absence',
    type: 'text',
    showIf: a => a.attended === '2',
  },
  {
    key: 'parents', // parent_checkin (checkbox)
    label: 'Please indicate the parent/guardian who brought the child to the session.',
    hint: 'Select all that apply.',
    type: 'checkbox',
    required: true,
    showIf: attended,
    options: [
      { value: '1', label: 'Mother' },
      { value: '2', label: 'Father' },
      { value: '3', label: 'Friend' },
      { value: '4', label: 'Grandparent' },
      { value: '5', label: 'Aunt/Uncle' },
      { value: '6', label: 'Foster Parent' },
      { value: '7', label: 'Nanny' },
      { value: '8', label: 'Other' },
    ],
  },
  {
    key: 'parentOther', // parent_other_checkin
    label: 'Information of other personnel bringing the child to the session',
    type: 'text',
    showIf: a => attended(a) && (a.parents as string[]).includes('8'),
  },
  {
    key: 'otherChild', // otherchild_checkin
    label: 'Did the parent/guardian bring another child who is not a PWM participant?',
    type: 'radio',
    required: true,
    showIf: attended,
    options: [
      { value: '1', label: 'Yes' },
      { value: '2', label: 'No' },
    ],
  },
  {
    key: 'otherChildRel', // otherkidrel_checkin
    label: "Please indicate the other child's name and relationship with the parent.",
    type: 'textarea',
    showIf: a => attended(a) && a.otherChild === '1',
  },
  {
    key: 'agency', // agency_checkin
    label: "If applicable, please indicate the name of external agency that joins today's session.",
    type: 'text',
  },
  { key: 'notes', label: 'Notes', type: 'textarea' }, // notes_checkin
]

const blank = (): Answers =>
  Object.fromEntries(QUESTIONS.map(q => [q.key, q.type === 'checkbox' ? [] : '']))

const answers = reactive<Answers>(blank())
const tried = ref(false)
const saving = ref(false)
const saveError = ref('')
const editing = ref(false)

// Reset only when the child or week changes, so the 15-second refresh doesn't wipe answers
watch(
  [() => props.participant.id, () => props.participant.week],
  () => {
    Object.assign(answers, blank(), props.initial ?? {})
    tried.value = false
    saveError.value = ''
    editing.value = false
  },
  { immediate: true },
)

const visible = computed(() => QUESTIONS.filter(q => !q.showIf || q.showIf(answers)))
const isEmpty = (v: Answer | undefined) => (Array.isArray(v) ? v.length === 0 : !v)

// Hidden questions are never required
const missingRequired = computed(() =>
  visible.value.filter(q => q.required && isEmpty(answers[q.key])).map(q => q.key),
)
const isMissing = (key: string) => tried.value && missingRequired.value.includes(key)
const locked = computed(() => props.participant.checkedIn && !editing.value)

async function submit() {
  tried.value = true
  saveError.value = ''
  if (missingRequired.value.length) return
  saving.value = true
  try {
    await $fetch('/api/attendance/weeklyCheckInForm', {
      method: 'POST',
      body: {
        id: props.participant.id,
        semester: props.participant.semester,
        location: props.participant.location,
        week: props.participant.week,
        answers: { ...answers },
      },
    })
    editing.value = false
    emit('saved', { ...answers })
  } catch (err: any) {
    saveError.value = err?.data?.statusMessage ?? 'An error occurred while saving.'
  } finally {
    saving.value = false
  }
}

const inputClass =
  'mt-2 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-brand-orange focus:outline-none'
</script>

<template>
  <div class="flex flex-col gap-4">
    <div
      v-if="participant.checkedIn && !editing"
      class="flex items-center justify-between rounded-md bg-green-50 px-4 py-3 text-sm text-green-800"
    >
      <span>Week {{ participant.week }} attendance recorded.</span>
      <button type="button" class="font-medium underline" @click="editing = true">Edit</button>
    </div>

    <form class="flex flex-col gap-6" novalidate @submit.prevent="submit">
      <fieldset :disabled="locked || saving" class="flex flex-col gap-6 disabled:opacity-70">
        <div v-for="q in visible" :key="q.key">
          <!-- Radio / checkbox -->
          <template v-if="q.type === 'radio' || q.type === 'checkbox'">
            <p class="text-sm" :class="isMissing(q.key) ? 'text-red-600' : 'text-neutral-800'">
              {{ q.label }}
            </p>
            <p v-if="q.hint" class="text-xs text-neutral-500">{{ q.hint }}</p>
            <p v-if="q.required" class="mb-2 text-[10px] text-red-600">* Required</p>
            <label
              v-for="opt in q.options"
              :key="opt.value"
              class="flex cursor-pointer items-center gap-2 py-1 text-xs text-neutral-600"
            >
              <input
                v-model="answers[q.key]"
                :type="q.type"
                :name="`${q.key}-${participant.id}`"
                :value="opt.value"
                class="accent-brand-orange"
              />
              {{ opt.label }}
            </label>
          </template>

          <!-- Text / textarea -->
          <label v-else class="block text-sm text-neutral-800">
            {{ q.label }}
            <input v-if="q.type === 'text'" v-model="answers[q.key]" type="text" :class="inputClass" />
            <textarea v-else v-model="answers[q.key]" rows="3" :class="inputClass" />
          </label>
        </div>
      </fieldset>

      <p v-if="tried && missingRequired.length" class="text-xs text-red-600">
        Please answer the required questions.
      </p>
      <p v-if="saveError" class="text-xs text-red-600">{{ saveError }}</p>

      <div v-if="!locked" class="flex gap-2">
        <button
          type="submit"
          :disabled="saving"
          class="flex-1 rounded-md bg-brand-orange py-2.5 font-medium text-white disabled:opacity-60"
        >
          {{ saving ? 'Saving…' : participant.checkedIn ? 'Save Changes' : (submitLabel ?? 'Check In') }}
        </button>
        <button
          v-if="editing"
          type="button"
          class="rounded-md border border-neutral-300 px-4 py-2.5 text-sm"
          @click="editing = false"
        >
          Cancel
        </button>
      </div>
    </form>
  </div>
</template>