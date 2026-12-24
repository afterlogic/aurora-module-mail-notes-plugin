import type { DesktopModule } from '@/commons/desktopModules'
import { registerMailNotesIntegration } from '@/features/mail-notes/registerMailNotesIntegration'
import { registerMailNotesHeaderItem } from '@/features/mail-notes/registerHeader'
import { registerMailNotesNewItem } from '@/features/mail-notes/registerNewItem'

export default {
  registerMain() {
    registerMailNotesIntegration()
    registerMailNotesHeaderItem()
  },
  registerNewItems: registerMailNotesNewItem,
} satisfies DesktopModule
