import { Minus, Plus } from 'lucide-react'

interface StatusBarProps {
  bossMode: boolean
  currentRow: number
  totalRows: number
  chapterTitle: string
  disguiseSheetNames: boolean
  zoom: number
  onZoomChange: (zoom: number) => void
}

export function StatusBar({
  bossMode,
  currentRow,
  totalRows,
  chapterTitle,
  disguiseSheetNames,
  zoom,
  onZoomChange,
}: StatusBarProps) {
  const pct = totalRows > 0 ? Math.round(((currentRow + 1) / totalRows) * 100) : 0
  // Deterministic fake aggregations so status bar looks 100% like Excel
  const fakeAvg = (4.2 + ((currentRow % 7) * 0.35)).toFixed(2)
  const fakeSum = 148 + (currentRow % 19) * 3

  return (
    <footer className="h-[24px] bg-[#f3f2f1] border-t border-[#d2d0ce] px-3 flex items-center justify-between text-[11px] text-[#484644] shrink-0 select-none">
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-medium text-[#217346]">Ready</span>
        <span className="text-[#c8c6c4]">|</span>
        {bossMode ? (
          <span className="truncate">Executive Portfolio Overview • FY2026 Q4</span>
        ) : (
          <span className="truncate">
            {disguiseSheetNames ? 'Records' : chapterTitle}: {totalRows > 0 ? currentRow + 1 : 0} /{' '}
            {totalRows} ({pct}%)
          </span>
        )}
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <div className="hidden sm:flex items-center gap-3 text-[#605e5c]">
          <span>Average: {fakeAvg}</span>
          <span>Count: {totalRows}</span>
          <span>Sum: {fakeSum}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(80, zoom - 10))}
            className="p-0.5 hover:bg-[#e1dfdd] rounded cursor-pointer"
            title="Zoom Out"
          >
            <Minus className="w-3 h-3" />
          </button>
          <input
            type="range"
            min={80}
            max={130}
            step={5}
            value={zoom}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            className="w-16 accent-[#217346] cursor-pointer h-1"
            title={`Zoom ${zoom}%`}
          />
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(130, zoom + 10))}
            className="p-0.5 hover:bg-[#e1dfdd] rounded cursor-pointer"
            title="Zoom In"
          >
            <Plus className="w-3 h-3" />
          </button>
          <span className="w-9 text-right font-medium">{zoom}%</span>
        </div>
      </div>
    </footer>
  )
}
