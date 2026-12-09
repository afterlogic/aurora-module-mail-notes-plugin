<script setup lang="ts">
import { computed } from 'vue'

import { formatMailMessageDate } from '@/features/mail/utils/formatMailMessageDate'
import type { MailMessageListItemView } from '@/features/mail/utils/mailMessage'

const props = defineProps<{
  message: MailMessageListItemView
  getSubjectForDisplay: (subject: string) => string
}>()

const emit = defineEmits<{
  click: [event: MouseEvent]
  dblclick: [event: MouseEvent]
  'checkbox-click': [event: MouseEvent]
}>()

const displayDate = computed(() => formatMailMessageDate(props.message.timeStampInUtc))
</script>

<template>
  <div
    class="item dragHandle"
    :class="{
      unseen: !message.seen,
      selected: message.selected,
      checked: message.checked,
      forwarded: message.forwarded,
      answered: message.answered,
      deleted: message.deleted || message.threadHideAnimation,
      nosubject: message.subject.trim() === '',
      threaded: message.threadPart,
      show: message.threadShowAnimation,
    }"
    @click="emit('click', $event)"
    @dblclick="emit('dblclick', $event)"
  >
    <div class="item_content">
      <span class="controls">
        <span
          class="custom_checkbox"
          :class="{ checked: message.checked }"
          @click="emit('checkbox-click', $event)"
        >
          <span class="icon"></span>
        </span>
      </span>
      <span class="data">
        <span class="date">{{ displayDate }}</span>
        <span class="subject fadeout">
          <span>{{ getSubjectForDisplay(message.subject) }}</span>
        </span>
      </span>
      <div class="separator"></div>
    </div>
  </div>
</template>
