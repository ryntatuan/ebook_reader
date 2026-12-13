import { useEffect, useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { Chapter, ReaderSettings } from '../types/book'
import {
  CLEAN_MODE_COLUMN,
  TEMPLATE_COLUMNS,
  generateFakeRowCells,
  generateStealthCellValue,
} from '../utils/bapmData'

interface SpreadsheetGridProps {
  chapter: Chapter
  activeRowIndex: number
  activeColIndex: number
  settings: ReaderSettings
  onSelectCell: (rowIndex: number, colIndex: number) => void
  onPrevChapter: (jumpToLastRow?: boolean) => void
  onNextChapter: () => void
  onResizeStoryCol?: (widthPx: number) => void
  resolveRowLink?: (rowIndex: number) => number | null
  onJumpToChapter?: (chapterIndex: number) => void
}

const ROW_NUM_WIDTH = 44
const MIN_STORY_COL_WIDTH = 320
const MAX_STORY_COL_WIDTH = 1400

export function SpreadsheetGrid({
  chapter,
  activeRowIndex,
  activeColIndex,
  settings,
  onSelectCell,
  onPrevChapter,
  onNextChapter,
  onResizeStoryCol,
  resolveRowLink,
  onJumpToChapter,
}: SpreadsheetGridProps) {
  const scrollParentRef = useRef<HTMLDivElement>(null)
  const [dragWidth, setDragWidth] = useState<number | null>(null)

  const columns = useMemo(() => {
    const base =
      settings.displayMode === 'clean' ? [CLEAN_MODE_COLUMN] : TEMPLATE_COLUMNS[settings.template]
    const customWidth = dragWidth ?? settings.storyColWidthPx
    if (!customWidth) return base
    const clamped = Math.max(MIN_STORY_COL_WIDTH, Math.min(MAX_STORY_COL_WIDTH, customWidth))
    return base.map((col) => (col.isStory ? { ...col, widthPx: clamped } : col))
  }, [settings.displayMode, settings.template, settings.storyColWidthPx, dragWidth])

  const storyColIndex = useMemo(() => {
    const idx = columns.findIndex((c) => c.isStory)
    return idx >= 0 ? idx : 0
  }, [columns])

  const scaleFactor = settings.zoom / 100
  const scaledFontSize = Math.round(settings.fontSize * scaleFactor)

  const totalWidth = useMemo(() => {
    return ROW_NUM_WIDTH + columns.reduce((acc, col) => acc + col.widthPx, 0)
  }, [columns])

  const storyColWidth = columns[storyColIndex]?.widthPx || 620

  const rowVirtualizer = useVirtualizer({
    count: chapter.paragraphs.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: (index) => {
      if (!settings.wrapText) return 26
      const text = chapter.paragraphs[index] || ''
      const charsPerLine = Math.max(35, Math.round(storyColWidth / 9))
      const lines = Math.max(1, Math.ceil(text.length / charsPerLine))
      return Math.max(26, lines * (scaledFontSize * 1.45) + 10)
    },
    overscan: 12,
  })

  // Scroll active row into view when activeRowIndex changes
  useEffect(() => {
    if (chapter.paragraphs.length === 0) return
    const clamped = Math.max(0, Math.min(activeRowIndex, chapter.paragraphs.length - 1))
    rowVirtualizer.scrollToIndex(clamped, { align: 'auto' })
  }, [activeRowIndex, chapter.id, chapter.paragraphs.length, rowVirtualizer])

  // Re-measure rows when wrap/font/zoom/displayMode/columnWidth changes
  useEffect(() => {
    rowVirtualizer.measure()
  }, [
    settings.wrapText,
    settings.fontSize,
    settings.zoom,
    settings.displayMode,
    storyColWidth,
    rowVirtualizer,
  ])

  function startColumnResize(e: React.MouseEvent, initialWidth: number) {
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX
    let latestWidth = initialWidth
    setDragWidth(initialWidth)

    function handleMouseMove(ev: MouseEvent) {
      const next = Math.max(
        MIN_STORY_COL_WIDTH,
        Math.min(MAX_STORY_COL_WIDTH, Math.round(initialWidth + (ev.clientX - startX))),
      )
      latestWidth = next
      setDragWidth(next)
    }

    function handleMouseUp() {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      setDragWidth(null)
      onResizeStoryCol?.(latestWidth)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
  }

  const borderClass = settings.showGridlines
    ? 'border-r border-b border-[#e1dfdd]'
    : 'border-r border-b border-transparent'

  return (
    <div
      ref={scrollParentRef}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
          return
        }
        const maxIdx = chapter.paragraphs.length - 1
        if (maxIdx < 0) return

        if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'J') {
          e.preventDefault()
          if (activeRowIndex >= maxIdx) {
            onNextChapter()
          } else {
            onSelectCell(activeRowIndex + 1, storyColIndex)
          }
        } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'K') {
          e.preventDefault()
          if (activeRowIndex <= 0) {
            onPrevChapter(true)
          } else {
            onSelectCell(activeRowIndex - 1, storyColIndex)
          }
        } else if (e.key === 'PageDown') {
          e.preventDefault()
          const next = Math.min(maxIdx, activeRowIndex + 12)
          onSelectCell(next, storyColIndex)
        } else if (e.key === 'PageUp') {
          e.preventDefault()
          const prev = Math.max(0, activeRowIndex - 12)
          onSelectCell(prev, storyColIndex)
        } else if (e.altKey && e.key === 'ArrowLeft') {
          e.preventDefault()
          onPrevChapter()
        } else if (e.altKey && e.key === 'ArrowRight') {
          e.preventDefault()
          onNextChapter()
        } else if (e.key === 'Enter' && resolveRowLink && onJumpToChapter) {
          const targetIdx = resolveRowLink(activeRowIndex)
          if (targetIdx !== null) {
            e.preventDefault()
            onJumpToChapter(targetIdx)
          }
        }
      }}
      className="flex-1 overflow-auto bg-white relative outline-none"
    >
      <div style={{ minWidth: `${totalWidth}px` }} className="relative">
        {/* Sticky Top: Excel Column Letters (A, B, C...) + Frozen Header Row 1 */}
        <div className="sticky top-0 z-20 bg-[#f3f2f1] shadow-[0_1px_0_#d2d0ce]">
          {/* Column Letters */}
          <div className="flex h-[22px] bg-[#f3f2f1] border-b border-[#d2d0ce] text-[11px] text-[#605e5c] font-medium select-none">
            <div
              style={{ width: `${ROW_NUM_WIDTH}px` }}
              className="shrink-0 border-r border-[#d2d0ce] bg-[#f3f2f1] flex items-center justify-center sticky left-0 z-30"
            >
              <div className="w-0 h-0 border-b-[6px] border-l-[6px] border-b-[#b3b0ad] border-l-transparent ml-auto mr-1 mt-auto mb-1" />
            </div>
            {columns.map((col, cIdx) => {
              const isColActive = cIdx === activeColIndex
              return (
                <div
                  key={col.key}
                  style={{ width: `${col.widthPx}px` }}
                  className={`shrink-0 border-r border-[#d2d0ce] flex items-center justify-center relative ${
                    isColActive
                      ? 'bg-[#d7f0df] text-[#217346] font-semibold border-b-2 border-b-[#217346]'
                      : 'bg-[#f3f2f1]'
                  }`}
                >
                  {col.letter}
                  {col.isStory && (
                    <div
                      onMouseDown={(e) => startColumnResize(e, col.widthPx)}
                      title="Kéo để chỉnh độ rộng cột (cũng áp dụng khi xuất .xlsx)"
                      className="absolute right-0 top-0 bottom-0 w-[6px] cursor-col-resize hover:bg-[#217346]/40 z-20"
                    />
                  )}
                </div>
              )
            })}
          </div>

          {/* Row 1: Column Headers */}
          <div className="flex min-h-[26px] bg-[#f8f9fa] border-b border-[#c8c6c4] text-[12px] font-semibold text-[#323130] select-none">
            <div
              style={{ width: `${ROW_NUM_WIDTH}px` }}
              className="shrink-0 border-r border-[#d2d0ce] bg-[#f3f2f1] text-[#605e5c] text-[11px] font-normal flex items-center justify-center sticky left-0 z-30"
            >
              1
            </div>
            {columns.map((col) => (
              <div
                key={`hdr-${col.key}`}
                style={{ width: `${col.widthPx}px` }}
                className="shrink-0 border-r border-[#d2d0ce] px-2 py-1 flex items-center justify-between bg-[#f8f9fa]"
              >
                <span className="truncate">{col.header}</span>
                <span className="text-[9px] text-[#8a8886] border border-[#d2d0ce] bg-white px-0.5 rounded-[2px] leading-tight ml-1">
                  ▼
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Virtualized Data Rows */}
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            position: 'relative',
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const rowIndex = virtualRow.index
            const paragraph = chapter.paragraphs[rowIndex] || ''
            const isRowActive = rowIndex === activeRowIndex
            const gridRowNum = rowIndex + 2

            const fakeValues =
              settings.displayMode === 'clean'
                ? []
                : generateFakeRowCells(settings.template, chapter.index, rowIndex)

            return (
              <div
                key={virtualRow.key}
                data-index={rowIndex}
                ref={rowVirtualizer.measureElement}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className={`flex items-stretch ${
                  isRowActive ? 'bg-[#f8fcf9]' : 'bg-white hover:bg-[#faf9f8]'
                }`}
              >
                {/* Row Number */}
                <div
                  style={{ width: `${ROW_NUM_WIDTH}px` }}
                  onClick={() => onSelectCell(rowIndex, storyColIndex)}
                  className={`shrink-0 border-r border-b border-[#d2d0ce] text-[11px] flex items-start justify-center pt-1.5 select-none sticky left-0 z-10 cursor-pointer ${
                    isRowActive
                      ? 'bg-[#d7f0df] text-[#217346] font-bold border-r-2 border-r-[#217346]'
                      : 'bg-[#f3f2f1] text-[#605e5c]'
                  }`}
                >
                  {gridRowNum}
                </div>

                {/* Cells */}
                {columns.map((col, colIdx) => {
                  const isCellActive = isRowActive && colIdx === activeColIndex
                  const isStoryCol = Boolean(col.isStory)

                  let displayText = ''
                  if (isStoryCol) {
                    displayText =
                      settings.displayMode === 'formula'
                        ? generateStealthCellValue(chapter.index, rowIndex)
                        : paragraph
                  } else {
                    displayText = fakeValues[colIdx] || ''
                  }

                  const alignClass =
                    col.align === 'center'
                      ? 'text-center justify-center'
                      : col.align === 'right'
                        ? 'text-right justify-end'
                        : 'text-left'

                  // Status badge subtle coloring for authenticity in Table Mode
                  const isStatusLike =
                    !isStoryCol &&
                    (displayText === 'Approved' ||
                      displayText === 'Passed' ||
                      displayText === 'Done' ||
                      displayText === 'Verified' ||
                      displayText === 'P1 - Critical' ||
                      displayText === 'S1 - Blocker' ||
                      displayText === 'Critical')

                  const linkedChapterIdx = isStoryCol ? (resolveRowLink?.(rowIndex) ?? null) : null
                  const hasHyperlink =
                    linkedChapterIdx !== null && settings.displayMode !== 'formula'

                  return (
                    <div
                      key={`${rowIndex}-${col.key}`}
                      style={{
                        width: `${col.widthPx}px`,
                        fontSize: isStoryCol ? `${scaledFontSize}px` : `${Math.max(11, scaledFontSize - 1)}px`,
                      }}
                      title={
                        hasHyperlink
                          ? 'Nhấp đúp hoặc nhấn Enter để mở sheet chương này'
                          : undefined
                      }
                      onClick={() =>
                        onSelectCell(
                          rowIndex,
                          settings.displayMode === 'formula' ? storyColIndex : colIdx,
                        )
                      }
                      onDoubleClick={() => {
                        if (linkedChapterIdx !== null && onJumpToChapter) {
                          onJumpToChapter(linkedChapterIdx)
                        }
                      }}
                      className={`shrink-0 px-2 py-1 relative ${
                        hasHyperlink ? 'cursor-pointer hover:underline decoration-[#217346]/60' : 'cursor-cell'
                      } ${borderClass} ${alignClass} ${
                        isStoryCol
                          ? settings.wrapText
                            ? 'whitespace-pre-wrap break-words leading-[1.48]'
                            : 'truncate whitespace-nowrap'
                          : 'truncate whitespace-nowrap'
                      } ${
                        settings.mutedText
                          ? 'text-[#797775]'
                          : isStoryCol && settings.displayMode !== 'formula'
                            ? 'text-[#1f2328]'
                            : 'text-[#484644]'
                      } ${
                        isStatusLike && !settings.mutedText
                          ? displayText.includes('Critical') || displayText.includes('Blocker')
                            ? 'text-[#a4262c] font-medium'
                            : 'text-[#107c10] font-medium'
                          : ''
                      } ${
                        isCellActive
                          ? 'outline-2 -outline-offset-2 outline-[#217346] bg-white z-10'
                          : ''
                      }`}
                    >
                      {displayText}
                      {isCellActive && (
                        <span
                          aria-hidden="true"
                          className="w-[6px] h-[6px] bg-[#217346] border border-white absolute bottom-[-2px] right-[-2px]"
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>

        {/* Bottom Reading Hint */}
        <div className="px-14 py-6 text-[12px] text-[#797775] flex items-center gap-3 border-t border-[#edebe9] bg-[#faf9f8]">
          <span>
            Cuối chương: dùng <kbd className="px-1.5 py-0.5 bg-white border border-[#d2d0ce] rounded text-[11px]">Alt + →</kbd> hoặc chọn sheet tiếp theo ở thanh dưới.
          </span>
        </div>
      </div>
    </div>
  )
}
