import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'

import { t } from '@/commons/i18n/i18n'
import { useSettingsStore } from '@/commons/store'
import { refetchMailQueries } from '@/features/auto-refresh/utils/refetchMailQueries'
import { useMailMessageListContext } from '@/features/mail/composables/useMailMessageListContext'
import { useMailCurrentAccountId } from '@/features/mail/composables/useMailCurrentAccountId'
import { useMailLayoutMode } from '@/features/mail/composables/useMailLayoutMode'
import { useGetMailMessageQuery } from '@/features/mail/queries/getMessage.query'
import { getAccountHash } from '@/features/mail/utils/accountHash'
import { buildMailboxPath } from '@/features/mail/utils/mailFolderLinks'
import { parseMessageLongUid } from '@/features/mail/utils/mailMessageLinks'
import {
  removeMessagesFromMailMessagesCache,
  restoreMailMessagesCache,
  snapshotMailMessagesCache,
  getMailMessagesQueryKey,
} from '@/features/mail/utils/mailMessagesQueryCache'
import { parseMailMessageResponse } from '@/features/mail/utils/parseMailMessage'
import { registerSessionTimeoutSilentSave } from '@/commons/utils/sessionTimeoutSilentSave'

import { useSaveNoteMutation } from '../queries/saveNote.mutation'
import {
  encodeNoteTextForSave,
  getNoteTextFromMessageBody,
  getSubjectFromNoteText,
} from '../utils/noteText'
import {
  getNotesFolderFromTree,
  isNotesFolder,
  resolveNotesFolderFullName,
} from '../utils/notesFolder'

export const MAIL_NOTES_CREATE_ACTION = 'create-note'

export function useMailNotesEditor() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const settingsStore = useSettingsStore()
  const { isSeparatedLayout } = useMailLayoutMode()
  const {
    routeState,
    folderTree,
    queryParams,
    separatedMessageOpened,
    closeSeparatedMessage,
  } = useMailMessageListContext()
  const { currentAccount, currentAccountId } = useMailCurrentAccountId()

  const messageText = ref('')
  const savedMessageText = ref('')
  const savedMessageUid = ref('')
  const isSaving = ref(false)
  const textareaFocused = ref(false)

  const saveNoteMutation = useSaveNoteMutation()

  const notesSettings = computed(() => settingsStore.mailNotesModuleSettings)

  const isModuleAvailable = computed(() => notesSettings.value.isAvailable)

  const notesFolderFullName = computed(() => {
    const tree = folderTree.value

    if (!tree) {
      return 'Notes'
    }

    return resolveNotesFolderFullName(tree.namespaceFolder, tree.delimiter)
  })

  const currentFolder = computed(() => {
    const tree = folderTree.value
    const folderFullName = routeState.value.folderFullName

    if (!tree) {
      return null
    }

    return tree.namedCollection[folderFullName] ?? null
  })

  const isNotesFolderCurrent = computed(() =>
    isModuleAvailable.value &&
    isNotesFolder(currentFolder.value, notesFolderFullName.value),
  )

  const customAction = computed(() => routeState.value.customAction)

  const createMode = computed(
    () => isNotesFolderCurrent.value && customAction.value === MAIL_NOTES_CREATE_ACTION,
  )

  const selectedLongUid = computed(() => routeState.value.uid)

  const messageIdentifiers = computed(() => {
    const longUid = selectedLongUid.value

    if (!longUid) {
      return null
    }

    return parseMessageLongUid(longUid)
  })

  const messageQueryParams = computed(() => {
    const identifiers = messageIdentifiers.value
    const accountId = identifiers?.accountId ?? currentAccountId.value

    if (accountId == null || !identifiers || identifiers.uid === '') {
      return null
    }

    return {
      AccountID: accountId,
      Folder: identifiers.folder,
      Uid: identifiers.uid,
      MessageBodyTruncationThreshold:
        settingsStore.mailMessageViewerSettings.messageBodyTruncationThreshold,
    }
  })

  const messageQuery = useGetMailMessageQuery(messageQueryParams)

  const message = computed(() => {
    const raw = messageQuery.data.value
    const accountId = messageQueryParams.value?.AccountID

    if (raw == null || accountId == null) {
      return null
    }

    return parseMailMessageResponse(raw, accountId)
  })

  const isLoading = computed(
    () =>
      !createMode.value &&
      selectedLongUid.value !== '' &&
      message.value == null &&
      (messageQuery.isLoading.value || messageQuery.isFetching.value),
  )

  const isPaneVisible = computed(
    () => isNotesFolderCurrent.value && (createMode.value || selectedLongUid.value !== ''),
  )

  const isBackAvailable = computed(
    () => isSeparatedLayout.value && (selectedLongUid.value !== '' || createMode.value),
  )

  const saveButtonText = computed(() =>
    isSaving.value ? t('COREWEBCLIENT/ACTION_SAVE_IN_PROGRESS') : t('COREWEBCLIENT/ACTION_SAVE'),
  )

  function syncMessageTextFromMessage(): void {
    const currentMessage = message.value

    if (!currentMessage) {
      if (!createMode.value) {
        messageText.value = ''
        savedMessageText.value = ''
        savedMessageUid.value = ''
      }

      return
    }

    const body = currentMessage.isPlain
      ? currentMessage.plain || currentMessage.plainRaw
      : currentMessage.html

    const text = getNoteTextFromMessageBody(body, currentMessage.isPlain)

    messageText.value = text
    savedMessageText.value = text
    savedMessageUid.value = currentMessage.uid
  }

  function navigateToNotesFolder(options: { uid?: string; customAction?: string } = {}): void {
    const account = currentAccount.value

    if (!account) {
      return
    }

    const accountHash = getAccountHash(account.AccountID, account.Email)

    void router.push(
      buildMailboxPath(accountHash, notesFolderFullName.value, {
        filters: routeState.value.filters,
        sortBy:
          routeState.value.sortBy !== settingsStore.mailMessageListSettings.defaultSortBy
            ? routeState.value.sortBy
            : undefined,
        sortOrder:
          routeState.value.sortOrder !== settingsStore.mailMessageListSettings.defaultSortOrder
            ? routeState.value.sortOrder
            : undefined,
        page: routeState.value.page,
        search: routeState.value.search,
        uid: options.uid,
        customAction: options.customAction,
      }),
    )
  }

  function navigateToCreateNote(): void {
    if (isSeparatedLayout.value) {
      separatedMessageOpened.value = true
    }

    navigateToNotesFolder({ customAction: MAIL_NOTES_CREATE_ACTION })
  }

  async function saveNote(): Promise<void> {
    const accountId = currentAccountId.value
    const folderFullName = notesFolderFullName.value

    if (accountId == null || folderFullName === '' || isSaving.value) {
      return
    }

    const text = messageText.value
    const encodedText = encodeNoteTextForSave(text)
    const subject = getSubjectFromNoteText(text)
    const isCreate = createMode.value

    const queryKey = getMailMessagesQueryKey(queryParams.value)
    const snapshot = queryKey ? snapshotMailMessagesCache(queryClient, queryKey) : null

    if (!isCreate && message.value && queryKey && accountId != null) {
      removeMessagesFromMailMessagesCache(
        queryClient,
        queryKey,
        new Set([message.value.longUid]),
        accountId,
      )
    }

    isSaving.value = true
    savedMessageText.value = text

    try {
      const newUid = await saveNoteMutation.mutateAsync({
        AccountID: accountId,
        FolderFullName: folderFullName,
        Text: encodedText,
        Subject: subject,
        ...(isCreate ? {} : { MessageUid: message.value?.uid ?? savedMessageUid.value }),
      })

      await refetchMailQueries()

      const account = currentAccount.value

      if (!account) {
        return
      }

      const accountHash = getAccountHash(account.AccountID, account.Email)
      const longUid = `${accountId}/${folderFullName}/${newUid}`

      void router.push(
        buildMailboxPath(accountHash, folderFullName, {
          filters: routeState.value.filters,
          sortBy:
            routeState.value.sortBy !== settingsStore.mailMessageListSettings.defaultSortBy
              ? routeState.value.sortBy
              : undefined,
          sortOrder:
            routeState.value.sortOrder !== settingsStore.mailMessageListSettings.defaultSortOrder
              ? routeState.value.sortOrder
              : undefined,
          page: routeState.value.page,
          search: routeState.value.search,
          uid: longUid,
        }),
      )
    } catch {
      if (snapshot && queryKey) {
        restoreMailMessagesCache(queryClient, queryKey, snapshot)
      }
    } finally {
      isSaving.value = false
    }
  }

  function cancelEditing(): void {
    messageText.value = savedMessageText.value
    navigateToNotesFolder()
  }

  function executeBack(): void {
    closeSeparatedMessage()
    navigateToNotesFolder()
  }

  function onCtrlS(event: KeyboardEvent): void {
    if (!isPaneVisible.value) {
      return
    }

    if (
      isSeparatedLayout.value &&
      !separatedMessageOpened.value &&
      selectedLongUid.value === '' &&
      !createMode.value
    ) {
      return
    }

    event.preventDefault()
    void saveNote()
  }

  watch(
    () => message.value?.longUid,
    () => {
      syncMessageTextFromMessage()
    },
    { immediate: true },
  )

  watch(createMode, (isCreate) => {
    if (isCreate) {
      messageText.value = ''
      savedMessageText.value = ''
      savedMessageUid.value = ''
      textareaFocused.value = true
    }
  })

  watch(selectedLongUid, (uid) => {
    if (uid === '' && !createMode.value) {
      messageText.value = ''
      savedMessageText.value = ''
      savedMessageUid.value = ''
    }
  })

  watch(messageText, () => {
    textareaFocused.value = true
  })

  let unregisterSilentSave: (() => void) | null = null

  onMounted(() => {
    if (!isModuleAvailable.value) {
      return
    }

    document.documentElement.classList.add('MailNotesPlugin')

    unregisterSilentSave = registerSessionTimeoutSilentSave(() => {
      if (isPaneVisible.value && messageText.value !== savedMessageText.value) {
        return saveNote()
      }
    })

    document.addEventListener('keydown', onDocumentKeydown)
  })

  onUnmounted(() => {
    if (!isModuleAvailable.value) {
      return
    }

    document.documentElement.classList.remove('MailNotesPlugin')
    unregisterSilentSave?.()
    document.removeEventListener('keydown', onDocumentKeydown)
  })

  function onDocumentKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey && event.key.toLowerCase() === 's') {
      onCtrlS(event)
    }
  }

  return {
    notesSettings,
    notesFolderFullName,
    isNotesFolderCurrent,
    isPaneVisible,
    isLoading,
    isSaving,
    createMode,
    messageText,
    textareaFocused,
    saveButtonText,
    isBackAvailable,
    isSeparatedLayout,
    saveNote,
    cancelEditing,
    executeBack,
    navigateToCreateNote,
    getNotesFolderFromTree: () => getNotesFolderFromTree(folderTree.value),
  }
}
