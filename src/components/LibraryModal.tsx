import { useRef, useState } from 'react'
import { BookOpen, CheckCircle2, FileText, Loader2, Sparkles, Trash2, Upload, X } from 'lucide-react'
import type { Book, ReadingProgress } from '../types/book'

interface LibraryModalProps {
  isOpen: boolean
  books: Book[]
  activeBookId: string | null
  progressMap: Record<string, ReadingProgress>
  isParsing: boolean
  parseError: string | null
  onClose: () => void
  onUploadFile: (file: File) => void
  onSelectBook: (bookId: string) => void
  onDeleteBook: (bookId: string) => void
  onLoadDemo: () => void
}

export function LibraryModal({
  isOpen,
  books,
  activeBookId,
  progressMap,
  isParsing,
  parseError,
  onClose,
  onUploadFile,
  onSelectBook,
  onDeleteBook,
  onLoadDemo,
}: LibraryModalProps) {
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    onUploadFile(files[0])
  }

  function calcProgressPct(book: Book): number {
    const prog = progressMap[book.id]
    if (!prog || book.chapters.length === 0) return 0
    let readCount = 0
    for (let i = 0; i < prog.chapterIndex && i < book.chapters.length; i++) {
      readCount += book.chapters[i].paragraphs.length
    }
    readCount += prog.rowIndex + 1
    if (book.totalParagraphs === 0) return 0
    return Math.min(100, Math.round((readCount / book.totalParagraphs) * 100))
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-[6px] shadow-2xl border border-[#d2d0ce] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#217346] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            <h2 className="text-[14px] font-semibold">Thư viện Ebook (.EPUB / .AZW3)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4">
          {/* Drag & Drop Upload Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              handleFiles(e.dataTransfer.files)
            }}
            onClick={() => !isParsing && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-[6px] p-6 text-center cursor-pointer transition-colors ${
              dragging
                ? 'border-[#217346] bg-[#e6f4ea]'
                : 'border-[#c8c6c4] hover:border-[#217346] bg-[#faf9f8]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".epub,.azw3,.mobi,.kf8"
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files)
                e.target.value = ''
              }}
            />

            {isParsing ? (
              <div className="flex flex-col items-center gap-2 text-[#217346]">
                <Loader2 className="w-7 h-7 animate-spin" />
                <p className="text-[13px] font-medium">Đang giải mã & tách chương sách cục bộ...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <Upload className="w-7 h-7 text-[#217346]" />
                <p className="text-[13px] font-semibold text-[#252423]">
                  Kéo thả file <span className="text-[#217346]">.epub</span> hoặc{' '}
                  <span className="text-[#217346]">.azw3</span> vào đây, hoặc nhấp để chọn file
                </p>
                <p className="text-[11px] text-[#605e5c]">
                  100% xử lý trên trình duyệt máy bạn • Hỗ trợ tiếng Việt UTF-8 • Không hỗ trợ file có khóa DRM
                </p>
              </div>
            )}
          </div>

          {parseError && (
            <div className="bg-red-50 border border-red-200 text-red-800 px-3 py-2.5 rounded-[4px] text-[12px]">
              <strong>Không thể mở file:</strong> {parseError}
            </div>
          )}

          {/* Saved Books List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#605e5c]">
                Sách đã lưu trên trình duyệt ({books.length})
              </h3>
              <button
                type="button"
                onClick={onLoadDemo}
                className="text-[12px] text-[#217346] hover:underline flex items-center gap-1 cursor-pointer font-medium"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Mở sách mẫu Demo</span>
              </button>
            </div>

            {books.length === 0 ? (
              <div className="text-center py-6 text-[12px] text-[#605e5c] border border-[#edebe9] rounded-[4px] bg-[#faf9f8]">
                Chưa có sách nào. Hãy tải lên file .epub / .azw3 hoặc chọn sách mẫu Demo.
              </div>
            ) : (
              <div className="divide-y divide-[#edebe9] border border-[#e1dfdd] rounded-[4px]">
                {books.map((book) => {
                  const isActive = book.id === activeBookId
                  const pct = calcProgressPct(book)
                  const prog = progressMap[book.id]

                  return (
                    <div
                      key={book.id}
                      className={`p-3 flex items-center justify-between gap-3 ${
                        isActive ? 'bg-[#f2f9f4]' : 'bg-white hover:bg-[#faf9f8]'
                      }`}
                    >
                      <div
                        className="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer"
                        onClick={() => onSelectBook(book.id)}
                      >
                        <FileText className="w-5 h-5 text-[#217346] shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-semibold text-[#252423] truncate">
                              {book.title}
                            </span>
                            <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#edebe9] text-[#484644] font-semibold shrink-0">
                              {book.format}
                            </span>
                            {isActive && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#d7f0df] text-[#217346] font-semibold flex items-center gap-0.5 shrink-0">
                                <CheckCircle2 className="w-3 h-3" /> Đang mở
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#605e5c] mt-0.5 flex flex-wrap gap-x-3">
                            <span>{book.author}</span>
                            <span>• {book.chapters.length} chương</span>
                            <span>• {book.totalParagraphs.toLocaleString()} dòng</span>
                            {prog && (
                              <span className="text-[#217346] font-medium">
                                • Đã đọc {pct}% (Ch.{prog.chapterIndex + 1})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectBook(book.id)}
                          className="px-2.5 py-1 rounded-[3px] text-[12px] bg-[#217346] text-white hover:bg-[#1a5c38] cursor-pointer"
                        >
                          Đọc
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBook(book.id)}
                          title="Xóa sách khỏi trình duyệt"
                          className="p-1.5 rounded-[3px] text-[#605e5c] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
