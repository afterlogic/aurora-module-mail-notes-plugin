<script setup lang="ts">
import { t } from '@/commons/i18n/i18n'

import { useMailNotesEditor } from '../composables/useMailNotesEditor'

const {
  isBackAvailable,
  isPaneVisible,
  isLoading,
  messageText,
  saveButtonText,
  saveNote,
  cancelEditing,
  executeBack,
} = useMailNotesEditor()
</script>

<template>
  <div
    v-if="isBackAvailable"
    class="panel_top message_header"
  >
    <div class="header_content clearfix">
      <div class="header_row">
        <div class="toolbar">
          <span class="content">
            <span
              class="item back"
              v-tooltip="'COREWEBCLIENT/ACTION_BACK'"
              @click="executeBack()"
            >
              <span class="icon"></span>
              <span class="text">{{ t('COREWEBCLIENT/ACTION_BACK') }}</span>
            </span>
          </span>
        </div>
      </div>
    </div>
  </div>

  <div v-if="isPaneVisible" class="panel_center notes_container">
    <div v-if="isLoading" class="message_body_info">
      {{ t('COREWEBCLIENT/INFO_LOADING') }}
    </div>
    <textarea
      v-else
      v-model="messageText"
      class="note_edit"
      data-test-id="mail-note-body"
      :placeholder="t('MAILNOTESPLUGIN/PLACEHOLDER_EMPTY_NOTE')"
    ></textarea>
  </div>

  <div v-if="isPaneVisible" class="panel_bottom notes_container">
    <div v-if="!isLoading" class="buttons">
      <span class="button" data-test-id="mail-note-save" @click="saveNote()">{{ saveButtonText }}</span>
      <span class="button contour_button" @click="cancelEditing()">
        {{ t('COREWEBCLIENT/ACTION_CANCEL') }}
      </span>
      <span class="text hint">{{ t('MAILNOTESPLUGIN/LABEL_SAVE_HOTKEY') }}</span>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: 'MailNotesPane',
}
</script>
