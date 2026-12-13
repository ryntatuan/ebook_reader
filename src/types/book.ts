export type DisplayMode = 'table' | 'formula' | 'clean'

export type CamouflageTemplate = 'requirements' | 'uat_defects' | 'raid_log'

export interface Chapter {
  id: string
  index: number
  title: string
  disguisedTitle: string
  paragraphs: string[]
  paragraphLinks?: Record<number, number>
}

export interface Book {
  id: string
  title: string
  author: string
  format: 'epub' | 'azw3'
  fileName: string
  addedAt: number
  chapters: Chapter[]
  totalParagraphs: number
}

export interface BookMeta {
  id: string
  title: string
  author: string
  format: 'epub' | 'azw3'
  fileName: string
  addedAt: number
  chapterCount: number
  totalParagraphs: number
}

export interface ReadingProgress {
  bookId: string
  chapterIndex: number
  rowIndex: number
  updatedAt: number
}

export interface ReaderSettings {
  displayMode: DisplayMode
  template: CamouflageTemplate
  disguiseTabTitle: boolean
  customWorkbookName: string
  disguiseSheetNames: boolean
  fontSize: number
  wrapText: boolean
  mutedText: boolean
  showGridlines: boolean
  zoom: number
  storyColWidthPx?: number
}

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  displayMode: 'table',
  template: 'requirements',
  disguiseTabTitle: true,
  customWorkbookName: 'Q4_IT_BA_Requirements_Master_2026.xlsx',
  disguiseSheetNames: true,
  fontSize: 13,
  wrapText: true,
  mutedText: false,
  showGridlines: true,
  zoom: 100,
}
