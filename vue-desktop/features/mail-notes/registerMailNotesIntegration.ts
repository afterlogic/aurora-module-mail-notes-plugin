import { useSettingsStore } from '@/commons/store'

import { useMailNotesEditor } from './composables/useMailNotesEditor'

let mailNotesIntegrationRegistered = false

export function registerMailNotesIntegration(): void {
  if (mailNotesIntegrationRegistered) {
    return
  }

  const settingsStore = useSettingsStore()

  if (!settingsStore.mailNotesModuleSettings.isAvailable) {
    return
  }

  mailNotesIntegrationRegistered = true
}

export function useMailNotesIntegration() {
  const settingsStore = useSettingsStore()

  if (!settingsStore.mailNotesModuleSettings.isAvailable) {
    return null
  }

  return useMailNotesEditor()
}
