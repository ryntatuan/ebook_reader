import { useState } from 'react'
import { Download, FileSpreadsheet, Loader2, X } from 'lucide-react'
import type { Book, CamouflageTemplate } from '../types/book'
import {
  exportBookToXlsx,
  type ExportSheetMode,
  type ExportTemplateOption,
} from '../utils/xlsxExporter'

interface ExportModalProps {
  isOpen: boolean
  book: Book | null
  defaultTemplate: CamouflageTemplate
  defaultWorkbookName: string
  defaultDisguiseSheets: boolean
  onClose: () => void
}

export function ExportModal(props: ExportModalProps) {
  if (!props.isOpen || !props.book) return null
  return <ExportModalContent key={props.book.id} {...props} book={props.book} />
}

function ExportModalContent({
  book,
  defaultTemplate,
  defaultWorkbookName,
  defaultDisguiseSheets,
  onClose,
}: Omit<ExportModalProps, 'book' | 'isOpen'> & { book: Book }) {
  const [fileName, setFileName] = useState(defaultWorkbookName)
  const [template, setTemplate] = useState<ExportTemplateOption>(defaultTemplate)
  const [sheetMode, setSheetMode] = useState<ExportSheetMode>('per_chapter')
  const [chapterStart, setChapterStart] = useState(0)
  const [chapterEnd, setChapterEnd] = useState(Math.max(0, book.chapters.length - 1))
  const [disguiseSheetNames, setDisguiseSheetNames] = useState(defaultDisguiseSheets)
  const [includeExecutiveSummary, setIncludeExecutiveSummary] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [doneMsg, setDoneMsg] = useState<string | null>(null)

  async function handleExport() {
    setExporting(true)
    setError(null)
    setDoneMsg(null)

    try {
      await exportBookToXlsx(book, {
        fileName: fileName.trim() || 'Q4_BA_Deliverables.xlsx',
        template,
        chapterStart: Math.min(chapterStart, chapterEnd),
        chapterEnd: Math.max(chapterStart, chapterEnd),
        sheetMode,
        disguiseSheetNames,
        includeExecutiveSummary,
      })
      setDoneMsg('Đã xuất file .xlsx thành công! Bạn có thể mở trực tiếp bằng Microsoft Excel.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi tạo file .xlsx.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-[6px] shadow-2xl border border-[#d2d0ce] w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="bg-[#217346] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4" />
            <h2 className="text-[14px] font-semibold">Xuất ra file Microsoft Excel (.xlsx)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 text-[12px]">
          <div className="bg-[#faf9f8] border border-[#edebe9] rounded-[4px] px-3 py-2 text-[#484644]">
            Sách: <strong className="text-[#252423]">{book.title}</strong> ({book.chapters.length}{' '}
            chương)
          </div>

          <div>
            <label className="block font-semibold text-[#323130] mb-1">Tên file xuất ra</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full border border-[#c8c6c4] rounded-[3px] px-2.5 py-1.5 outline-none focus:border-[#217346]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#323130] mb-1">Mẫu ngụy trang cột</label>
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value as ExportTemplateOption)}
                className="w-full border border-[#c8c6c4] rounded-[3px] px-2 py-1.5 outline-none focus:border-[#217346] bg-white"
              >
                <option value="requirements">Requirements Traceability</option>
                <option value="uat_defects">UAT Test & Defects</option>
                <option value="raid_log">RAID & Risk Log</option>
                <option value="clean">Clean (2 cột gọn)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#323130] mb-1">Cách chia Sheet</label>
              <select
                value={sheetMode}
                onChange={(e) => setSheetMode(e.target.value as ExportSheetMode)}
                className="w-full border border-[#c8c6c4] rounded-[3px] px-2 py-1.5 outline-none focus:border-[#217346] bg-white"
              >
                <option value="per_chapter">Mỗi chương 1 Sheet</option>
                <option value="single_sheet">Gộp vào 1 Sheet</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#323130] mb-1">Từ chương</label>
              <select
                value={chapterStart}
                onChange={(e) => setChapterStart(Number(e.target.value))}
                className="w-full border border-[#c8c6c4] rounded-[3px] px-2 py-1.5 outline-none focus:border-[#217346] bg-white"
              >
                {book.chapters.map((ch, idx) => (
                  <option key={ch.id} value={idx}>
                    {idx + 1}. {ch.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#323130] mb-1">Đến chương</label>
              <select
                value={chapterEnd}
                onChange={(e) => setChapterEnd(Number(e.target.value))}
                className="w-full border border-[#c8c6c4] rounded-[3px] px-2 py-1.5 outline-none focus:border-[#217346] bg-white"
              >
                {book.chapters.map((ch, idx) => (
                  <option key={ch.id} value={idx}>
                    {idx + 1}. {ch.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={disguiseSheetNames}
                onChange={(e) => setDisguiseSheetNames(e.target.checked)}
                className="accent-[#217346]"
              />
              <span>Ngụy trang tên Sheet thành Sprint_01, Sprint_02...</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeExecutiveSummary}
                onChange={(e) => setIncludeExecutiveSummary(e.target.checked)}
                className="accent-[#217346]"
              />
              <span>Chèn sheet Executive_Summary (KPI & Milestone) ở đầu file</span>
            </label>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded-[4px]">
              {error}
            </div>
          )}

          {doneMsg && (
            <div className="bg-[#eaf5ea] border border-[#a7d7a9] text-[#107c10] px-3 py-2 rounded-[4px]">
              {doneMsg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#edebe9]">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-[3px] border border-[#c8c6c4] hover:bg-[#f3f2f1] cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExport}
              className="px-4 py-1.5 rounded-[3px] bg-[#217346] text-white hover:bg-[#1a5c38] disabled:opacity-60 flex items-center gap-1.5 font-medium cursor-pointer"
            >
              {exporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tạo .xlsx...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải xuống .xlsx</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
