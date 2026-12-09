import { useMutation } from '@tanstack/vue-query'

import { getAjax } from '@/api/ajax'
import { isFailedApiResult, shouldDisplayApiError } from '@/api/processApiResponse'
import { showErrorByCode } from '@/commons/utils/apiErrors'
import { t } from '@/commons/i18n/i18n'

export interface SaveNoteParams {
  AccountID: number
  FolderFullName: string
  Text: string
  Subject: string
  MessageUid?: string
}

export function useSaveNoteMutation() {
  return useMutation({
    mutationFn: async (params: SaveNoteParams) => {
      const response = await getAjax().post({
        module: 'MailNotesPlugin',
        method: 'SaveNote',
        parameters: params,
      })

      if (isFailedApiResult(response.Result)) {
        if (shouldDisplayApiError(response.ErrorCode)) {
          showErrorByCode(response, t('MAILNOTESPLUGIN/ERROR_NOTE_SAVING'))
        }

        throw new Error('SaveNote API request failed')
      }

      return response.Result as number
    },
  })
}
