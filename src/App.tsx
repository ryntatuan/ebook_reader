import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BossSheet } from './components/BossSheet'
import { ExcelRibbon } from './components/ExcelRibbon'
import { ExcelTopBar } from './components/ExcelTopBar'
import { ExportModal } from './components/ExportModal'
import { FormulaBar } from './components/FormulaBar'
import { LibraryModal } from './components/LibraryModal'
import { SheetTabsBar } from './components/SheetTabsBar'
import { SpreadsheetGrid } from './components/SpreadsheetGrid'
import { StatusBar } from './components/StatusBar'
import { JumpModal, ShortcutsModal } from './components/UtilityModals'
import {
  deleteBook,
  getAllBookMetas,
  getAllProgress,
  getBookById,
  getLastActiveBookId,
  getReadingProgress,
  loadSettings,
  saveBook,
  saveReadingProgress,
  saveSettings,
  setLastActiveBookId,
  toBookMeta,
} from './storage/db'
import type { Book, BookMeta, ReaderSettings, ReadingProgress } from './types/book'
import {
  BOSS_SHEET_ROWS,
  CLEAN_MODE_COLUMN,
  TEMPLATE_COLUMNS,
  generateFakeRowCells,
} from './utils/bapmData'
import {
  createChapterLookup,
  findTocChapterIndex,
  resolveRowTargetChapterFast,
} from './utils/chapterMatch'
import { DEMO_BOOK } from './utils/sampleBook'

const EXCEL_FAVICON_DATA_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#217346"/><text x="16" y="22" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="18" fill="#ffffff">X</text></svg>',
  )

export function App() {
  const [settings, setSettings] = useState<ReaderSettings>(() => loadSettings())
  const [books, setBooks] = useState<BookMeta[]>([])
  const [activeBook, setActiveBook] = useState<Book | null>(null)
  const [progressMap, setProgressMap] = useState<Record<string, ReadingProgress>>({})

  const [chapterIndex, setChapterIndex] = useState(0)
  const [rowIndex, setRowIndex] = useState(0)
  const [colIndex, setColIndex] = useState(3)

  const [bossMode, setBossMode] = useState(false)
  const [bossSelection, setBossSelection] = useState({
    row: 1,
    col: 3,
    address: 'D2',
    formula: BOSS_SHEET_ROWS[1][3].formula || BOSS_SHEET_ROWS[1][3].value,
  })

  const [libraryOpen, setLibraryOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [jumpOpen, setJumpOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)

  const [isParsing, setIsParsing] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)

  const saveProgressTimer = useRef<number | null>(null)
  const tocReturnRowRef = useRef<number>(0)

  // Initial load from IndexedDB (seed DEMO_BOOK if empty)
  useEffect(() => {
    let cancelled = false

    async function init() {
      let storedMetas = await getAllBookMetas()
      if (storedMetas.length === 0) {
        await saveBook(DEMO_BOOK)
        storedMetas = [toBookMeta(DEMO_BOOK)]
      }
      const allProg = await getAllProgress()
      if (cancelled) return

      setBooks(storedMetas)
      setProgressMap(allProg)

      const lastId = getLastActiveBookId()
      const chosenMeta =
        (lastId ? storedMetas.find((b) => b.id === lastId) : undefined) || storedMetas[0]

      if (chosenMeta) {
        const chosen =
          chosenMeta.id === DEMO_BOOK.id
            ? DEMO_BOOK
            : (await getBookById(chosenMeta.id)) || null
        if (cancelled || !chosen) return

        setActiveBook(chosen)
        setLastActiveBookId(chosen.id)
        const prog = allProg[chosen.id]
        if (prog) {
          const safeCh = Math.min(prog.chapterIndex, Math.max(0, chosen.chapters.length - 1))
          const maxRow = Math.max(0, (chosen.chapters[safeCh]?.paragraphs.length || 1) - 1)
          setChapterIndex(safeCh)
          setRowIndex(Math.min(prog.rowIndex, maxRow))
        }
      }
    }

    void init()
    return () => {
      cancelled = true
    }
  }, [])

  // Sync browser tab title & Excel favicon
  useEffect(() => {
    if (settings.disguiseTabTitle) {
      document.title = `${settings.customWorkbookName} - Excel`
      let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
      if (!link) {
        link = document.createElement('link')
        link.rel = 'icon'
        document.head.appendChild(link)
      }
      link.href = EXCEL_FAVICON_DATA_URL
    } else if (activeBook) {
      document.title = `${activeBook.title} - Excel Reader`
    } else {
      document.title = 'Excel Ebook Reader'
    }
  }, [settings.disguiseTabTitle, settings.customWorkbookName, activeBook])

  const updateSettings = useCallback((patch: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      saveSettings(next)
      if (patch.displayMode) {
        setColIndex(patch.displayMode === 'clean' ? 0 : 3)
      }
      return next
    })
  }, [])

  // Debounced auto-save of reading progress
  useEffect(() => {
    if (!activeBook) return
    const prog: ReadingProgress = {
      bookId: activeBook.id,
      chapterIndex,
      rowIndex,
      updatedAt: Date.now(),
    }

    if (saveProgressTimer.current) {
      window.clearTimeout(saveProgressTimer.current)
    }
    saveProgressTimer.current = window.setTimeout(() => {
      setProgressMap((prev) => ({ ...prev, [activeBook.id]: prog }))
      void saveReadingProgress(prog)
    }, 350)

    return () => {
      if (saveProgressTimer.current) {
        window.clearTimeout(saveProgressTimer.current)
      }
    }
  }, [activeBook, chapterIndex, rowIndex])

  const chapterLookup = useMemo(
    () => (activeBook ? createChapterLookup(activeBook) : null),
    [activeBook],
  )

  const tocChapterIndex = useMemo(() => findTocChapterIndex(activeBook), [activeBook])
  const canBackToToc =
    tocChapterIndex !== null && (bossMode || chapterIndex !== tocChapterIndex)

  const tocLabel = useMemo(() => {
    if (tocChapterIndex === null || !activeBook) return 'Index'
    const ch = activeBook.chapters[tocChapterIndex]
    if (!ch) return 'Index'
    return settings.disguiseSheetNames ? ch.disguisedTitle : 'Mục lục'
  }, [tocChapterIndex, activeBook, settings.disguiseSheetNames])

  const handleBackToToc = useCallback(() => {
    if (!activeBook || tocChapterIndex === null) return
    const targetCh = activeBook.chapters[tocChapterIndex]
    if (!targetCh) return
    const maxRow = Math.max(0, targetCh.paragraphs.length - 1)
    setBossMode(false)
    setChapterIndex(tocChapterIndex)
    setRowIndex(Math.max(0, Math.min(tocReturnRowRef.current, maxRow)))
    setColIndex(settings.displayMode === 'clean' ? 0 : 3)
  }, [activeBook, tocChapterIndex, settings.displayMode])

  // Global keyboard shortcuts (Escape Boss Key, Ctrl+O Library, Ctrl+E Export, Alt+B / Alt+Home Back to TOC)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (libraryOpen) {
          setLibraryOpen(false)
          return
        }
        if (exportOpen) {
          setExportOpen(false)
          return
        }
        if (jumpOpen) {
          setJumpOpen(false)
          return
        }
        if (helpOpen) {
          setHelpOpen(false)
          return
        }
        setBossMode((prev) => !prev)
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault()
        setLibraryOpen(true)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        if (activeBook) setExportOpen(true)
      } else if (e.altKey && (e.key.toLowerCase() === 'b' || e.key === 'Home')) {
        if (canBackToToc) {
          e.preventDefault()
          handleBackToToc()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [libraryOpen, exportOpen, jumpOpen, helpOpen, activeBook, canBackToToc, handleBackToToc])

  const currentChapter = useMemo(() => {
    if (!activeBook || activeBook.chapters.length === 0) return null
    const safeIdx = Math.min(chapterIndex, activeBook.chapters.length - 1)
    return activeBook.chapters[safeIdx] || null
  }, [activeBook, chapterIndex])

  const activeFormulaInfo = useMemo(() => {
    if (bossMode) {
      return {
        address: bossSelection.address,
        text: bossSelection.formula,
      }
    }

    if (!currentChapter) {
      return { address: 'A1', text: '' }
    }

    const columns =
      settings.displayMode === 'clean' ? [CLEAN_MODE_COLUMN] : TEMPLATE_COLUMNS[settings.template]
    const safeCol = Math.min(colIndex, columns.length - 1)
    const colDef = columns[safeCol]
    const safeRow = Math.min(rowIndex, Math.max(0, currentChapter.paragraphs.length - 1))
    const gridRow = safeRow + 2

    if (settings.displayMode === 'formula' || colDef.isStory) {
      const storyCol = columns.find((c) => c.isStory) || colDef
      return {
        address: `${storyCol.letter}${gridRow}`,
        text: currentChapter.paragraphs[safeRow] || '',
      }
    }

    const fakeCells = generateFakeRowCells(settings.template, currentChapter.index, safeRow)
    return {
      address: `${colDef.letter}${gridRow}`,
      text: fakeCells[safeCol] || '',
    }
  }, [bossMode, bossSelection, currentChapter, settings.displayMode, settings.template, colIndex, rowIndex])

  const resolveRowLink = useCallback(
    (rIdx: number) =>
      activeBook && chapterLookup
        ? resolveRowTargetChapterFast(activeBook, chapterLookup, chapterIndex, rIdx)
        : null,
    [activeBook, chapterLookup, chapterIndex],
  )

  const activeLinkedTarget = useMemo(() => {
    if (bossMode || !activeBook || !chapterLookup) return null
    const targetIdx = resolveRowTargetChapterFast(activeBook, chapterLookup, chapterIndex, rowIndex)
    if (targetIdx === null) return null
    const targetCh = activeBook.chapters[targetIdx]
    if (!targetCh) return null
    const label = settings.disguiseSheetNames ? targetCh.disguisedTitle : targetCh.title
    return { chapterIndex: targetIdx, label }
  }, [bossMode, activeBook, chapterLookup, chapterIndex, rowIndex, settings.disguiseSheetNames])

  async function handleUploadFile(file: File) {
    setIsParsing(true)
    setParseError(null)
    try {
      const { parseEbookFile } = await import('./parsers')
      const parsed = await parseEbookFile(file)
      await saveBook(parsed)
      const updatedMetas = await getAllBookMetas()
      setBooks(updatedMetas)
      setActiveBook(parsed)
      setLastActiveBookId(parsed.id)
      tocReturnRowRef.current = 0
      setChapterIndex(0)
      setRowIndex(0)
      setColIndex(settings.displayMode === 'clean' ? 0 : 3)
      setBossMode(false)
      setLibraryOpen(false)
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'Không thể đọc file này. Vui lòng kiểm tra lại.',
      )
    } finally {
      setIsParsing(false)
    }
  }

  async function handleSelectBook(bookId: string) {
    const target = await getBookById(bookId)
    if (!target) return
    setActiveBook(target)
    setLastActiveBookId(target.id)
    tocReturnRowRef.current = 0
    const prog = await getReadingProgress(target.id)
    if (prog) {
      const safeCh = Math.min(prog.chapterIndex, Math.max(0, target.chapters.length - 1))
      const maxRow = Math.max(0, (target.chapters[safeCh]?.paragraphs.length || 1) - 1)
      setChapterIndex(safeCh)
      setRowIndex(Math.min(prog.rowIndex, maxRow))
    } else {
      setChapterIndex(0)
      setRowIndex(0)
    }
    setColIndex(settings.displayMode === 'clean' ? 0 : 3)
    setBossMode(false)
    setLibraryOpen(false)
  }

  async function handleDeleteBook(bookId: string) {
    await deleteBook(bookId)
    const remainingMetas = await getAllBookMetas()
    setBooks(remainingMetas)
    setProgressMap((prev) => {
      const copy = { ...prev }
      delete copy[bookId]
      return copy
    })
    if (activeBook?.id === bookId) {
      const nextMeta = remainingMetas[0]
      const next = nextMeta ? (await getBookById(nextMeta.id)) || null : null
      setActiveBook(next)
      if (next) {
        setLastActiveBookId(next.id)
        setChapterIndex(0)
        setRowIndex(0)
      }
    }
  }

  async function handleLoadDemo() {
    await saveBook(DEMO_BOOK)
    const updated = await getAllBookMetas()
    setBooks(updated)
    setActiveBook(DEMO_BOOK)
    setLastActiveBookId(DEMO_BOOK.id)
    tocReturnRowRef.current = 0
    setChapterIndex(0)
    setRowIndex(0)
    setColIndex(settings.displayMode === 'clean' ? 0 : 3)
    setBossMode(false)
    setLibraryOpen(false)
  }

  function handleSelectChapter(idx: number) {
    if (!activeBook) return
    const safeIdx = Math.max(0, Math.min(idx, activeBook.chapters.length - 1))
    if (tocChapterIndex !== null && chapterIndex === tocChapterIndex && safeIdx !== tocChapterIndex) {
      tocReturnRowRef.current = rowIndex
    }
    setBossMode(false)
    setChapterIndex(safeIdx)
    setRowIndex(0)
    setColIndex(settings.displayMode === 'clean' ? 0 : 3)
  }

  function handleJumpToLocation(chIdx: number, rIdx: number) {
    if (!activeBook) return
    const safeCh = Math.max(0, Math.min(chIdx, activeBook.chapters.length - 1))
    const maxRow = Math.max(0, (activeBook.chapters[safeCh]?.paragraphs.length || 1) - 1)
    setBossMode(false)
    setChapterIndex(safeCh)
    setRowIndex(Math.max(0, Math.min(rIdx, maxRow)))
    setColIndex(settings.displayMode === 'clean' ? 0 : 3)
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#f3f2f1] text-[#252423]">
      <ExcelTopBar
        workbookName={settings.customWorkbookName}
        onWorkbookNameChange={(name) => updateSettings({ customWorkbookName: name })}
        book={activeBook}
        currentChapterIndex={chapterIndex}
        bossMode={bossMode}
        onToggleBossMode={() => setBossMode((prev) => !prev)}
        onOpenLibrary={() => {
          setParseError(null)
          setLibraryOpen(true)
        }}
        onJumpToResult={handleJumpToLocation}
      />

      <ExcelRibbon
        settings={settings}
        bossMode={bossMode}
        canBackToToc={canBackToToc}
        onBackToToc={handleBackToToc}
        onUpdateSettings={updateSettings}
        onOpenLibrary={() => {
          setParseError(null)
          setLibraryOpen(true)
        }}
        onOpenExport={() => setExportOpen(true)}
        onOpenJump={() => setJumpOpen(true)}
        onToggleBossMode={() => setBossMode((prev) => !prev)}
        onToggleHelp={() => setHelpOpen(true)}
      />

      <FormulaBar
        cellAddress={activeFormulaInfo.address}
        formulaText={activeFormulaInfo.text}
        displayMode={settings.displayMode}
        bossMode={bossMode}
        maxRow={bossMode ? BOSS_SHEET_ROWS.length : currentChapter?.paragraphs.length || 0}
        onJumpToRowNumber={(oneBasedGridRow) => {
          if (bossMode) return
          const targetIdx = Math.max(0, oneBasedGridRow - 2)
          setRowIndex(Math.min(targetIdx, Math.max(0, (currentChapter?.paragraphs.length || 1) - 1)))
        }}
        linkedTarget={activeLinkedTarget}
        onFollowLink={handleSelectChapter}
        canBackToToc={canBackToToc}
        tocLabel={tocLabel}
        onBackToToc={handleBackToToc}
      />

      {/* Main Grid Area */}
      {bossMode ? (
        <BossSheet
          selectedCell={{ row: bossSelection.row, col: bossSelection.col }}
          onSelectCell={(row, col, address, formula) =>
            setBossSelection({ row, col, address, formula })
          }
          showGridlines={settings.showGridlines}
          zoom={settings.zoom}
        />
      ) : currentChapter ? (
        <SpreadsheetGrid
          chapter={currentChapter}
          activeRowIndex={rowIndex}
          activeColIndex={colIndex}
          settings={settings}
          onSelectCell={(rIdx, cIdx) => {
            setRowIndex(rIdx)
            setColIndex(cIdx)
          }}
          onPrevChapter={(jumpToLastRow) => {
            if (activeBook && chapterIndex > 0) {
              const prevIdx = chapterIndex - 1
              const lastRow = jumpToLastRow
                ? Math.max(0, (activeBook.chapters[prevIdx]?.paragraphs.length || 1) - 1)
                : 0
              handleJumpToLocation(prevIdx, lastRow)
            }
          }}
          onNextChapter={() => {
            if (activeBook && chapterIndex < activeBook.chapters.length - 1) {
              handleSelectChapter(chapterIndex + 1)
            }
          }}
          onResizeStoryCol={(widthPx) => updateSettings({ storyColWidthPx: widthPx })}
          resolveRowLink={resolveRowLink}
          onJumpToChapter={handleSelectChapter}
        />
      ) : (
        <div className="flex-1 bg-white flex flex-col items-center justify-center p-6 text-center">
          <p className="text-[14px] font-semibold text-[#323130] mb-2">
            Chưa có sách nào được mở
          </p>
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="px-4 py-2 rounded-[4px] bg-[#217346] text-white text-[13px] font-medium hover:bg-[#1a5c38] cursor-pointer"
          >
            Mở Thư viện / Tải file .EPUB hoặc .AZW3
          </button>
        </div>
      )}

      <SheetTabsBar
        chapters={activeBook?.chapters || []}
        activeChapterIndex={chapterIndex}
        bossMode={bossMode}
        disguiseSheetNames={settings.disguiseSheetNames}
        onSelectBossSheet={() => setBossMode(true)}
        onSelectChapter={handleSelectChapter}
        onOpenLibrary={() => {
          setParseError(null)
          setLibraryOpen(true)
        }}
      />

      <StatusBar
        bossMode={bossMode}
        currentRow={rowIndex}
        totalRows={currentChapter?.paragraphs.length || 0}
        chapterTitle={currentChapter?.title || ''}
        disguiseSheetNames={settings.disguiseSheetNames}
        zoom={settings.zoom}
        onZoomChange={(zoom) => updateSettings({ zoom })}
      />

      {/* Modals */}
      <LibraryModal
        isOpen={libraryOpen}
        books={books}
        activeBookId={activeBook?.id || null}
        progressMap={progressMap}
        isParsing={isParsing}
        parseError={parseError}
        onClose={() => setLibraryOpen(false)}
        onUploadFile={handleUploadFile}
        onSelectBook={handleSelectBook}
        onDeleteBook={handleDeleteBook}
        onLoadDemo={handleLoadDemo}
      />

      <ExportModal
        isOpen={exportOpen}
        book={activeBook}
        currentChapterIndex={chapterIndex}
        storyColWidthPx={settings.storyColWidthPx}
        defaultTemplate={settings.template}
        defaultWorkbookName={settings.customWorkbookName}
        defaultDisguiseSheets={settings.disguiseSheetNames}
        onClose={() => setExportOpen(false)}
      />

      <JumpModal
        isOpen={jumpOpen}
        book={activeBook}
        currentChapterIndex={chapterIndex}
        currentRowIndex={rowIndex}
        onClose={() => setJumpOpen(false)}
        onJump={handleJumpToLocation}
      />

      <ShortcutsModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  )
}

export default App
