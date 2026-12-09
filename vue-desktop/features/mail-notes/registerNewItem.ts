import type { Router } from 'vue-router'

import { useAppNewItemStore } from '@/commons/store/appNewItem.store'
import { useSettingsStore } from '@/commons/store'
import { t } from '@/commons/i18n/i18n'
import { getMailPath } from '@/features/mail/config/hashModuleNames'
import { parseMailAccounts } from '@/features/mail/utils/parseMailAccounts'
import { getAccountHash } from '@/features/mail/utils/accountHash'
import { buildMailboxPath } from '@/features/mail/utils/mailFolderLinks'

import { MAIL_NOTES_CREATE_ACTION } from './composables/useMailNotesEditor'

export function registerMailNotesNewItem(router: Router): void {
  const settingsStore = useSettingsStore()

  if (!settingsStore.mailNotesModuleSettings.isAvailable) {
    return
  }

  const newItemStore = useAppNewItemStore()

  newItemStore.registerItem({
    id: 'mail-notes',
    title: t('MAILNOTESPLUGIN/ACTION_NEW_NOTE'),
    className: 'item_notes',
    order: 2,
    column: 1,
    handler: () => {
      const accounts = parseMailAccounts(settingsStore.get('Mail.Accounts'))
      const account = accounts[0]

      if (!account) {
        return
      }

      const accountHash = getAccountHash(account.AccountID, account.Email)
      const notesPath = buildMailboxPath(accountHash, 'Notes', {
        customAction: MAIL_NOTES_CREATE_ACTION,
      })

      if (router.currentRoute.value.path.startsWith(getMailPath())) {
        void router.push(notesPath)
        return
      }

      void router.push(getMailPath()).then(() => {
        void router.push(notesPath)
      })
    },
  })
}
