import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, List, Plus, Search, X } from 'lucide-react'
import type { Chapter } from '../types/book'
import { BOSS_SHEET_TITLE } from '../utils/bapmData'

interface SheetTabsBarProps {
  chapters: Chapter[]
  activeChapterIndex: number
  bossMode: boolean
  disguiseSheetNames: boolean
  onSelectBossSheet: () => void
  onSelectChapter: (index: number) => void
  onOpenLibrary: () => void
}

const MAX_RENDERED_TABS = 60
const MAX_POPOVER_ITEMS = 80

export function SheetTabsBar({
  chapters,
  activeChapterIndex,
  bossMode,
  disguiseSheetNames,
  onSelectBossSheet,
  onSelectChapter,
  onOpenLibrary,
}: SheetTabsBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!menuOpen) return
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [menuOpen])

  useEffect(() => {
    if (menuOpen) {
      searchInputRef.current?.focus()
    }
  }, [menuOpen])

  const filteredChapters = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return chapters
    return chapters.filter(
      (ch, idx) =>
        ch.title.toLowerCase().includes(q) ||
        ch.disguisedTitle.toLowerCase().includes(q) ||
        String(idx + 1).includes(q),
    )
  }, [chapters, query])

  const visiblePopoverChapters = useMemo(
    () => filteredChapters.slice(0, MAX_POPOVER_ITEMS),
    [filteredChapters],
  )

  // Windowed tab strip so 2,000+ chapter books render instantaneously
  const tabWindow = useMemo(() => {
    if (chapters.length <= MAX_RENDERED_TABS) {
      return { start: 0, end: chapters.length, items: chapters }
    }
    const halfBefore = 15
    const windowSize = 45
    let start = Math.max(0, activeChapterIndex - halfBefore)
    let end = start + windowSize
    if (end > chapters.length) {
      end = chapters.length
      start = Math.max(0, end - windowSize)
    }
    return { start, end, items: chapters.slice(start, end) }
  }, [chapters, activeChapterIndex])

  function scrollTabs(delta: number) {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' })
  }

  function openMenu() {
    setQuery('')
    setMenuOpen((prev) => !prev)
  }

  const activeChapter = chapters[activeChapterIndex]
  const activeSheetShortLabel = bossMode
    ? BOSS_SHEET_TITLE
    : activeChapter
      ? disguiseSheetNames
        ? activeChapter.disguisedTitle
        : activeChapter.title
      : 'Sheets'

  return (
    <div className="h-[30px] bg-[#f3f2f1] border-t border-[#d2d0ce] flex items-center px-1.5 gap-1 shrink-0 select-none text-[12px] relative">
      {/* Left scroll & Searchable Sheet Menu button */}
      <div className="flex items-center gap-0.5 shrink-0 pr-1.5 border-r border-[#d2d0ce]" ref={menuRef}>
        <button
          type="button"
          onClick={() => scrollTabs(-180)}
          className="p-1 rounded hover:bg-[#e1dfdd] text-[#605e5c] cursor-pointer"
          title="Cuộn tab sang trái"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => scrollTabs(180)}
          className="p-1 rounded hover:bg-[#e1dfdd] text-[#605e5c] cursor-pointer"
          title="Cuộn tab sang phải"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {/* Searchable Sheet / Chapter Menu Trigger */}
        <button
          type="button"
          onClick={openMenu}
          title="Tìm và chuyển nhanh Sheet / Chương"
          className={`ml-0.5 px-2 py-0.5 rounded-[3px] flex items-center gap-1.5 text-[11px] cursor-pointer transition-colors ${
            menuOpen
              ? 'bg-[#217346] text-white font-medium'
              : 'hover:bg-[#e1dfdd] text-[#323130]'
          }`}
        >
          <List className="w-3.5 h-3.5 shrink-0" />
          <span className="max-w-[115px] truncate font-medium">{activeSheetShortLabel}</span>
          {chapters.length > 0 && (
            <span className={`text-[10px] ${menuOpen ? 'text-white/80' : 'text-[#605e5c]'}`}>
              ({chapters.length})
            </span>
          )}
        </button>

        {/* Searchable Popover */}
        {menuOpen && (
          <div className="absolute left-1.5 bottom-[34px] w-[360px] max-w-[calc(100vw-16px)] bg-white border border-[#c8c6c4] rounded-[6px] shadow-2xl z-50 flex flex-col overflow-hidden">
            <div className="p-2 border-b border-[#edebe9] bg-[#faf9f8] flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[#605e5c] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation()
                    setMenuOpen(false)
                  } else if (e.key === 'Enter' && visiblePopoverChapters.length > 0) {
                    e.preventDefault()
                    onSelectChapter(visiblePopoverChapters[0].index)
                    setMenuOpen(false)
                  }
                }}
                placeholder="Tìm chương hoặc tên sheet (VD: 621, Sprint_15)..."
                className="flex-1 bg-transparent text-[12px] outline-none text-[#252423] placeholder:text-[#797775]"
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

            <div className="max-h-[320px] overflow-y-auto divide-y divide-[#f3f2f1]">
              {/* Executive Summary item */}
              {(!query.trim() || BOSS_SHEET_TITLE.toLowerCase().includes(query.trim().toLowerCase())) && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectBossSheet()
                    setMenuOpen(false)
                  }}
                  className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-[#f3f2f1] cursor-pointer ${
                    bossMode ? 'bg-[#e6f4ea] text-[#217346] font-semibold' : 'text-[#323130]'
                  }`}
                >
                  <span className="text-[12px]">{BOSS_SHEET_TITLE}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#edebe9] text-[#605e5c]">
                    Boss Sheet
                  </span>
                </button>
              )}

              {visiblePopoverChapters.length === 0 ? (
                <div className="px-3 py-4 text-[12px] text-[#605e5c] text-center">
                  Không tìm thấy chương/sheet nào khớp "{query}".
                </div>
              ) : (
                visiblePopoverChapters.map((ch) => {
                  const isActive = !bossMode && ch.index === activeChapterIndex
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        onSelectChapter(ch.index)
                        setMenuOpen(false)
                      }}
                      className={`w-full text-left px-3 py-1.5 flex items-center justify-between gap-2 hover:bg-[#f3f2f1] cursor-pointer ${
                        isActive ? 'bg-[#e6f4ea]' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-[12px] truncate ${
                            isActive ? 'text-[#217346] font-semibold' : 'text-[#252423]'
                          }`}
                        >
                          {ch.title}
                        </div>
                        <div className="text-[10px] text-[#605e5c]">
                          {ch.paragraphs.length} dòng
                        </div>
                      </div>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 font-mono ${
                          isActive
                            ? 'bg-[#217346] text-white font-semibold'
                            : 'bg-[#f3f2f1] text-[#605e5c] border border-[#e1dfdd]'
                        }`}
                      >
                        {ch.disguisedTitle}
                      </span>
                    </button>
                  )
                })
              )}
            </div>

            {filteredChapters.length > MAX_POPOVER_ITEMS && (
              <div className="px-3 py-1.5 text-[11px] text-[#605e5c] bg-[#faf9f8] border-t border-[#edebe9]">
                Đang hiển thị {MAX_POPOVER_ITEMS} / {filteredChapters.length} kết quả — gõ thêm để lọc chính xác.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sheet Tabs List */}
      <div ref={scrollRef} className="flex-1 flex items-end overflow-x-auto no-scrollbar gap-0.5 h-full pt-0.5">
        {/* Executive Summary (Boss Sheet) Tab */}
        <button
          type="button"
          onClick={onSelectBossSheet}
          className={`px-3 h-[26px] rounded-t-[3px] text-[12px] whitespace-nowrap shrink-0 border-x border-t transition-colors cursor-pointer ${
            bossMode
              ? 'bg-white text-[#217346] font-semibold border-[#c8c6c4] border-b-2 border-b-[#217346]'
              : 'bg-[#e8e6e4] text-[#484644] border-transparent hover:bg-[#dfdddb]'
          }`}
        >
          {BOSS_SHEET_TITLE}
        </button>

        {tabWindow.start > 0 && (
          <button
            type="button"
            onClick={openMenu}
            title={`Có ${tabWindow.start} sheet phía trước — nhấp để tìm`}
            className="px-2 h-[26px] rounded-t-[3px] text-[11px] bg-[#e8e6e4] text-[#605e5c] hover:bg-[#dfdddb] shrink-0 cursor-pointer"
          >
            ...
          </button>
        )}

        {/* Windowed Chapter Tabs */}
        {tabWindow.items.map((ch) => {
          const isActive = !bossMode && ch.index === activeChapterIndex
          const label = disguiseSheetNames ? ch.disguisedTitle : ch.title
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelectChapter(ch.index)}
              title={ch.title}
              className={`px-3 h-[26px] rounded-t-[3px] text-[12px] whitespace-nowrap shrink-0 max-w-[180px] truncate border-x border-t transition-colors cursor-pointer ${
                isActive
                  ? 'bg-white text-[#217346] font-semibold border-[#c8c6c4] border-b-2 border-b-[#217346]'
                  : 'bg-[#e8e6e4] text-[#484644] border-transparent hover:bg-[#dfdddb]'
              }`}
            >
              {label}
            </button>
          )
        })}

        {tabWindow.end < chapters.length && (
          <button
            type="button"
            onClick={openMenu}
            title={`Còn ${chapters.length - tabWindow.end} sheet phía sau — nhấp để tìm`}
            className="px-2 h-[26px] rounded-t-[3px] text-[11px] bg-[#e8e6e4] text-[#605e5c] hover:bg-[#dfdddb] shrink-0 cursor-pointer"
          >
            +{chapters.length - tabWindow.end}
          </button>
        )}

        {/* Add Book (+) Button */}
        <button
          type="button"
          onClick={onOpenLibrary}
          title="Thêm sách mới (.epub / .azw3)"
          className="w-7 h-[24px] rounded hover:bg-[#e1dfdd] flex items-center justify-center text-[#605e5c] shrink-0 ml-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
