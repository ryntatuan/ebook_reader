import { useState } from 'react'
import {
  AlignJustify,
  Bold,
  BookOpen,
  CornerDownLeft,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderOpen,
  Grid,
  HelpCircle,
  Italic,
  Layers,
  Minus,
  Plus,
  Shield,
  SlidersHorizontal,
  Table,
  Terminal,
  WrapText,
} from 'lucide-react'
import type { CamouflageTemplate, DisplayMode, ReaderSettings } from '../types/book'

type RibbonTab = 'File' | 'Home' | 'Insert' | 'Formulas' | 'Data' | 'Review' | 'View'

interface ExcelRibbonProps {
  settings: ReaderSettings
  bossMode: boolean
  canBackToToc?: boolean
  onBackToToc?: () => void
  onUpdateSettings: (patch: Partial<ReaderSettings>) => void
  onOpenLibrary: () => void
  onOpenExport: () => void
  onOpenJump: () => void
  onToggleBossMode: () => void
  onToggleHelp: () => void
}

export function ExcelRibbon({
  settings,
  bossMode,
  canBackToToc,
  onBackToToc,
  onUpdateSettings,
  onOpenLibrary,
  onOpenExport,
  onOpenJump,
  onToggleBossMode,
  onToggleHelp,
}: ExcelRibbonProps) {
  const [activeTab, setActiveTab] = useState<RibbonTab>('Home')

  const tabs: RibbonTab[] = ['File', 'Home', 'Insert', 'Formulas', 'Data', 'Review', 'View']

  function handleTabClick(tab: RibbonTab) {
    if (tab === 'File') {
      onOpenLibrary()
      return
    }
    setActiveTab(tab)
  }

  return (
    <div className="bg-[#f3f2f1] border-b border-[#d2d0ce] select-none shrink-0">
      {/* Ribbon Tab Strip */}
      <div className="flex items-center px-2 pt-1 gap-0.5 text-[12px] bg-[#f3f2f1]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab
          return (
            <button
              key={tab}
              type="button"
              onClick={() => handleTabClick(tab)}
              className={`px-3 py-1 rounded-t-[4px] transition-colors cursor-pointer ${
                isActive
                  ? 'bg-white text-[#217346] font-semibold border-t border-x border-[#e1dfdd] -mb-[1px] pb-[5px] z-10'
                  : 'text-[#323130] hover:bg-[#e1dfdd]/60'
              }`}
            >
              {tab}
            </button>
          )
        })}

        <div className="ml-auto flex items-center gap-2 pr-2 text-[11px] text-[#605e5c]">
          <button
            type="button"
            onClick={onOpenExport}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#217346] text-white hover:bg-[#1a5c38] font-medium cursor-pointer"
            title="Xuất ra file .xlsx thật mở bằng Microsoft Excel (Ctrl+E)"
          >
            <Download className="w-3 h-3" />
            <span>Export .xlsx</span>
          </button>
        </div>
      </div>

      {/* Ribbon Toolbar Content */}
      <div className="bg-white border-t border-[#e1dfdd] px-3 py-1.5 flex items-center gap-2 overflow-x-auto min-h-[54px]">
        {activeTab === 'Home' && (
          <>
            {/* Font & Text formatting */}
            <div className="flex items-center gap-1 pr-3 border-r border-[#edebe9] shrink-0">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1">
                  <span className="text-[11px] px-2 py-0.5 border border-[#d2d0ce] rounded-[2px] bg-[#faf9f8] text-[#323130] w-24 truncate">
                    Calibri
                  </span>
                  <div className="flex items-center border border-[#d2d0ce] rounded-[2px] bg-[#faf9f8]">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ fontSize: Math.max(10, settings.fontSize - 1) })
                      }
                      className="px-1 py-0.5 hover:bg-[#edebe9] cursor-pointer"
                      title="Giảm cỡ chữ"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-[11px] px-1.5 font-medium min-w-[24px] text-center">
                      {settings.fontSize}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ fontSize: Math.min(18, settings.fontSize + 1) })
                      }
                      className="px-1 py-0.5 hover:bg-[#edebe9] cursor-pointer"
                      title="Tăng cỡ chữ"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ mutedText: !settings.mutedText })}
                    className={`px-1.5 py-0.5 rounded-[2px] text-[11px] flex items-center gap-1 cursor-pointer ${
                      settings.mutedText
                        ? 'bg-[#d7f0df] text-[#217346] font-semibold'
                        : 'hover:bg-[#f3f2f1] text-[#323130]'
                    }`}
                    title="Làm mờ chữ (độ tương phản thấp khi ngồi nơi đông người)"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Muted</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ wrapText: !settings.wrapText })}
                    className={`px-1.5 py-0.5 rounded-[2px] text-[11px] flex items-center gap-1 cursor-pointer ${
                      settings.wrapText
                        ? 'bg-[#d7f0df] text-[#217346] font-semibold'
                        : 'hover:bg-[#f3f2f1] text-[#323130]'
                    }`}
                    title="Wrap Text (xuống dòng trong ô)"
                  >
                    <WrapText className="w-3 h-3" />
                    <span>Wrap Text</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Stealth Display Modes */}
            <div className="flex flex-col gap-0.5 pr-3 border-r border-[#edebe9] shrink-0">
              <span className="text-[10px] text-[#605e5c] uppercase tracking-wider font-medium">
                Reading Mode
              </span>
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'table', label: 'Table', icon: Table, tip: 'Hiện chữ truyện trong cột D kèm cột dữ liệu BA/PM giả' },
                    { id: 'formula', label: 'Formula (fx)', icon: Terminal, tip: 'Siêu ẩn: Grid chỉ hiện công thức giả, đọc chữ truyện trên thanh fx' },
                    { id: 'clean', label: 'Clean Grid', icon: AlignJustify, tip: '1 cột rộng thoáng để đọc nhanh' },
                  ] as { id: DisplayMode; label: string; icon: typeof Table; tip: string }[]
                ).map((m) => {
                  const Icon = m.icon
                  const active = settings.displayMode === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateSettings({ displayMode: m.id })}
                      title={m.tip}
                      className={`px-2 py-1 rounded-[3px] text-[11px] flex items-center gap-1 border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#e6f4ea] border-[#217346] text-[#217346] font-semibold'
                          : 'bg-white border-[#e1dfdd] text-[#323130] hover:bg-[#f3f2f1]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* IT BA/PM Camouflage Template */}
            <div className="flex flex-col gap-0.5 pr-3 border-r border-[#edebe9] shrink-0">
              <span className="text-[10px] text-[#605e5c] uppercase tracking-wider font-medium">
                IT BA/PM Template
              </span>
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'requirements', label: 'Requirements' },
                    { id: 'uat_defects', label: 'UAT & Defects' },
                    { id: 'raid_log', label: 'RAID Log' },
                  ] as { id: CamouflageTemplate; label: string }[]
                ).map((tpl) => {
                  const active = settings.template === tpl.id
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onUpdateSettings({ template: tpl.id })}
                      className={`px-2 py-1 rounded-[3px] text-[11px] border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#e6f4ea] border-[#217346] text-[#217346] font-semibold'
                          : 'bg-white border-[#e1dfdd] text-[#323130] hover:bg-[#f3f2f1]'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenLibrary}
                className="px-2.5 py-1.5 rounded-[3px] text-[11px] border border-[#e1dfdd] hover:bg-[#f3f2f1] flex items-center gap-1.5 cursor-pointer text-[#323130]"
                title="Mở thư viện / Tải file EPUB, AZW3 (Ctrl+O)"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#217346]" />
                <span>Open Book</span>
              </button>
              <button
                type="button"
                onClick={onOpenJump}
                className="px-2.5 py-1.5 rounded-[3px] text-[11px] border border-[#e1dfdd] hover:bg-[#f3f2f1] flex items-center gap-1.5 cursor-pointer text-[#323130]"
                title="Chuyển nhanh tới chương hoặc dòng"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#217346]" />
                <span>Go To</span>
              </button>
              {canBackToToc && onBackToToc && (
                <button
                  type="button"
                  onClick={onBackToToc}
                  className="px-2.5 py-1.5 rounded-[3px] text-[11px] border border-[#e1dfdd] hover:bg-[#f3f2f1] flex items-center gap-1.5 cursor-pointer text-[#323130]"
                  title="Quay lại trang Mục lục (Alt+B hoặc Alt+Home)"
                >
                  <CornerDownLeft className="w-3.5 h-3.5 text-[#217346]" />
                  <span>Index</span>
                </button>
              )}
            </div>
          </>
        )}

        {activeTab === 'Data' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenExport}
              className="px-3 py-1.5 rounded-[3px] text-[12px] bg-[#217346] text-white hover:bg-[#1a5c38] flex items-center gap-1.5 font-medium cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Real .xlsx Workbook (Ctrl+E)</span>
            </button>
            <button
              type="button"
              onClick={onOpenJump}
              className="px-3 py-1.5 rounded-[3px] text-[12px] border border-[#d2d0ce] hover:bg-[#f3f2f1] flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#217346]" />
              <span>Jump to Chapter / Row</span>
            </button>
            <button
              type="button"
              onClick={onOpenLibrary}
              className="px-3 py-1.5 rounded-[3px] text-[12px] border border-[#d2d0ce] hover:bg-[#f3f2f1] flex items-center gap-1.5 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#217346]" />
              <span>Import .epub / .azw3</span>
            </button>
          </div>
        )}

        {activeTab === 'View' && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onUpdateSettings({ showGridlines: !settings.showGridlines })}
              className={`px-2.5 py-1 rounded-[3px] text-[12px] border flex items-center gap-1.5 cursor-pointer ${
                settings.showGridlines
                  ? 'bg-[#e6f4ea] border-[#217346] text-[#217346] font-medium'
                  : 'border-[#d2d0ce] hover:bg-[#f3f2f1]'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Gridlines</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ disguiseSheetNames: !settings.disguiseSheetNames })
              }
              className={`px-2.5 py-1 rounded-[3px] text-[12px] border flex items-center gap-1.5 cursor-pointer ${
                settings.disguiseSheetNames
                  ? 'bg-[#e6f4ea] border-[#217346] text-[#217346] font-medium'
                  : 'border-[#d2d0ce] hover:bg-[#f3f2f1]'
              }`}
              title="Đổi tên các Sheet chương thành Sprint_01, Sprint_02..."
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Disguise Sheet Names</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ disguiseTabTitle: !settings.disguiseTabTitle })}
              className={`px-2.5 py-1 rounded-[3px] text-[12px] border flex items-center gap-1.5 cursor-pointer ${
                settings.disguiseTabTitle
                  ? 'bg-[#e6f4ea] border-[#217346] text-[#217346] font-medium'
                  : 'border-[#d2d0ce] hover:bg-[#f3f2f1]'
              }`}
              title="Đổi tiêu đề & icon tab trình duyệt thành Excel"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Disguise Browser Tab</span>
            </button>

            <button
              type="button"
              onClick={onToggleBossMode}
              className={`px-2.5 py-1 rounded-[3px] text-[12px] border flex items-center gap-1.5 cursor-pointer ${
                bossMode
                  ? 'bg-amber-100 border-amber-500 text-amber-900 font-semibold'
                  : 'border-[#d2d0ce] hover:bg-[#f3f2f1]'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Boss Mode (Esc)</span>
            </button>

            <button
              type="button"
              onClick={onToggleHelp}
              className="px-2.5 py-1 rounded-[3px] text-[12px] border border-[#d2d0ce] hover:bg-[#f3f2f1] flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#217346]" />
              <span>Shortcuts</span>
            </button>
          </div>
        )}

        {(activeTab === 'Insert' || activeTab === 'Formulas' || activeTab === 'Review') && (
          <div className="flex items-center gap-3 text-[11px] text-[#605e5c]">
            <span className="px-2 py-1 rounded bg-[#faf9f8] border border-[#edebe9] flex items-center gap-1">
              <Bold className="w-3 h-3" /> PivotTable
            </span>
            <span className="px-2 py-1 rounded bg-[#faf9f8] border border-[#edebe9] flex items-center gap-1">
              <Italic className="w-3 h-3" /> AutoSum (Σ)
            </span>
            <span className="px-2 py-1 rounded bg-[#faf9f8] border border-[#edebe9]">
              Data Validation
            </span>
            <span className="text-[#8a8886]">
              — Chọn tab <strong>Home</strong> để đổi chế độ đọc hoặc <strong>Data</strong> để xuất .xlsx
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
