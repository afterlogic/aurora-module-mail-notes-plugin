import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'

import { useAppHeaderStore } from '@/commons/store/appHeader.store'
import { useSettingsStore } from '@/commons/store'
import { getAccountHash } from '@/features/mail/utils/accountHash'
import { buildMailboxPath } from '@/features/mail/utils/mailFolderLinks'
import { useMailAccounts } from '@/features/mail/composables/useMailAccounts'
import { useMailCurrentAccountId } from '@/features/mail/composables/useMailCurrentAccountId'
import { resolveNotesFolderFullName } from './utils/notesFolder'

export const MAIL_NOTES_HEADER_ITEM_KEY = 'mail-notes'

export function registerMailNotesHeaderItem(): void {
  const settingsStore = useSettingsStore()

  if (
    !settingsStore.mailNotesModuleSettings.isAvailable ||
    !settingsStore.mailNotesModuleSettings.displayNotesButton
  ) {
    return
  }

  const headerStore = useAppHeaderStore()

  headerStore.registerSupplementalItem({
    itemKey: MAIL_NOTES_HEADER_ITEM_KEY,
    insertAfterModuleId: 'mail',
    type: 'link',
    linkTextKey: 'MAILNOTESPLUGIN/LABEL_FOLDER_NOTES',
    hash: '#/mail',
    className: 'notes',
  })
}

export function useMailNotesHeaderRegistration(): void {
  const settingsStore = useSettingsStore()

  if (
    !settingsStore.mailNotesModuleSettings.isAvailable ||
    !settingsStore.mailNotesModuleSettings.displayNotesButton
  ) {
    return
  }

  const headerStore = useAppHeaderStore()
  const route = useRoute()
  const { accounts } = useMailAccounts()
  const { currentAccount } = useMailCurrentAccountId()

  const notesFolderFullName = computed(() => resolveNotesFolderFullName('', '/'))

  watch(
    [currentAccount, () => route.path, accounts],
    () => {
      const account = currentAccount.value

      if (!account) {
        return
      }

      const accountHash = getAccountHash(account.AccountID, account.Email)
      const notesHash = `#${buildMailboxPath(accountHash, notesFolderFullName.value).replace(/^\//, '')}`
      const mailInboxHash = `#${buildMailboxPath(accountHash, 'INBOX').replace(/^\//, '')}`

      headerStore.updateSupplementalItem(MAIL_NOTES_HEADER_ITEM_KEY, {
        hash: notesHash,
      })

      headerStore.updateItem('mail', {
        excludedHashes: [notesHash],
        hash: mailInboxHash,
      })
    },
    { immediate: true },
  )
}
