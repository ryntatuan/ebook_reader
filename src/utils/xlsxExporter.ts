import ExcelJS from 'exceljs'
import type { Book, CamouflageTemplate, Chapter } from '../types/book'
import {
  BOSS_SHEET_COL_HEADERS,
  BOSS_SHEET_ROWS,
  BOSS_SHEET_TITLE,
  CLEAN_MODE_COLUMN,
  TEMPLATE_COLUMNS,
  generateFakeRowCells,
} from './bapmData'
import {
  createChapterLookup,
  findTocChapterIndex,
  resolveRowTargetChapterFast,
  type ChapterLookup,
} from './chapterMatch'

export type ExportTemplateOption = CamouflageTemplate | 'clean'
export type ExportSheetMode = 'per_chapter' | 'single_sheet'

export interface XlsxExportOptions {
  fileName: string
  template: ExportTemplateOption
  chapterStart: number
  chapterEnd: number
  sheetMode: ExportSheetMode
  disguiseSheetNames: boolean
  includeExecutiveSummary: boolean
  storyColWidthPx?: number
}

export interface XlsxExportProgress {
  phase: 'building' | 'compressing' | 'done'
  current: number
  total: number
  percent: number
  message: string
}

function getExcelJS(): typeof ExcelJS {
  const mod = ExcelJS as unknown as { default?: typeof ExcelJS; Workbook?: typeof ExcelJS.Workbook }
  if (mod.Workbook) return ExcelJS
  if (mod.default) return mod.default
  return ExcelJS
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

/**
 * Formats an internal Excel worksheet hyperlink such as #'Sprint_02'!A1.
 */
export function formatExcelSheetRef(sheetName: string, cellRef = 'A1'): string {
  const escaped = sheetName.replace(/'/g, "''")
  return `#'${escaped}'!${cellRef}`
}

/**
 * Sanitizes an Excel worksheet name:
 * - Strips forbidden characters \ / ? * [ ] :
 * - Strips leading/trailing apostrophes
 * - Truncates to <= 31 characters
 * - Deduplicates case-insensitively against usedLowerNames
 */
export function sanitizeSheetName(raw: string, usedLowerNames: Set<string>): string {
  let cleaned = raw
    .replace(/[\\/?*[\]:]/g, '_')
    .replace(/^'+|'+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) cleaned = 'Sheet'
  if (cleaned.length > 31) cleaned = cleaned.slice(0, 31).trim()

  let candidate = cleaned
  let counter = 2
  while (usedLowerNames.has(candidate.toLowerCase())) {
    const suffix = `_${counter}`
    const maxBase = 31 - suffix.length
    candidate = `${cleaned.slice(0, maxBase).trim()}${suffix}`
    counter++
  }

  usedLowerNames.add(candidate.toLowerCase())
  return candidate
}

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFD4D4D4' } },
  left: { style: 'thin', color: { argb: 'FFD4D4D4' } },
  bottom: { style: 'thin', color: { argb: 'FFD4D4D4' } },
  right: { style: 'thin', color: { argb: 'FFD4D4D4' } },
}

function addExecutiveSummarySheet(
  workbook: ExcelJS.Workbook,
  usedLowerNames: Set<string>,
): ExcelJS.Worksheet {
  const sheetName = sanitizeSheetName(BOSS_SHEET_TITLE, usedLowerNames)
  const ws = workbook.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 1 }],
  })

  ws.columns = BOSS_SHEET_COL_HEADERS.map((col) => ({
    key: col.letter,
    width: col.excelWidth,
  }))

  BOSS_SHEET_ROWS.forEach((rowCells, idx) => {
    const row = ws.addRow(rowCells.map((c) => c.value))
    row.height = idx === 0 ? 24 : 20

    rowCells.forEach((cellDef, colIdx) => {
      const cell = row.getCell(colIdx + 1)
      cell.font = {
        name: 'Calibri',
        size: 11,
        bold: Boolean(cellDef.bold),
        color:
          cellDef.tone === 'header'
            ? { argb: 'FFFFFFFF' }
            : cellDef.tone === 'good'
              ? { argb: 'FF107C10' }
              : cellDef.tone === 'warn'
                ? { argb: 'FFB45309' }
                : { argb: 'FF252423' },
      }
      cell.alignment = {
        vertical: 'middle',
        horizontal: cellDef.align || 'left',
        wrapText: true,
      }
      if (cellDef.tone === 'header') {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF217346' },
        }
      } else if (cellDef.tone === 'section') {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE9ECEF' },
        }
      } else if (cellDef.tone === 'good') {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFEAF5EA' },
        }
      } else if (cellDef.tone === 'warn') {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFEF3C7' },
        }
      }
      if (cellDef.tone !== 'muted') {
        cell.border = THIN_BORDER
      }
    })
  })

  return ws
}

function configureWorksheet(
  ws: ExcelJS.Worksheet,
  template: ExportTemplateOption,
  storyColWidthPx?: number,
): { columns: typeof CLEAN_MODE_COLUMN[]; storyColIndex: number } {
  const baseColumns =
    template === 'clean'
      ? [
          {
            key: 'c0',
            letter: 'A',
            header: 'Section',
            widthPx: 140,
            excelWidth: 20,
            align: 'left' as const,
          },
          { ...CLEAN_MODE_COLUMN, key: 'c1', letter: 'B', header: 'Specification Content' },
        ]
      : TEMPLATE_COLUMNS[template]

  const customExcelWidth = storyColWidthPx
    ? Math.max(30, Math.min(180, Math.round(storyColWidthPx / 8.2)))
    : undefined

  const columns = customExcelWidth
    ? baseColumns.map((c) => (c.isStory ? { ...c, excelWidth: customExcelWidth } : c))
    : baseColumns

  ws.views = [{ state: 'frozen', ySplit: 1 }]
  ws.columns = columns.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.excelWidth,
  }))

  const headerRow = ws.getRow(1)
  headerRow.height = 24
  headerRow.eachCell((cell) => {
    cell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    }
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF217346' },
    }
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
    }
    cell.border = THIN_BORDER
  })

  const storyColIndex = columns.findIndex((c) => c.isStory)
  return { columns, storyColIndex }
}

function styleNavHeaderButton(
  ws: ExcelJS.Worksheet,
  colNum: number,
  label: string,
  hyperlink: string,
  tooltip: string,
) {
  ws.getColumn(colNum).width = 14
  const cell = ws.getRow(1).getCell(colNum)
  cell.value = { text: label, hyperlink, tooltip }
  cell.font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    underline: true,
    color: { argb: 'FFFFFFFF' },
  }
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1A5C38' },
  }
  cell.alignment = {
    vertical: 'middle',
    horizontal: 'center',
  }
  cell.border = THIN_BORDER
}

function appendChapterRows(
  ws: ExcelJS.Worksheet,
  book: Book,
  lookup: ChapterLookup,
  template: ExportTemplateOption,
  columns: typeof CLEAN_MODE_COLUMN[],
  storyColIndex: number,
  chapter: Chapter,
  resolveLinksForThisChapter: boolean,
  resolveHyperlink?: (targetChapterIdx: number) => { hyperlink: string; tooltip: string } | null,
): void {
  const storyExcelWidth = columns[storyColIndex]?.excelWidth || (template === 'clean' ? 100 : 74)
  const approxCharsPerLine = Math.max(35, Math.round(storyExcelWidth * 0.92))

  chapter.paragraphs.forEach((paragraph, rowIdx) => {
    let values: string[]
    if (template === 'clean') {
      values = [
        rowIdx === 0 ? chapter.title : `Row-${String(rowIdx + 1).padStart(3, '0')}`,
        paragraph,
      ]
    } else {
      values = generateFakeRowCells(template, chapter.index, rowIdx)
      values[storyColIndex] = paragraph
    }

    const row = ws.addRow(values)
    const lineCount = Math.max(1, Math.ceil(paragraph.length / approxCharsPerLine))
    row.height = Math.max(20, Math.min(320, lineCount * 15.5 + 6))

    const targetChapterIdx =
      resolveLinksForThisChapter && resolveHyperlink
        ? resolveRowTargetChapterFast(book, lookup, chapter.index, rowIdx)
        : null
    const linkTarget =
      targetChapterIdx !== null && resolveHyperlink ? resolveHyperlink(targetChapterIdx) : null

    row.eachCell((cell, colNumber) => {
      const colDef = columns[colNumber - 1]
      const isLinkedStoryCell = colNumber - 1 === storyColIndex && linkTarget !== null

      if (isLinkedStoryCell && linkTarget) {
        cell.value = {
          text: paragraph,
          hyperlink: linkTarget.hyperlink,
          tooltip: linkTarget.tooltip,
        }
        cell.font = {
          name: 'Calibri',
          size: 11,
          underline: true,
          color: { argb: 'FF1F4E79' },
        }
      } else {
        cell.font = {
          name: 'Calibri',
          size: 11,
          color: { argb: 'FF1F2328' },
        }
      }

      cell.alignment = {
        vertical: 'top',
        horizontal: colDef?.align || 'left',
        wrapText: true,
      }
      cell.border = THIN_BORDER
    })
  })
}

interface WorkbookBuildContext {
  workbook: ExcelJS.Workbook
  lookup: ChapterLookup
  tocChapterIdx: number | null
  selectedChapters: Chapter[]
  options: XlsxExportOptions
  execSummaryWs: ExcelJS.Worksheet | null
  usedLowerNames: Set<string>
}

function initWorkbookContext(book: Book, options: XlsxExportOptions): WorkbookBuildContext {
  const Excel = getExcelJS()
  const workbook = new Excel.Workbook()
  workbook.creator = 'Enterprise PMO Suite'
  workbook.created = new Date()

  const start = Math.max(0, options.chapterStart)
  const end = Math.min(book.chapters.length - 1, options.chapterEnd)
  const selectedChapters = book.chapters.slice(start, end + 1)

  if (selectedChapters.length === 0) {
    throw new Error('Không có chương nào nằm trong phạm vi xuất file.')
  }

  const usedLowerNames = new Set<string>()
  const lookup = createChapterLookup(book)
  const tocChapterIdx = findTocChapterIndex(book)

  const execSummaryWs = options.includeExecutiveSummary
    ? addExecutiveSummarySheet(workbook, usedLowerNames)
    : null

  return {
    workbook,
    lookup,
    tocChapterIdx,
    selectedChapters,
    options,
    execSummaryWs,
    usedLowerNames,
  }
}

function addPerChapterSheet(
  ctx: WorkbookBuildContext,
  book: Book,
  ch: Chapter,
  idx: number,
  chapterIndexToSheetName: Map<number, string>,
  backSheetName: string,
) {
  const sheetName = chapterIndexToSheetName.get(ch.index)!
  const ws = ctx.workbook.addWorksheet(sheetName)
  const { columns, storyColIndex } = configureWorksheet(
    ws,
    ctx.options.template,
    ctx.options.storyColWidthPx,
  )

  const isTocOrLinked = ch.index === ctx.tocChapterIdx || Boolean(ch.paragraphLinks)

  appendChapterRows(
    ws,
    book,
    ctx.lookup,
    ctx.options.template,
    columns,
    storyColIndex,
    ch,
    isTocOrLinked,
    (targetIdx) => {
      const targetSheetName = chapterIndexToSheetName.get(targetIdx)
      if (!targetSheetName) return null
      return {
        hyperlink: formatExcelSheetRef(targetSheetName, 'A1'),
        tooltip: `Click to open ${targetSheetName}`,
      }
    },
  )

  const nextChapter = idx + 1 < ctx.selectedChapters.length ? ctx.selectedChapters[idx + 1] : null
  const nextSheetName = nextChapter ? chapterIndexToSheetName.get(nextChapter.index) : undefined

  if (ch.index !== ctx.tocChapterIdx) {
    styleNavHeaderButton(
      ws,
      columns.length + 1,
      '← Index',
      formatExcelSheetRef(backSheetName, 'A1'),
      `Back to ${backSheetName}`,
    )

    if (nextSheetName) {
      styleNavHeaderButton(
        ws,
        columns.length + 2,
        'Next →',
        formatExcelSheetRef(nextSheetName, 'A1'),
        `Open ${nextSheetName}`,
      )
    }

    const footerRow = ws.addRow([])
    footerRow.height = 22
    const backFooterCell = footerRow.getCell(storyColIndex + 1)
    backFooterCell.value = {
      text: `← Back to ${backSheetName}`,
      hyperlink: formatExcelSheetRef(backSheetName, 'A1'),
      tooltip: `Return to ${backSheetName}`,
    }
    backFooterCell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      underline: true,
      color: { argb: 'FF217346' },
    }
    backFooterCell.border = THIN_BORDER

    if (nextSheetName) {
      const nextFooterCell = footerRow.getCell(storyColIndex + 2)
      nextFooterCell.value = {
        text: `Next (${nextSheetName}) →`,
        hyperlink: formatExcelSheetRef(nextSheetName, 'A1'),
        tooltip: `Open ${nextSheetName}`,
      }
      nextFooterCell.font = {
        name: 'Calibri',
        size: 11,
        bold: true,
        underline: true,
        color: { argb: 'FF1F4E79' },
      }
      nextFooterCell.border = THIN_BORDER
    }
  }

  ws.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  }
}

function preparePerChapterSetup(ctx: WorkbookBuildContext) {
  const chapterIndexToSheetName = new Map<number, string>()
  for (const ch of ctx.selectedChapters) {
    const rawName = ctx.options.disguiseSheetNames ? ch.disguisedTitle : ch.title
    const sheetName = sanitizeSheetName(rawName, ctx.usedLowerNames)
    chapterIndexToSheetName.set(ch.index, sheetName)
  }

  const backSheetName =
    (ctx.tocChapterIdx !== null ? chapterIndexToSheetName.get(ctx.tocChapterIdx) : undefined) ||
    ctx.execSummaryWs?.name ||
    chapterIndexToSheetName.get(ctx.selectedChapters[0].index)!

  if (
    ctx.execSummaryWs &&
    ctx.tocChapterIdx !== null &&
    chapterIndexToSheetName.has(ctx.tocChapterIdx)
  ) {
    const tocName = chapterIndexToSheetName.get(ctx.tocChapterIdx)!
    styleNavHeaderButton(
      ctx.execSummaryWs,
      BOSS_SHEET_COL_HEADERS.length + 1,
      'Index →',
      formatExcelSheetRef(tocName, 'A1'),
      `Open ${tocName}`,
    )
  }

  return { chapterIndexToSheetName, backSheetName }
}

function prepareSingleSheetSetup(ctx: WorkbookBuildContext) {
  const rawName = ctx.options.disguiseSheetNames
    ? 'Master_Backlog'
    : ctx.options.fileName.replace(/\.xlsx$/i, '') || 'Book_Content'
  const sheetName = sanitizeSheetName(rawName, ctx.usedLowerNames)
  const ws = ctx.workbook.addWorksheet(sheetName)
  const { columns, storyColIndex } = configureWorksheet(
    ws,
    ctx.options.template,
    ctx.options.storyColWidthPx,
  )
  const storyLetter = columns[storyColIndex]?.letter || 'D'

  const chapterStartRow = new Map<number, number>()
  let cursorRow = 2
  for (const ch of ctx.selectedChapters) {
    chapterStartRow.set(ch.index, cursorRow)
    cursorRow += ch.paragraphs.length
  }

  const topTargetRow =
    ctx.tocChapterIdx !== null && chapterStartRow.has(ctx.tocChapterIdx)
      ? chapterStartRow.get(ctx.tocChapterIdx)!
      : 2
  styleNavHeaderButton(
    ws,
    columns.length + 1,
    '← Top / Index',
    formatExcelSheetRef(sheetName, `A${topTargetRow}`),
    'Jump back to Table of Contents / Top',
  )

  if (ctx.execSummaryWs) {
    styleNavHeaderButton(
      ctx.execSummaryWs,
      BOSS_SHEET_COL_HEADERS.length + 1,
      'Index →',
      formatExcelSheetRef(sheetName, `A${topTargetRow}`),
      `Open ${sheetName}`,
    )
  }

  return { sheetName, ws, columns, storyColIndex, storyLetter, chapterStartRow }
}

export function buildXlsxWorkbook(book: Book, options: XlsxExportOptions): ExcelJS.Workbook {
  const ctx = initWorkbookContext(book, options)

  if (options.sheetMode === 'single_sheet') {
    const { sheetName, ws, columns, storyColIndex, storyLetter, chapterStartRow } =
      prepareSingleSheetSetup(ctx)

    for (const ch of ctx.selectedChapters) {
      const isTocOrLinked = ch.index === ctx.tocChapterIdx || Boolean(ch.paragraphLinks)
      appendChapterRows(
        ws,
        book,
        ctx.lookup,
        options.template,
        columns,
        storyColIndex,
        ch,
        isTocOrLinked,
        (targetIdx) => {
          const targetRow = chapterStartRow.get(targetIdx)
          if (!targetRow) return null
          return {
            hyperlink: formatExcelSheetRef(sheetName, `${storyLetter}${targetRow}`),
            tooltip: `Jump to row ${targetRow}`,
          }
        },
      )
    }

    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: columns.length },
    }
  } else {
    const { chapterIndexToSheetName, backSheetName } = preparePerChapterSetup(ctx)
    ctx.selectedChapters.forEach((ch, idx) => {
      addPerChapterSheet(ctx, book, ch, idx, chapterIndexToSheetName, backSheetName)
    })
  }

  return ctx.workbook
}

async function buildXlsxWorkbookAsync(
  book: Book,
  options: XlsxExportOptions,
  onProgress?: (progress: XlsxExportProgress) => void,
): Promise<ExcelJS.Workbook> {
  const total = Math.max(1, options.chapterEnd - options.chapterStart + 1)
  onProgress?.({
    phase: 'building',
    current: 0,
    total,
    percent: 4,
    message: 'Đang khởi tạo cấu trúc sổ làm việc Excel...',
  })
  // Yield immediately so React paints the loading bar before any heavy work
  await yieldToMainThread()

  const ctx = initWorkbookContext(book, options)
  const actualTotal = ctx.selectedChapters.length
  let lastYieldTime = performance.now()

  if (options.sheetMode === 'single_sheet') {
    const { sheetName, ws, columns, storyColIndex, storyLetter, chapterStartRow } =
      prepareSingleSheetSetup(ctx)

    for (let idx = 0; idx < actualTotal; idx++) {
      const ch = ctx.selectedChapters[idx]
      const isTocOrLinked = ch.index === ctx.tocChapterIdx || Boolean(ch.paragraphLinks)

      appendChapterRows(
        ws,
        book,
        ctx.lookup,
        options.template,
        columns,
        storyColIndex,
        ch,
        isTocOrLinked,
        (targetIdx) => {
          const targetRow = chapterStartRow.get(targetIdx)
          if (!targetRow) return null
          return {
            hyperlink: formatExcelSheetRef(sheetName, `${storyLetter}${targetRow}`),
            tooltip: `Jump to row ${targetRow}`,
          }
        },
      )

      const now = performance.now()
      if ((idx + 1) % 25 === 0 || now - lastYieldTime > 20 || idx + 1 === actualTotal) {
        const pct = 5 + Math.round(((idx + 1) / actualTotal) * 75)
        onProgress?.({
          phase: 'building',
          current: idx + 1,
          total: actualTotal,
          percent: pct,
          message: `Đang ghi chương ${idx + 1} / ${actualTotal}...`,
        })
        await yieldToMainThread()
        lastYieldTime = performance.now()
      }
    }

    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: columns.length },
    }
  } else {
    const { chapterIndexToSheetName, backSheetName } = preparePerChapterSetup(ctx)

    for (let idx = 0; idx < actualTotal; idx++) {
      const ch = ctx.selectedChapters[idx]
      addPerChapterSheet(ctx, book, ch, idx, chapterIndexToSheetName, backSheetName)

      const now = performance.now()
      if ((idx + 1) % 20 === 0 || now - lastYieldTime > 20 || idx + 1 === actualTotal) {
        const pct = 5 + Math.round(((idx + 1) / actualTotal) * 75)
        onProgress?.({
          phase: 'building',
          current: idx + 1,
          total: actualTotal,
          percent: pct,
          message: `Đang tạo sheet ${idx + 1} / ${actualTotal}...`,
        })
        await yieldToMainThread()
        lastYieldTime = performance.now()
      }
    }
  }

  return ctx.workbook
}

export async function exportBookToXlsx(
  book: Book,
  options: XlsxExportOptions,
  onProgress?: (progress: XlsxExportProgress) => void,
): Promise<void> {
  const workbook = await buildXlsxWorkbookAsync(book, options, onProgress)
  const total = Math.max(1, options.chapterEnd - options.chapterStart + 1)

  onProgress?.({
    phase: 'compressing',
    current: total,
    total,
    percent: 85,
    message: 'Đang nén và đóng gói file .xlsx...',
  })
  await yieldToMainThread()

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })

  const finalName = options.fileName.toLowerCase().endsWith('.xlsx')
    ? options.fileName
    : `${options.fileName}.xlsx`

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = finalName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)

  onProgress?.({
    phase: 'done',
    current: total,
    total,
    percent: 100,
    message: 'Hoàn tất! File .xlsx đang được tải xuống.',
  })
}
