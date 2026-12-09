import type { MailNotesModuleSettings } from '@/commons/store/settings.store'
import type { MailFolder, MailFolderTree } from '@/features/mail/utils/mailFolder'

export const NOTES_FOLDER_NAME = 'Notes'

export function resolveNotesFolderFullName(
  namespaceFolder: string,
  delimiter: string,
): string {
  if (namespaceFolder !== '') {
    return `${namespaceFolder}${delimiter}${NOTES_FOLDER_NAME}`
  }

  return NOTES_FOLDER_NAME
}

export function isNotesFolderName(folderName: string): boolean {
  return folderName === NOTES_FOLDER_NAME
}

export function isNotesFolder(
  folder: MailFolder | null | undefined,
  notesFolderFullName: string,
): boolean {
  if (!folder) {
    return false
  }

  return (
    folder.isNotesStorage ||
    folder.fullName === notesFolderFullName ||
    folder.name === NOTES_FOLDER_NAME
  )
}

export function isNotesFolderRoute(folderFullName: string): boolean {
  return (
    folderFullName === NOTES_FOLDER_NAME ||
    folderFullName.endsWith(`${NOTES_FOLDER_NAME}`) ||
    folderFullName.endsWith(`/Notes`)
  )
}

export function applyNotesFolderProperties(
  tree: MailFolderTree | null,
  settings: MailNotesModuleSettings,
): MailFolderTree | null {
  if (!tree || !settings.isAvailable) {
    return tree
  }

  const notesFolderFullName = resolveNotesFolderFullName(tree.namespaceFolder, tree.delimiter)

  function walk(folder: MailFolder): void {
    if (folder.fullName === notesFolderFullName || isNotesFolderName(folder.name)) {
      folder.isNotesStorage = true
    }

    for (const child of folder.children) {
      walk(child)
    }
  }

  for (const folder of tree.collection) {
    walk(folder)
  }

  return tree
}

export function getNotesFolderFromTree(
  tree: MailFolderTree | null,
): MailFolder | null {
  if (!tree) {
    return null
  }

  const notesFolderFullName = resolveNotesFolderFullName(tree.namespaceFolder, tree.delimiter)

  return tree.namedCollection[notesFolderFullName] ?? null
}
