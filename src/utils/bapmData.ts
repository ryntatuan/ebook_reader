import type { Book, CamouflageTemplate } from '../types/book'

export interface ColumnDef {
  key: string
  letter: string
  header: string
  widthPx: number
  excelWidth: number
  align?: 'left' | 'center' | 'right'
  isStory?: boolean
}

export const TEMPLATE_LABELS: Record<CamouflageTemplate, string> = {
  requirements: 'Requirements Traceability',
  uat_defects: 'UAT Test & Defects',
  raid_log: 'RAID & Risk Log',
}

export const TEMPLATE_COLUMNS: Record<CamouflageTemplate, ColumnDef[]> = {
  requirements: [
    { key: 'c0', letter: 'A', header: 'Req ID', widthPx: 92, excelWidth: 13, align: 'center' },
    { key: 'c1', letter: 'B', header: 'Module', widthPx: 120, excelWidth: 17, align: 'left' },
    { key: 'c2', letter: 'C', header: 'Priority', widthPx: 86, excelWidth: 12, align: 'center' },
    {
      key: 'c3',
      letter: 'D',
      header: 'User Story / Acceptance Criteria',
      widthPx: 620,
      excelWidth: 74,
      align: 'left',
      isStory: true,
    },
    { key: 'c4', letter: 'E', header: 'Status', widthPx: 112, excelWidth: 16, align: 'center' },
    { key: 'c5', letter: 'F', header: 'Owner', widthPx: 112, excelWidth: 16, align: 'left' },
    { key: 'c6', letter: 'G', header: 'Sprint', widthPx: 92, excelWidth: 13, align: 'center' },
    { key: 'c7', letter: 'H', header: 'Est (h)', widthPx: 74, excelWidth: 10, align: 'right' },
  ],
  uat_defects: [
    { key: 'c0', letter: 'A', header: 'Case ID', widthPx: 92, excelWidth: 13, align: 'center' },
    { key: 'c1', letter: 'B', header: 'Feature', widthPx: 124, excelWidth: 18, align: 'left' },
    { key: 'c2', letter: 'C', header: 'Severity', widthPx: 88, excelWidth: 13, align: 'center' },
    {
      key: 'c3',
      letter: 'D',
      header: 'Expected Behavior / Test Notes',
      widthPx: 620,
      excelWidth: 74,
      align: 'left',
      isStory: true,
    },
    { key: 'c4', letter: 'E', header: 'Result', widthPx: 106, excelWidth: 15, align: 'center' },
    { key: 'c5', letter: 'F', header: 'Tester', widthPx: 112, excelWidth: 16, align: 'left' },
    { key: 'c6', letter: 'G', header: 'Env', widthPx: 88, excelWidth: 12, align: 'center' },
    { key: 'c7', letter: 'H', header: 'Build', widthPx: 82, excelWidth: 12, align: 'center' },
  ],
  raid_log: [
    { key: 'c0', letter: 'A', header: 'Item ID', widthPx: 92, excelWidth: 13, align: 'center' },
    { key: 'c1', letter: 'B', header: 'Type', widthPx: 112, excelWidth: 16, align: 'center' },
    { key: 'c2', letter: 'C', header: 'Impact', widthPx: 86, excelWidth: 12, align: 'center' },
    {
      key: 'c3',
      letter: 'D',
      header: 'Description & Mitigation Plan',
      widthPx: 620,
      excelWidth: 74,
      align: 'left',
      isStory: true,
    },
    { key: 'c4', letter: 'E', header: 'Owner', widthPx: 116, excelWidth: 16, align: 'left' },
    { key: 'c5', letter: 'F', header: 'Due Date', widthPx: 104, excelWidth: 14, align: 'center' },
    { key: 'c6', letter: 'G', header: 'Status', widthPx: 104, excelWidth: 14, align: 'center' },
    { key: 'c7', letter: 'H', header: 'Progress', widthPx: 82, excelWidth: 11, align: 'right' },
  ],
}

export const CLEAN_MODE_COLUMN: ColumnDef = {
  key: 'c0',
  letter: 'A',
  header: 'Specification Notes',
  widthPx: 860,
  excelWidth: 100,
  align: 'left',
  isStory: true,
}

// Deterministic pseudo-random helper seeded by chapter and row
function seededIndex(chapterIdx: number, rowIdx: number, salt: number, length: number): number {
  let h = (chapterIdx + 1) * 374761393 + (rowIdx + 1) * 668265263 + salt * 1274126177
  h = (h ^ (h >>> 13)) * 1274126177
  h = h ^ (h >>> 16)
  return Math.abs(h) % length
}

const MODULES = [
  'Core Auth & SSO',
  'Payment Gateway',
  'Order Workflow',
  'ERP Sync API',
  'Reporting Engine',
  'RBAC & Audit',
  'Notification Hub',
  'Customer Portal',
  'Billing Ledger',
  'Webhook Queue',
]

const PRIORITIES = ['P1 - Critical', 'P2 - High', 'P2 - High', 'P3 - Medium', 'P3 - Medium', 'P4 - Low']
const REQ_STATUSES = ['Approved', 'In Review', 'UAT Ready', 'Done', 'In Progress', 'Baseline']
const OWNERS = [
  'Minh.Nguyen',
  'Linh.Tran',
  'Huy.Le',
  'Thao.Pham',
  'Duc.Hoang',
  'Anh.Vu',
  'Khang.Do',
  'Trang.Bui',
]
const EST_HOURS = ['2', '3', '5', '8', '13', '4', '6', '10']

const UAT_SEVERITIES = ['S1 - Blocker', 'S2 - Major', 'S2 - Major', 'S3 - Minor', 'S3 - Minor', 'S4 - Cosmetic']
const UAT_RESULTS = ['Passed', 'Passed', 'Passed', 'Retest', 'In Progress', 'Verified']
const UAT_ENVS = ['UAT-01', 'UAT-02', 'Staging', 'Pre-Prod']

const RAID_TYPES = ['Risk', 'Assumption', 'Issue', 'Dependency']
const RAID_IMPACTS = ['High', 'Medium', 'Medium', 'Low', 'Critical']
const RAID_STATUSES = ['Mitigating', 'Open', 'Monitored', 'Closed', 'Escalated']
const RAID_PROGRESS = ['25%', '40%', '60%', '75%', '90%', '100%']

export function generateFakeRowCells(
  template: CamouflageTemplate,
  chapterIdx: number,
  rowIdx: number,
): string[] {
  const globalNum = chapterIdx * 100 + rowIdx + 1

  if (template === 'requirements') {
    const id = `REQ-${String(globalNum).padStart(4, '0')}`
    const mod = MODULES[seededIndex(chapterIdx, rowIdx, 1, MODULES.length)]
    const prio = PRIORITIES[seededIndex(chapterIdx, rowIdx, 2, PRIORITIES.length)]
    const status = REQ_STATUSES[seededIndex(chapterIdx, rowIdx, 3, REQ_STATUSES.length)]
    const owner = OWNERS[seededIndex(chapterIdx, rowIdx, 4, OWNERS.length)]
    const sprint = `SP-${String((chapterIdx % 12) + 14).padStart(2, '0')}`
    const est = EST_HOURS[seededIndex(chapterIdx, rowIdx, 5, EST_HOURS.length)]
    return [id, mod, prio, '', status, owner, sprint, est]
  }

  if (template === 'uat_defects') {
    const id = `TC-${String(globalNum).padStart(4, '0')}`
    const feat = MODULES[seededIndex(chapterIdx, rowIdx, 11, MODULES.length)]
    const sev = UAT_SEVERITIES[seededIndex(chapterIdx, rowIdx, 12, UAT_SEVERITIES.length)]
    const res = UAT_RESULTS[seededIndex(chapterIdx, rowIdx, 13, UAT_RESULTS.length)]
    const tester = OWNERS[seededIndex(chapterIdx, rowIdx, 14, OWNERS.length)]
    const env = UAT_ENVS[seededIndex(chapterIdx, rowIdx, 15, UAT_ENVS.length)]
    const build = `v2.${(chapterIdx % 5) + 4}.${(rowIdx % 9) + 1}`
    return [id, feat, sev, '', res, tester, env, build]
  }

  // raid_log
  const id = `RAID-${String(globalNum).padStart(3, '0')}`
  const type = RAID_TYPES[seededIndex(chapterIdx, rowIdx, 21, RAID_TYPES.length)]
  const impact = RAID_IMPACTS[seededIndex(chapterIdx, rowIdx, 22, RAID_IMPACTS.length)]
  const owner = OWNERS[seededIndex(chapterIdx, rowIdx, 23, OWNERS.length)]
  const day = String(((rowIdx * 3 + chapterIdx) % 28) + 1).padStart(2, '0')
  const month = String(((chapterIdx + 9) % 12) + 1).padStart(2, '0')
  const due = `2026-${month}-${day}`
  const status = RAID_STATUSES[seededIndex(chapterIdx, rowIdx, 24, RAID_STATUSES.length)]
  const prog = RAID_PROGRESS[seededIndex(chapterIdx, rowIdx, 25, RAID_PROGRESS.length)]
  return [id, type, impact, '', owner, due, status, prog]
}

const STEALTH_DISPLAY_PATTERNS = [
  (n: number) => `=VLOOKUP(A${n}, Ref_Spec!$A:$D, 4, FALSE)`,
  (n: number) => `SPEC-${1000 + n} [Signed-Off v2.${(n % 4) + 1}]`,
  (n: number) => `${(85 + (n % 15)).toFixed(1)}% Coverage`,
  (n: number) => `=IF(E${n}="Approved", H${n}*1.15, H${n})`,
  (n: number) => `API_Contract_v${(n % 3) + 1}.${n % 9} (Verified)`,
  (n: number) => `BR-${String(n).padStart(4, '0')}: SLA <= ${(n % 3) + 1}50ms`,
  (n: number) => `=INDEX(Backlog!$C$2:$C$500, ${n})`,
]

/**
 * Generates realistic fake Excel cell content for Column D when Formula Bar Stealth Mode is active.
 */
export function generateStealthCellValue(chapterIdx: number, rowIdx: number): string {
  const n = rowIdx + 2
  const idx = seededIndex(chapterIdx, rowIdx, 99, STEALTH_DISPLAY_PATTERNS.length)
  return STEALTH_DISPLAY_PATTERNS[idx](n)
}

export interface BossCell {
  value: string
  formula?: string
  align?: 'left' | 'center' | 'right'
  bold?: boolean
  tone?: 'header' | 'section' | 'good' | 'warn' | 'muted' | 'normal'
}

export const BOSS_SHEET_TITLE = 'Executive_Summary'

export const BOSS_SHEET_COL_HEADERS = [
  { letter: 'A', widthPx: 120, excelWidth: 18 },
  { letter: 'B', widthPx: 260, excelWidth: 34 },
  { letter: 'C', widthPx: 130, excelWidth: 18 },
  { letter: 'D', widthPx: 140, excelWidth: 20 },
  { letter: 'E', widthPx: 140, excelWidth: 20 },
  { letter: 'F', widthPx: 130, excelWidth: 18 },
  { letter: 'G', widthPx: 250, excelWidth: 34 },
]

export const BOSS_SHEET_ROWS: BossCell[][] = [
  [
    { value: 'PROJECT CODE', bold: true, tone: 'header', align: 'center' },
    { value: 'PROGRAM / WORKSTREAM', bold: true, tone: 'header' },
    { value: 'PHASE', bold: true, tone: 'header', align: 'center' },
    { value: 'COMPLETION', bold: true, tone: 'header', align: 'right' },
    { value: 'BUDGET (USD)', bold: true, tone: 'header', align: 'right' },
    { value: 'RAG STATUS', bold: true, tone: 'header', align: 'center' },
    { value: 'BA / PM EXECUTIVE NOTES', bold: true, tone: 'header' },
  ],
  [
    { value: 'PRJ-2026-01', align: 'center' },
    { value: 'Core Banking API Modernization', bold: true },
    { value: 'UAT Cycle 2', align: 'center' },
    { value: '86.4%', formula: '=AVERAGE(D3:D7)', align: 'right' },
    { value: '$142,500', formula: '=SUM(E3:E7)', align: 'right' },
    { value: 'GREEN', tone: 'good', align: 'center', bold: true },
    { value: 'All P1 endpoints signed off by Enterprise Architecture.' },
  ],
  [
    { value: 'PRJ-2026-02', align: 'center' },
    { value: 'SSO & Identity Federation (OAuth2)' },
    { value: 'Prod Rollout', align: 'center' },
    { value: '94.0%', formula: '=ROUND(47/50, 3)', align: 'right' },
    { value: '$38,000', align: 'right' },
    { value: 'GREEN', tone: 'good', align: 'center', bold: true },
    { value: 'Zero regression defects found in canary deployment.' },
  ],
  [
    { value: 'PRJ-2026-03', align: 'center' },
    { value: 'ERP Order Reconciliation Engine' },
    { value: 'SIT', align: 'center' },
    { value: '72.5%', formula: '=C4/58', align: 'right' },
    { value: '$46,200', align: 'right' },
    { value: 'AMBER', tone: 'warn', align: 'center', bold: true },
    { value: 'Pending vendor schema confirmation for batch webhook.' },
  ],
  [
    { value: 'PRJ-2026-04', align: 'center' },
    { value: 'Customer Self-Service Portal v3' },
    { value: 'UAT Cycle 1', align: 'center' },
    { value: '88.0%', align: 'right' },
    { value: '$31,800', align: 'right' },
    { value: 'GREEN', tone: 'good', align: 'center', bold: true },
    { value: 'Stakeholder demo approved; 3 minor UI tickets queued.' },
  ],
  [
    { value: 'PRJ-2026-05', align: 'center' },
    { value: 'Automated Billing & Tax Ledger' },
    { value: 'Design Freeze', align: 'center' },
    { value: '91.2%', align: 'right' },
    { value: '$26,500', align: 'right' },
    { value: 'GREEN', tone: 'good', align: 'center', bold: true },
    { value: 'BRD v2.4 baselined with Finance & Legal compliance.' },
  ],
  [
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
  ],
  [
    { value: 'KPI METRIC', bold: true, tone: 'section', align: 'center' },
    { value: 'SPRINT VELOCITY & QUALITY TRACKER', bold: true, tone: 'section' },
    { value: 'TARGET', bold: true, tone: 'section', align: 'right' },
    { value: 'ACTUAL', bold: true, tone: 'section', align: 'right' },
    { value: 'VARIANCE', bold: true, tone: 'section', align: 'right' },
    { value: 'TREND', bold: true, tone: 'section', align: 'center' },
    { value: 'ACTION REQUIRED', bold: true, tone: 'section' },
  ],
  [
    { value: 'KPI-01', align: 'center' },
    { value: 'Sprint Story Points Committed vs Done' },
    { value: '65 pts', align: 'right' },
    { value: '63 pts', align: 'right' },
    { value: '-3.1%', formula: '=(D9-C9)/C9', align: 'right' },
    { value: 'Stable', tone: 'good', align: 'center' },
    { value: 'Carry-over 2 pts (REQ-0412) prioritized for Sprint 16.' },
  ],
  [
    { value: 'KPI-02', align: 'center' },
    { value: 'UAT Test Case Pass Rate' },
    { value: '95.0%', align: 'right' },
    { value: '96.4%', align: 'right' },
    { value: '+1.4%', formula: '=D10-C10', align: 'right' },
    { value: 'On Track', tone: 'good', align: 'center' },
    { value: '184 / 191 test cases passed in regression suite.' },
  ],
  [
    { value: 'KPI-03', align: 'center' },
    { value: 'Open S1 / S2 Production Defects' },
    { value: '0', align: 'right' },
    { value: '0', align: 'right' },
    { value: '0', formula: '=D11-C11', align: 'right' },
    { value: 'Optimal', tone: 'good', align: 'center' },
    { value: 'SLA compliance 100% across Q4 release window.' },
  ],
  [
    { value: 'KPI-04', align: 'center' },
    { value: 'Requirements Sign-off Lead Time (Days)' },
    { value: '4.0', align: 'right' },
    { value: '3.6', align: 'right' },
    { value: '-10.0%', formula: '=(D12-C12)/C12', align: 'right' },
    { value: 'Improved', tone: 'good', align: 'center' },
    { value: 'Early BA walkthroughs reduced review cycles.' },
  ],
  [
    { value: 'KPI-05', align: 'center' },
    { value: 'Change Request Scope Creep Index' },
    { value: '5.0%', align: 'right' },
    { value: '6.2%', align: 'right' },
    { value: '+1.2%', formula: '=D13-C13', align: 'right' },
    { value: 'Watch', tone: 'warn', align: 'center' },
    { value: '2 CRs deferred to Phase 2 backlog per CCB decision.' },
  ],
  [
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
    { value: '', tone: 'muted' },
  ],
  [
    { value: 'UPCOMING', bold: true, tone: 'section', align: 'center' },
    { value: 'RELEASE MILESTONE SCHEDULE', bold: true, tone: 'section' },
    { value: 'OWNER', bold: true, tone: 'section', align: 'center' },
    { value: 'TARGET DATE', bold: true, tone: 'section', align: 'center' },
    { value: 'GATE', bold: true, tone: 'section', align: 'center' },
    { value: 'SIGN-OFF', bold: true, tone: 'section', align: 'center' },
    { value: 'DEPENDENCIES', bold: true, tone: 'section' },
  ],
  [
    { value: 'MS-101', align: 'center' },
    { value: 'BRD v3.0 & API Spec Freeze' },
    { value: 'Minh.Nguyen', align: 'center' },
    { value: '2026-12-15', align: 'center' },
    { value: 'Gate 2', align: 'center' },
    { value: 'Approved', tone: 'good', align: 'center' },
    { value: 'None — cleared by Security & Architecture Board.' },
  ],
  [
    { value: 'MS-102', align: 'center' },
    { value: 'UAT Cycle 2 Sign-off & Go/No-Go' },
    { value: 'Linh.Tran', align: 'center' },
    { value: '2026-12-19', align: 'center' },
    { value: 'Gate 3', align: 'center' },
    { value: 'Pending', tone: 'warn', align: 'center' },
    { value: 'Requires final QA sign-off on payment retry flow.' },
  ],
  [
    { value: 'MS-103', align: 'center' },
    { value: 'Production Cutover & Smoke Test' },
    { value: 'Huy.Le', align: 'center' },
    { value: '2026-12-22', align: 'center' },
    { value: 'Gate 4', align: 'center' },
    { value: 'Scheduled', align: 'center' },
    { value: 'CAB window reserved 22:00 - 01:00 UTC+7.' },
  ],
]

export function getBookFormatLabel(book: Book | null): string {
  if (!book) return 'No Workbook'
  return `${book.title} (${book.format.toUpperCase()})`
}
