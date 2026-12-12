import { useEffect, useRef, useState } from 'react'
import { Check, EyeOff, FolderOpen, Search, ShieldAlert, X } from 'lucide-react'
import type { Book } from '../types/book'

export interface SearchMatch {
  chapterIndex: number
  chapterTitle: string
  rowIndex: number
  snippet: string
}

interface ExcelTopBarProps {
  workbookName: string
  onWorkbookNameChange: (name: string) => void
  book: Book | null
  currentChapterIndex: number
  bossMode: boolean
  onToggleBossMode: () => void
  onOpenLibrary: () => void
  onJumpToResult: (chapterIndex: number, rowIndex: number) => void
}

export function ExcelTopBar({
  workbookName,
  onWorkbookNameChange,
  book,
  currentChapterIndex,
  bossMode,
  onToggleBossMode,
  onOpenLibrary,
  onJumpToResult,
}: ExcelTopBarProps) {
  const [editingName, setEditingName] = useState(false)
  const [draftName, setDraftName] = useState(workbookName)
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchBoxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const matches: SearchMatch[] = []
  const trimmedQuery = query.trim().toLowerCase()
  if (trimmedQuery.length >= 2 && book && !bossMode) {
    // Search current chapter first, then others, cap at 30 results
    const orderedIndices = [
      currentChapterIndex,
      ...book.chapters.map((_, i) => i).filter((i) => i !== currentChapterIndex),
    ]
    for (const chIdx of orderedIndices) {
      const ch = book.chapters[chIdx]
      if (!ch) continue
      for (let r = 0; r < ch.paragraphs.length; r++) {
        const text = ch.paragraphs[r]
        const hitIdx = text.toLowerCase().indexOf(trimmedQuery)
        if (hitIdx !== -1) {
          const start = Math.max(0, hitIdx - 28)
          const end = Math.min(text.length, hitIdx + trimmedQuery.length + 55)
          const snippet = `${start > 0 ? '...' : ''}${text.slice(start, end)}${end < text.length ? '...' : ''}`
          matches.push({
            chapterIndex: chIdx,
            chapterTitle: ch.title,
            rowIndex: r,
            snippet,
          })
          if (matches.length >= 30) break
        }
      }
      if (matches.length >= 30) break
    }
  }

  function commitName() {
    const cleaned = draftName.trim() || 'Q4_IT_BA_Requirements_Master_2026.xlsx'
    onWorkbookNameChange(cleaned)
    setEditingName(false)
  }

  return (
    <header className="h-[40px] bg-[#217346] text-white flex items-center justify-between px-2.5 shrink-0 select-none z-30">
      {/* Left: App launcher + Excel icon + Workbook name */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenLibrary}
          title="Mở Thư viện sách (Ctrl+O)"
          className="w-7 h-7 rounded hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
        >
          {/* 3x3 App Launcher dots */}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <circle cx="3" cy="3" r="1.4" />
            <circle cx="8" cy="3" r="1.4" />
            <circle cx="13" cy="3" r="1.4" />
            <circle cx="3" cy="8" r="1.4" />
            <circle cx="8" cy="8" r="1.4" />
            <circle cx="13" cy="8" r="1.4" />
            <circle cx="3" cy="13" r="1.4" />
            <circle cx="8" cy="13" r="1.4" />
            <circle cx="13" cy="13" r="1.4" />
          </svg>
        </button>

        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-[3px] bg-white text-[#217346] font-bold text-[12px] flex items-center justify-center shadow-xs">
            X
          </div>
          <span className="text-[13px] font-semibold tracking-tight hidden sm:inline">Excel</span>
        </div>

        <div className="h-4 w-[1px] bg-white/25 mx-1 hidden sm:block" />

        {editingName ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitName()
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  setDraftName(workbookName)
                  setEditingName(false)
                }
              }}
              autoFocus
              className="bg-white text-[#252423] text-[12px] px-2 py-0.5 rounded-[3px] outline-none w-64 font-medium"
            />
            <button
              type="button"
              onClick={commitName}
              className="p-1 hover:bg-white/15 rounded cursor-pointer"
              title="Lưu tên workbook"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftName(workbookName)
              setEditingName(true)
            }}
            title="Nhấp để đổi tên hiển thị Workbook & Tab trình duyệt"
            className="text-[13px] font-medium px-2 py-0.5 rounded hover:bg-white/15 truncate max-w-[260px] md:max-w-[360px] cursor-pointer text-left"
          >
            {workbookName}
          </button>
        )}

        <span className="text-[11px] text-white/75 hidden lg:inline px-1.5 py-0.5 rounded bg-white/10">
          Saved to OneDrive
        </span>
      </div>

      {/* Center: Excel Search bar */}
      <div className="relative flex-1 max-w-[380px] mx-3 hidden md:block" ref={searchBoxRef}>
        <div className="flex items-center bg-white/95 text-[#252423] rounded-[4px] h-[26px] px-2.5 shadow-inner">
          <Search className="w-3.5 h-3.5 text-[#605e5c] shrink-0 mr-2" />
          <input
            type="text"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value)
              setSearchOpen(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation()
                setSearchOpen(false)
                ;(e.target as HTMLInputElement).blur()
              }
            }}
            placeholder={bossMode ? 'Search workbook...' : 'Tìm nội dung trong sách (tối thiểu 2 ký tự)...'}
            className="w-full bg-transparent text-[12px] outline-none placeholder:text-[#797775]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[#605e5c] hover:text-[#252423] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {searchOpen && trimmedQuery.length >= 2 && !bossMode && (
          <div className="absolute left-0 right-0 top-[30px] bg-white text-[#252423] rounded-[4px] shadow-xl border border-[#d2d0ce] max-h-72 overflow-y-auto z-50">
            {matches.length === 0 ? (
              <div className="px-3 py-3 text-[12px] text-[#605e5c]">
                Không tìm thấy đoạn văn nào khớp với "{query}".
              </div>
            ) : (
              <div>
                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#605e5c] bg-[#faf9f8] border-b border-[#edebe9]">
                  Tìm thấy {matches.length} kết quả {matches.length === 30 ? '(hiển thị 30 đầu)' : ''}
                </div>
                {matches.map((m, idx) => (
                  <button
                    key={`${m.chapterIndex}-${m.rowIndex}-${idx}`}
                    type="button"
                    onClick={() => {
                      onJumpToResult(m.chapterIndex, m.rowIndex)
                      setSearchOpen(false)
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#f3f2f1] border-b border-[#f3f2f1] last:border-b-0 cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-[#217346] flex justify-between">
                      <span className="truncate">{m.chapterTitle}</span>
                      <span className="shrink-0 ml-2">Row {m.rowIndex + 2}</span>
                    </div>
                    <div className="text-[12px] text-[#323130] line-clamp-2 mt-0.5">{m.snippet}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Library quick button + Boss Key + PM Avatar */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenLibrary}
          title="Mở sách (.epub / .azw3) [Ctrl+O]"
          className="h-7 px-2 rounded hover:bg-white/15 flex items-center gap-1 text-[12px] cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Files</span>
        </button>

        <button
          type="button"
          onClick={onToggleBossMode}
          title="Boss Key: Chuyển nhanh sang Executive Summary (Esc)"
          className={`h-7 px-2.5 rounded flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
            bossMode
              ? 'bg-amber-400 text-[#252423] hover:bg-amber-300'
              : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
        >
          {bossMode ? <ShieldAlert className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>{bossMode ? 'Resume' : 'Esc'}</span>
        </button>

        <div
          title="IT BA / PM Workspace"
          className="w-7 h-7 rounded-full bg-[#104c2c] border border-white/30 text-[11px] font-semibold flex items-center justify-center ml-1"
        >
          PM
        </div>
      </div>
    </header>
  )
}
