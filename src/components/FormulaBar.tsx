import { useState } from 'react'
import { ArrowUpRight, ChevronDown, ChevronUp, CornerDownLeft } from 'lucide-react'
import type { DisplayMode } from '../types/book'

interface FormulaBarProps {
  cellAddress: string
  formulaText: string
  displayMode: DisplayMode
  bossMode: boolean
  maxRow: number
  onJumpToRowNumber: (oneBasedGridRow: number) => void
  linkedTarget?: { chapterIndex: number; label: string } | null
  onFollowLink?: (chapterIndex: number) => void
  canBackToToc?: boolean
  tocLabel?: string
  onBackToToc?: () => void
}

export function FormulaBar({
  cellAddress,
  formulaText,
  displayMode,
  bossMode,
  maxRow,
  onJumpToRowNumber,
  linkedTarget,
  onFollowLink,
  canBackToToc,
  tocLabel,
  onBackToToc,
}: FormulaBarProps) {
  const [manualExpanded, setManualExpanded] = useState<boolean | null>(null)
  const [editingAddress, setEditingAddress] = useState(false)
  const [draftAddress, setDraftAddress] = useState(cellAddress)

  const expanded =
    displayMode === 'formula' && !bossMode ? (manualExpanded ?? true) : (manualExpanded ?? false)

  function handleAddressSubmit() {
    setEditingAddress(false)
    const match = draftAddress.trim().match(/(\d+)/)
    if (match) {
      const rowNum = parseInt(match[1], 10)
      if (!Number.isNaN(rowNum) && rowNum >= 2 && rowNum <= maxRow + 1) {
        onJumpToRowNumber(rowNum)
        return
      }
    }
    setDraftAddress(cellAddress)
  }

  return (
    <div className="bg-white border-b border-[#d2d0ce] flex items-stretch shrink-0 text-[12px]">
      {/* Name Box */}
      <div className="w-[88px] shrink-0 border-r border-[#d2d0ce] flex items-center px-2 bg-white">
        {editingAddress ? (
          <input
            type="text"
            value={draftAddress}
            onChange={(e) => setDraftAddress(e.target.value)}
            onBlur={handleAddressSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddressSubmit()
              if (e.key === 'Escape') {
                e.stopPropagation()
                setDraftAddress(cellAddress)
                setEditingAddress(false)
              }
            }}
            autoFocus
            className="w-full text-center outline-none text-[#252423] font-medium bg-[#f3f2f1] rounded-[2px] py-0.5"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftAddress(cellAddress)
              setEditingAddress(true)
            }}
            title="Nhấp và nhập số dòng (ví dụ: D25) để nhảy nhanh"
            className="w-full text-center text-[#323130] font-medium hover:bg-[#f3f2f1] rounded-[2px] py-0.5 cursor-text"
          >
            {cellAddress}
          </button>
        )}
      </div>

      {/* fx Label */}
      <div className="w-[38px] shrink-0 border-r border-[#e1dfdd] flex items-start justify-center pt-1.5 text-[#605e5c] italic font-serif font-semibold select-none">
        fx
      </div>

      {/* Content Area */}
      <div
        className={`flex-1 px-2.5 py-1.5 excel-selectable text-[#252423] leading-relaxed overflow-y-auto ${
          expanded ? 'min-h-[54px] max-h-[120px]' : 'h-[28px] truncate whitespace-nowrap'
        }`}
      >
        {formulaText || '\u00A0'}
      </div>

      {/* Go to Linked Chapter Sheet action (when row matches a chapter/TOC entry) */}
      {!bossMode && linkedTarget && onFollowLink && (
        <button
          type="button"
          onClick={() => onFollowLink(linkedTarget.chapterIndex)}
          title={`Mở sheet ${linkedTarget.label} (Enter hoặc nhấp đúp vào dòng)`}
          className="px-2.5 border-l border-[#edebe9] bg-[#f3faf5] hover:bg-[#e6f4ea] text-[#217346] font-medium flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>Go to {linkedTarget.label}</span>
          <span className="text-[10px] text-[#605e5c] hidden sm:inline">(Enter)</span>
        </button>
      )}

      {/* Back to TOC / Index button */}
      {!bossMode && canBackToToc && onBackToToc && (
        <button
          type="button"
          onClick={onBackToToc}
          title="Quay lại trang Mục lục / Index (Alt+B hoặc Alt+Home)"
          className="px-2.5 border-l border-[#edebe9] bg-[#faf9f8] hover:bg-[#f3f2f1] text-[#323130] font-medium flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
        >
          <CornerDownLeft className="w-3.5 h-3.5 text-[#217346]" />
          <span>{tocLabel || 'Index'}</span>
        </button>
      )}

      {/* Expand / Collapse toggle */}
      <button
        type="button"
        onClick={() => setManualExpanded(!expanded)}
        title={expanded ? 'Thu gọn thanh công thức' : 'Mở rộng thanh công thức'}
        className="w-7 shrink-0 border-l border-[#edebe9] flex items-start justify-center pt-1.5 text-[#605e5c] hover:bg-[#f3f2f1] cursor-pointer"
      >
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>
    </div>
  )
}
