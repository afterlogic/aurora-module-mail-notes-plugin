import { htmlToPlain, plainToHtml } from '@/features/mail-compose/utils/composeText'

export function getSubjectFromNoteText(text: string): string {
  const lines = text.split(/\r\n|\n/)
  const firstNonEmptyLine = lines.find((line) => line.trim() !== '') ?? ''
  let subject = firstNonEmptyLine.trim()

  if (subject.length > 50) {
    subject = subject.substring(0, 50)
  }

  return subject
}

export function encodeNoteTextForSave(text: string): string {
  return plainToHtml(text)
}

export function getNoteTextFromMessageBody(body: string, isPlain: boolean): string {
  if (isPlain) {
    return body
  }

  return htmlToPlain(body)
}
