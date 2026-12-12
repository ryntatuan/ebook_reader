import { useState } from 'react'
import { BookOpen, Keyboard, X } from 'lucide-react'
import type { Book } from '../types/book'

interface JumpModalProps {
  isOpen: boolean
  book: Book | null
  currentChapterIndex: number
  currentRowIndex: number
  onClose: () => void
  onJump: (chapterIndex: number, rowIndex: number) => void
}

export function JumpModal(props: JumpModalProps) {
  if (!props.isOpen || !props.book) return null
  return (
    <JumpModalContent
      key={`${props.book.id}-${props.currentChapterIndex}-${props.currentRowIndex}`}
      {...props}
      book={props.book}
    />
  )
}

function JumpModalContent({
  book,
  currentChapterIndex,
  currentRowIndex,
  onClose,
  onJump,
}: Omit<JumpModalProps, 'book' | 'isOpen'> & { book: Book }) {
  const [chapterIdx, setChapterIdx] = useState(currentChapterIndex)
  const [rowNumber, setRowNumber] = useState(currentRowIndex + 2)
  const [filterText, setFilterText] = useState('')

  const targetChapter = book.chapters[chapterIdx]
  const maxGridRow = targetChapter ? targetChapter.paragraphs.length + 1 : 2

  const q = filterText.trim().toLowerCase()
  const filteredChapters = q
    ? book.chapters.filter(
        (ch, idx) =>
          ch.title.toLowerCase().includes(q) ||
          ch.disguisedTitle.toLowerCase().includes(q) ||
          String(idx + 1).includes(q),
      )
    : book.chapters

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-[6px] shadow-2xl border border-[#d2d0ce] w-full max-w-sm overflow-hidden text-[12px]">
        <div className="bg-[#217346] text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            <h2 className="text-[13px] font-semibold">Go To (Chuyển nhanh chương / dòng)</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/15 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            const zeroBasedRow = Math.max(
              0,
              Math.min((targetChapter?.paragraphs.length || 1) - 1, rowNumber - 2),
            )
            onJump(chapterIdx, zeroBasedRow)
            onClose()
          }}
          className="p-4 space-y-3"
        >
          <div>
            <label className="block font-semibold text-[#323130] mb-1">Lọc nhanh chương / sheet</label>
            <input
              type="text"
              value={filterText}
              onChange={(e) => {
                const nextQ = e.target.value
                setFilterText(nextQ)
                const lower = nextQ.trim().toLowerCase()
                if (lower) {
                  const first = book.chapters.find(
                    (ch, idx) =>
                      ch.title.toLowerCase().includes(lower) ||
                      ch.disguisedTitle.toLowerCase().includes(lower) ||
                      String(idx + 1).includes(lower),
                  )
                  if (first) {
                    setChapterIdx(first.index)
                    setRowNumber(2)
                  }
                }
              }}
              placeholder="Gõ số chương hoặc tên (VD: 621, Sprint_10)..."
              className="w-full border border-[#c8c6c4] rounded-[3px] px-2.5 py-1.5 outline-none focus:border-[#217346] mb-2"
            />

            <label className="block font-semibold text-[#323130] mb-1">
              Chương / Sheet ({filteredChapters.length} kết quả)
            </label>
            <select
              value={chapterIdx}
              onChange={(e) => {
                setChapterIdx(Number(e.target.value))
                setRowNumber(2)
              }}
              className="w-full border border-[#c8c6c4] rounded-[3px] px-2 py-1.5 outline-none focus:border-[#217346] bg-white"
            >
              {filteredChapters.slice(0, 200).map((ch) => (
                <option key={ch.id} value={ch.index}>
                  {ch.index + 1}. {ch.title} [{ch.disguisedTitle}]
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#323130] mb-1">
              Dòng Excel (2 - {maxGridRow})
            </label>
            <input
              type="number"
              min={2}
              max={maxGridRow}
              value={rowNumber}
              onChange={(e) => setRowNumber(Number(e.target.value))}
              className="w-full border border-[#c8c6c4] rounded-[3px] px-2.5 py-1.5 outline-none focus:border-[#217346]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-[3px] border border-[#c8c6c4] hover:bg-[#f3f2f1] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-[3px] bg-[#217346] text-white hover:bg-[#1a5c38] font-medium cursor-pointer"
            >
              Đi tới
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface ShortcutsModalProps {
  isOpen: boolean
  onClose: () => void
}

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null

  const shortcuts = [
    ['Esc', 'Bật / Tắt Boss Key (Executive Summary)'],
    ['Enter / Nhấp đúp', 'Mở sheet chương từ dòng Mục lục'],
    ['Alt + B hoặc Alt + Home', 'Quay lại trang Mục lục / Index'],
    ['↑ / ↓ hoặc K / J', 'Di chuyển lên / xuống từng đoạn văn'],
    ['PageUp / PageDown', 'Cuộn nhanh 12 dòng'],
    ['Alt + ← / Alt + →', 'Chuyển chương trước / chương sau'],
    ['Ctrl + O', 'Mở Thư viện sách (.epub / .azw3)'],
    ['Ctrl + E', 'Mở hộp thoại Xuất file .xlsx'],
  ]

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-[6px] shadow-2xl border border-[#d2d0ce] w-full max-w-md overflow-hidden text-[12px]">
        <div className="bg-[#217346] text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4" />
            <h2 className="text-[13px] font-semibold">Phím tắt & Mẹo ngụy trang</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/15 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          {shortcuts.map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between gap-3 py-1 border-b border-[#f3f2f1] last:border-b-0">
              <span className="text-[#323130]">{desc}</span>
              <kbd className="px-2 py-0.5 bg-[#f3f2f1] border border-[#c8c6c4] rounded text-[11px] font-mono text-[#217346] shrink-0">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
