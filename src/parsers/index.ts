import type { Book } from '../types/book'
import { parseAzw3File } from './azw3Parser'
import { parseEpubFile } from './epubParser'

const BAPM_SHEET_PREFIXES = [
  'Sprint',
  'Req_Spec',
  'UAT_Batch',
  'API_Map',
  'Backlog',
  'Release',
  'CR_Log',
  'Arch_Notes',
]

export function generateDisguisedSheetTitle(index: number): string {
  const num = String(index + 1).padStart(2, '0')
  if (index < 12) {
    return `Sprint_${num}`
  }
  const prefix = BAPM_SHEET_PREFIXES[index % BAPM_SHEET_PREFIXES.length]
  return `${prefix}_${num}`
}

export async function parseEbookFile(file: File): Promise<Book> {
  const lower = file.name.toLowerCase()

  if (lower.endsWith('.epub')) {
    return parseEpubFile(file, generateDisguisedSheetTitle)
  }

  if (lower.endsWith('.azw3') || lower.endsWith('.mobi') || lower.endsWith('.kf8')) {
    return parseAzw3File(file, generateDisguisedSheetTitle)
  }

  throw new Error('Định dạng không hỗ trợ. Vui lòng chọn file .epub hoặc .azw3.')
}
