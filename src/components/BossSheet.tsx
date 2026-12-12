import {
  BOSS_SHEET_COL_HEADERS,
  BOSS_SHEET_ROWS,
  type BossCell,
} from '../utils/bapmData'

interface BossSheetProps {
  selectedCell: { row: number; col: number }
  onSelectCell: (row: number, col: number, address: string, formulaText: string) => void
  showGridlines: boolean
  zoom: number
}

const ROW_NUM_WIDTH = 44

export function BossSheet({
  selectedCell,
  onSelectCell,
  showGridlines,
  zoom,
}: BossSheetProps) {
  const totalWidth =
    ROW_NUM_WIDTH + BOSS_SHEET_COL_HEADERS.reduce((acc, c) => acc + c.widthPx, 0)
  const fontSize = Math.round(12 * (zoom / 100))

  function getCellToneClass(cell: BossCell): string {
    switch (cell.tone) {
      case 'header':
        return 'bg-[#217346] text-white font-semibold'
      case 'section':
        return 'bg-[#e9ecef] text-[#252423] font-semibold'
      case 'good':
        return 'bg-[#eaf5ea] text-[#107c10] font-semibold'
      case 'warn':
        return 'bg-[#fef3c7] text-[#b45309] font-semibold'
      case 'muted':
        return 'bg-[#faf9f8]'
      default:
        return 'bg-white text-[#252423]'
    }
  }

  return (
    <div className="flex-1 overflow-auto bg-white relative select-none">
      <div style={{ minWidth: `${totalWidth}px` }}>
        {/* Column Letters */}
        <div className="sticky top-0 z-20 flex h-[22px] bg-[#f3f2f1] border-b border-[#d2d0ce] text-[11px] text-[#605e5c] font-medium">
          <div
            style={{ width: `${ROW_NUM_WIDTH}px` }}
            className="shrink-0 border-r border-[#d2d0ce] bg-[#f3f2f1] sticky left-0 z-30"
          />
          {BOSS_SHEET_COL_HEADERS.map((col, cIdx) => {
            const active = selectedCell.col === cIdx
            return (
              <div
                key={col.letter}
                style={{ width: `${col.widthPx}px` }}
                className={`shrink-0 border-r border-[#d2d0ce] flex items-center justify-center ${
                  active
                    ? 'bg-[#d7f0df] text-[#217346] font-semibold border-b-2 border-b-[#217346]'
                    : ''
                }`}
              >
                {col.letter}
              </div>
            )
          })}
        </div>

        {/* Rows */}
        {BOSS_SHEET_ROWS.map((rowCells, rIdx) => {
          const isRowActive = selectedCell.row === rIdx
          return (
            <div key={rIdx} className="flex min-h-[26px]">
              <div
                style={{ width: `${ROW_NUM_WIDTH}px` }}
                className={`shrink-0 border-r border-b border-[#d2d0ce] text-[11px] flex items-center justify-center sticky left-0 z-10 ${
                  isRowActive
                    ? 'bg-[#d7f0df] text-[#217346] font-bold border-r-2 border-r-[#217346]'
                    : 'bg-[#f3f2f1] text-[#605e5c]'
                }`}
              >
                {rIdx + 1}
              </div>

              {rowCells.map((cell, cIdx) => {
                const colDef = BOSS_SHEET_COL_HEADERS[cIdx]
                const isActive = isRowActive && selectedCell.col === cIdx
                const alignClass =
                  cell.align === 'center'
                    ? 'text-center justify-center'
                    : cell.align === 'right'
                      ? 'text-right justify-end'
                      : 'text-left'

                return (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    style={{ width: `${colDef.widthPx}px`, fontSize: `${fontSize}px` }}
                    onClick={() =>
                      onSelectCell(
                        rIdx,
                        cIdx,
                        `${colDef.letter}${rIdx + 1}`,
                        cell.formula || cell.value,
                      )
                    }
                    className={`shrink-0 px-2 py-1 flex items-center cursor-cell relative ${
                      showGridlines ? 'border-r border-b border-[#e1dfdd]' : 'border-r border-b border-transparent'
                    } ${getCellToneClass(cell)} ${cell.bold ? 'font-semibold' : ''} ${alignClass} ${
                      isActive ? 'outline-2 -outline-offset-2 outline-[#217346] z-10' : ''
                    }`}
                  >
                    <span className="truncate">{cell.value || '\u00A0'}</span>
                    {isActive && (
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
    </div>
  )
}
