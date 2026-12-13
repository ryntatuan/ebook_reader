import { describe, expect, it, vi } from 'vitest'
import ExcelJS from 'exceljs'
import JSZip from 'jszip'

const mobiMocks = vi.hoisted(() => ({
  initKf8File: vi.fn(),
  initMobiFile: vi.fn(),
}))

vi.mock('@lingo-reader/mobi-parser', () => ({
  initKf8File: mobiMocks.initKf8File,
  initMobiFile: mobiMocks.initMobiFile,
}))

import { htmlToParagraphs, htmlToParagraphsWithLinks } from '../parsers/htmlToParagraphs'
import { parseEpubFile } from '../parsers/epubParser'
import { parseAzw3File } from '../parsers/azw3Parser'
import { generateDisguisedSheetTitle } from '../parsers'
import { findTocChapterIndex, resolveRowTargetChapter } from '../utils/chapterMatch'
import { buildXlsxWorkbook, sanitizeSheetName } from '../utils/xlsxExporter'
import { DEMO_BOOK } from '../utils/sampleBook'
import type { Book } from '../types/book'

describe('htmlToParagraphs', () => {
  it('extracts Vietnamese UTF-8 paragraphs and strips scripts/styles', () => {
    const html = `
      <html>
        <head><style>body { color: red; }</style></head>
        <body>
          <script>alert('xss')</script>
          <h1>Chương 1: Khởi đầu mới</h1>
          <p>Ánh nắng ban mai chiếu rọi qua ô cửa sổ tầng mười bốn.</p>
          <div>Dòng một<br/>Dòng hai tiếng Việt có dấu</div>
        </body>
      </html>
    `
    const paragraphs = htmlToParagraphs(html)
    expect(paragraphs).toEqual([
      'Chương 1: Khởi đầu mới',
      'Ánh nắng ban mai chiếu rọi qua ô cửa sổ tầng mười bốn.',
      'Dòng một',
      'Dòng hai tiếng Việt có dấu',
    ])
  })

  it('splits paragraphs longer than 650 characters at sentence boundaries', () => {
    const sentence = 'Đây là một câu tiếng Việt đủ dài để kiểm tra việc tách đoạn tự động. '
    const longText = `<p>${sentence.repeat(14)}</p>`
    const paragraphs = htmlToParagraphs(longText)
    expect(paragraphs.length).toBeGreaterThan(1)
    for (const p of paragraphs) {
      expect(p.length).toBeLessThanOrEqual(650)
    }
  })

  it('extracts bare text nodes mixed with headings and <br/> directly inside <body>', () => {
    const html = `
      <html><body>
        <h2>Chương 621: Kẻ Cầu Đạo</h2>
        Đoạn văn thứ nhất nằm trực tiếp trong body.<br/><br/>
        Đoạn văn thứ hai sau thẻ br kép.
      </body></html>
    `
    expect(htmlToParagraphs(html)).toEqual([
      'Chương 621: Kẻ Cầu Đạo',
      'Đoạn văn thứ nhất nằm trực tiếp trong body.',
      'Đoạn văn thứ hai sau thẻ br kép.',
    ])
  })

  it('extracts mixed block children, bare text, and inline spans inside a container <div>', () => {
    const html = `
      <div class="content">
        <div class="title">Tiêu đề</div>
        Đoạn 1 trực tiếp trong div<br/>
        <span>Đoạn 2 trong span</span>
        <p>Đoạn 3 trong thẻ p</p>
      </div>
    `
    expect(htmlToParagraphs(html)).toEqual([
      'Tiêu đề',
      'Đoạn 1 trực tiếp trong div',
      'Đoạn 2 trong span',
      'Đoạn 3 trong thẻ p',
    ])
  })

  it('preserves full content in XHTML with self-closing <title/> and <div/>', () => {
    const xhtml = `<?xml version="1.0" encoding="utf-8"?>
      <html xmlns="http://www.w3.org/1999/xhtml">
        <head><title/></head>
        <body>
          <h3>Chương 10</h3>
          <div class="spacer"/>
          <p>Nội dung chương đầy đủ sau thẻ tự đóng.</p>
          Đoạn tiếp theo sau thẻ p.
        </body>
      </html>
    `
    expect(htmlToParagraphs(xhtml)).toEqual([
      'Chương 10',
      'Nội dung chương đầy đủ sau thẻ tự đóng.',
      'Đoạn tiếp theo sau thẻ p.',
    ])
  })

  it('attaches href for TOC links inside div+br while ignoring small footnote links in prose', () => {
    const html = `
      <div class="toc">
        <a href="ch1.xhtml">Chương 1</a><br/>
        <a href="ch2.xhtml">Chương 2</a>
      </div>
      <p>Đây là một đoạn văn rất dài trong truyện có chứa một chú thích nhỏ ở cuối câu <a href="fn.xhtml">[1]</a>.</p>
    `
    expect(htmlToParagraphsWithLinks(html)).toEqual([
      { text: 'Chương 1', href: 'ch1.xhtml' },
      { text: 'Chương 2', href: 'ch2.xhtml' },
      {
        text: 'Đây là một đoạn văn rất dài trong truyện có chứa một chú thích nhỏ ở cuối câu [1].',
        href: undefined,
      },
    ])
  })
})

describe('epubParser', () => {
  it('parses an in-memory EPUB archive with Vietnamese metadata, TOC, and chapters', async () => {
    const zip = new JSZip()
    zip.file(
      'META-INF/container.xml',
      `<?xml version="1.0" encoding="UTF-8"?>
       <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
         <rootfiles>
           <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
         </rootfiles>
       </container>`,
    )

    zip.file(
      'OEBPS/content.opf',
      `<?xml version="1.0" encoding="UTF-8"?>
       <package xmlns="http://www.idpf.org/2007/opf" version="2.0">
         <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
           <dc:title>Tiểu Thuyết Văn Phòng</dc:title>
           <dc:creator>Nguyễn Văn A</dc:creator>
         </metadata>
         <manifest>
           <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
           <item id="ch1" href="Text/ch1.xhtml" media-type="application/xhtml+xml"/>
           <item id="ch2" href="Text/ch2.xhtml" media-type="application/xhtml+xml"/>
         </manifest>
         <spine toc="ncx">
           <itemref idref="ch1"/>
           <itemref idref="ch2"/>
         </spine>
       </package>`,
    )

    zip.file(
      'OEBPS/toc.ncx',
      `<?xml version="1.0" encoding="UTF-8"?>
       <ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
         <navMap>
           <navPoint id="np1" playOrder="1">
             <navLabel><text>Chương 1: Ngày đầu tiên</text></navLabel>
             <content src="Text/ch1.xhtml"/>
           </navPoint>
           <navPoint id="np2" playOrder="2">
             <navLabel><text>Chương 2: Cuộc họp Sprint</text></navLabel>
             <content src="Text/ch2.xhtml"/>
           </navPoint>
         </navMap>
       </ncx>`,
    )

    zip.file(
      'OEBPS/Text/ch1.xhtml',
      `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Đoạn một của chương một.</p><p>Đoạn hai tiếng Việt.</p></body></html>`,
    )
    zip.file(
      'OEBPS/Text/ch2.xhtml',
      `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Nội dung chương hai đầy đủ dấu.</p></body></html>`,
    )

    const bytes = await zip.generateAsync({ type: 'uint8array' })
    const fakeFile = {
      name: 'tieu-thuyet.epub',
      arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    } as unknown as File

    const book = await parseEpubFile(fakeFile, generateDisguisedSheetTitle)

    expect(book.title).toBe('Tiểu Thuyết Văn Phòng')
    expect(book.author).toBe('Nguyễn Văn A')
    expect(book.format).toBe('epub')
    expect(book.chapters).toHaveLength(2)
    expect(book.chapters[0].title).toBe('Chương 1: Ngày đầu tiên')
    expect(book.chapters[0].disguisedTitle).toBe('Sprint_01')
    expect(book.chapters[0].paragraphs).toEqual(['Đoạn một của chương một.', 'Đoạn hai tiếng Việt.'])
    expect(book.chapters[1].title).toBe('Chương 2: Cuộc họp Sprint')
    expect(book.totalParagraphs).toBe(3)
  })
})

describe('xlsxExporter', () => {
  it('sanitizes and deduplicates Excel sheet names within 31 chars', () => {
    const used = new Set<string>()
    const a = sanitizeSheetName('Chương 1: [A/B\\C?*]', used)
    const b = sanitizeSheetName('Chương 1: [A/B\\C?*]', used)
    const long = sanitizeSheetName('Một cái tên chương cực kỳ dài vượt quá ba mươi mốt ký tự', used)

    expect(a).not.toMatch(/[\\/?*[\]:]/)
    expect(a.length).toBeLessThanOrEqual(31)
    expect(b).not.toBe(a)
    expect(b.length).toBeLessThanOrEqual(31)
    expect(long.length).toBeLessThanOrEqual(31)
  })

  it('builds a valid .xlsx workbook readable by ExcelJS with Executive_Summary and Vietnamese text', async () => {
    const wb = buildXlsxWorkbook(DEMO_BOOK, {
      fileName: 'Test_Export.xlsx',
      template: 'requirements',
      chapterStart: 0,
      chapterEnd: 1,
      sheetMode: 'per_chapter',
      disguiseSheetNames: true,
      includeExecutiveSummary: true,
    })

    const buffer = await wb.xlsx.writeBuffer()
    const readBack = new ExcelJS.Workbook()
    await readBack.xlsx.load(buffer)

    const sheetNames = readBack.worksheets.map((ws) => ws.name)
    expect(sheetNames).toEqual(['Executive_Summary', 'Sprint_01', 'Sprint_02'])

    const sprint1 = readBack.getWorksheet('Sprint_01')!
    expect(sprint1.getRow(1).getCell(1).value).toBe('Req ID')
    expect(sprint1.getRow(1).getCell(4).value).toBe('User Story / Acceptance Criteria')
    expect(sprint1.getRow(2).getCell(4).value).toBe(DEMO_BOOK.chapters[0].paragraphs[0])
    expect(sprint1.getRow(3).getCell(4).value).toBe(DEMO_BOOK.chapters[0].paragraphs[1])
  })
})

describe('TOC link extraction & chapter matching', () => {
  it('extracts hrefs from HTML TOC blocks via htmlToParagraphsWithLinks', () => {
    const html = `
      <div>
        <p><a href="ch1.xhtml">Chương 1: Khởi đầu</a></p>
        <p><a href="ch2.xhtml#top">Chương 2: Cuộc họp Sprint</a></p>
      </div>
    `
    const extracted = htmlToParagraphsWithLinks(html)
    expect(extracted).toEqual([
      { text: 'Chương 1: Khởi đầu', href: 'ch1.xhtml' },
      { text: 'Chương 2: Cuộc họp Sprint', href: 'ch2.xhtml#top' },
    ])
  })

  it('populates paragraphLinks in EPUB TOC pages and resolves target chapters', async () => {
    const zip = new JSZip()
    zip.file(
      'META-INF/container.xml',
      `<?xml version="1.0" encoding="UTF-8"?>
       <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
         <rootfiles>
           <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
         </rootfiles>
       </container>`,
    )
    zip.file(
      'OEBPS/content.opf',
      `<?xml version="1.0" encoding="UTF-8"?>
       <package xmlns="http://www.idpf.org/2007/opf" version="2.0">
         <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Book TOC Test</dc:title></metadata>
         <manifest>
           <item id="tocpage" href="Text/toc.xhtml" media-type="application/xhtml+xml"/>
           <item id="ch1" href="Text/ch1.xhtml" media-type="application/xhtml+xml"/>
           <item id="ch2" href="Text/ch2.xhtml" media-type="application/xhtml+xml"/>
         </manifest>
         <spine>
           <itemref idref="tocpage"/>
           <itemref idref="ch1"/>
           <itemref idref="ch2"/>
         </spine>
       </package>`,
    )
    zip.file(
      'OEBPS/Text/toc.xhtml',
      `<html xmlns="http://www.w3.org/1999/xhtml"><body>
        <p>Mục lục</p>
        <p><a href="ch1.xhtml">Chương 1</a></p>
        <p><a href="ch2.xhtml">Chương 2</a></p>
      </body></html>`,
    )
    zip.file(
      'OEBPS/Text/ch1.xhtml',
      `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Nội dung 1</p></body></html>`,
    )
    zip.file(
      'OEBPS/Text/ch2.xhtml',
      `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Nội dung 2</p></body></html>`,
    )

    const bytes = await zip.generateAsync({ type: 'uint8array' })
    const fakeFile = {
      name: 'toc-test.epub',
      arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    } as unknown as File

    const book = await parseEpubFile(fakeFile, generateDisguisedSheetTitle)
    expect(book.chapters[0].paragraphLinks).toEqual({ 1: 1, 2: 2 })
    expect(resolveRowTargetChapter(book, 0, 1)).toBe(1)
    expect(resolveRowTargetChapter(book, 0, 2)).toBe(2)
    expect(resolveRowTargetChapter(book, 0, 0)).toBeNull()
  })

  it('matches TOC row by chapter title even when paragraphLinks are absent (legacy IndexedDB book)', () => {
    const legacyBook: Book = {
      id: 'legacy-1',
      title: 'Truyện Dài',
      author: 'Tác giả',
      format: 'azw3',
      fileName: 'truyen.azw3',
      addedAt: 1,
      totalParagraphs: 4,
      chapters: [
        {
          id: 'ch-0',
          index: 0,
          title: 'Mục lục',
          disguisedTitle: 'Sprint_01',
          paragraphs: [
            'Chương 620: Trở Về Tổ Tinh (2)',
            'Chương 621: Kẻ Cầu Đạo (1)',
          ],
        },
        {
          id: 'ch-1',
          index: 1,
          title: 'Chương 620: Trở Về Tổ Tinh (2)',
          disguisedTitle: 'Sprint_621',
          paragraphs: ['Nội dung chương 620...'],
        },
        {
          id: 'ch-2',
          index: 2,
          title: 'Chương 621: Kẻ Cầu Đạo',
          disguisedTitle: 'Sprint_622',
          paragraphs: ['Chương 621: Kẻ Cầu Đạo (1)', 'Nội dung chương 621...'],
        },
      ],
    }

    expect(resolveRowTargetChapter(legacyBook, 0, 0)).toBe(1)
    expect(resolveRowTargetChapter(legacyBook, 0, 1)).toBe(2)
    expect(resolveRowTargetChapter(legacyBook, 2, 1)).toBeNull()
    expect(findTocChapterIndex(legacyBook)).toBe(0)
  })

  it('detects TOC chapter via paragraphLinks even without "Mục lục" title', () => {
    const linkedBook: Book = {
      id: 'linked-toc',
      title: 'Linked TOC',
      author: 'Author',
      format: 'epub',
      fileName: 'linked.epub',
      addedAt: 1,
      totalParagraphs: 6,
      chapters: [
        {
          id: 'ch-0',
          index: 0,
          title: 'Danh sách',
          disguisedTitle: 'Sprint_01',
          paragraphs: ['Mục 1', 'Mục 2', 'Mục 3'],
          paragraphLinks: { 0: 1, 1: 2, 2: 3 },
        },
        { id: 'ch-1', index: 1, title: 'Ch 1', disguisedTitle: 'Sprint_02', paragraphs: ['A'] },
        { id: 'ch-2', index: 2, title: 'Ch 2', disguisedTitle: 'Sprint_03', paragraphs: ['B'] },
        { id: 'ch-3', index: 3, title: 'Ch 3', disguisedTitle: 'Sprint_04', paragraphs: ['C'] },
      ],
    }

    expect(findTocChapterIndex(linkedBook)).toBe(0)
  })

  it('writes clickable internal hyperlinks in per_chapter and single_sheet .xlsx exports', async () => {
    const tocBook: Book = {
      id: 'xlsx-links-book',
      title: 'Truyện Có Mục Lục',
      author: 'Tác giả',
      format: 'epub',
      fileName: 'book.epub',
      addedAt: 1,
      totalParagraphs: 5,
      chapters: [
        {
          id: 'ch-0',
          index: 0,
          title: 'Mục lục',
          disguisedTitle: 'Sprint_01',
          paragraphs: ['Chương 1: Mở đầu', 'Chương 2: Tiếp theo'],
          paragraphLinks: { 0: 1, 1: 2 },
        },
        {
          id: 'ch-1',
          index: 1,
          title: 'Chương 1: Mở đầu',
          disguisedTitle: 'Sprint_02',
          paragraphs: ['Nội dung chương một.'],
        },
        {
          id: 'ch-2',
          index: 2,
          title: 'Chương 2: Tiếp theo',
          disguisedTitle: 'Sprint_03',
          paragraphs: ['Nội dung chương hai.'],
        },
      ],
    }

    // 1. Per-chapter mode
    const wbPerChapter = buildXlsxWorkbook(tocBook, {
      fileName: 'PerChapter.xlsx',
      template: 'requirements',
      chapterStart: 0,
      chapterEnd: 2,
      sheetMode: 'per_chapter',
      disguiseSheetNames: true,
      includeExecutiveSummary: false,
    })

    const buf1 = await wbPerChapter.xlsx.writeBuffer()
    const read1 = new ExcelJS.Workbook()
    await read1.xlsx.load(buf1)

    const tocSheet = read1.getWorksheet('Sprint_01')!
    const tocCell1 = tocSheet.getRow(2).getCell(4).value as ExcelJS.CellHyperlinkValue
    const tocCell2 = tocSheet.getRow(3).getCell(4).value as ExcelJS.CellHyperlinkValue
    expect(tocCell1.text).toBe('Chương 1: Mở đầu')
    expect(tocCell1.hyperlink).toBe("#'Sprint_02'!A1")
    expect(tocCell2.hyperlink).toBe("#'Sprint_03'!A1")

    const ch1Sheet = read1.getWorksheet('Sprint_02')!
    const backBtn = ch1Sheet.getRow(1).getCell(9).value as ExcelJS.CellHyperlinkValue
    const nextBtn = ch1Sheet.getRow(1).getCell(10).value as ExcelJS.CellHyperlinkValue
    expect(backBtn.text).toBe('← Index')
    expect(backBtn.hyperlink).toBe("#'Sprint_01'!A1")
    expect(nextBtn.text).toBe('Next →')
    expect(nextBtn.hyperlink).toBe("#'Sprint_03'!A1")

    // 2. Single-sheet mode
    const wbSingle = buildXlsxWorkbook(tocBook, {
      fileName: 'SingleSheet.xlsx',
      template: 'requirements',
      chapterStart: 0,
      chapterEnd: 2,
      sheetMode: 'single_sheet',
      disguiseSheetNames: true,
      includeExecutiveSummary: false,
    })

    const buf2 = await wbSingle.xlsx.writeBuffer()
    const read2 = new ExcelJS.Workbook()
    await read2.xlsx.load(buf2)

    const masterSheet = read2.getWorksheet('Master_Backlog')!
    const singleTocLink1 = masterSheet.getRow(2).getCell(4).value as ExcelJS.CellHyperlinkValue
    const singleTocLink2 = masterSheet.getRow(3).getCell(4).value as ExcelJS.CellHyperlinkValue
    const singleTopBtn = masterSheet.getRow(1).getCell(9).value as ExcelJS.CellHyperlinkValue
    expect(singleTocLink1.hyperlink).toBe("#'Master_Backlog'!D4")
    expect(singleTocLink2.hyperlink).toBe("#'Master_Backlog'!D5")
    expect(singleTopBtn.hyperlink).toBe("#'Master_Backlog'!A2")
  })

  it('scales Excel story column width proportionally to storyColWidthPx', async () => {
    const wb = buildXlsxWorkbook(DEMO_BOOK, {
      fileName: 'CustomWidth.xlsx',
      template: 'requirements',
      chapterStart: 0,
      chapterEnd: 0,
      sheetMode: 'per_chapter',
      disguiseSheetNames: true,
      includeExecutiveSummary: false,
      storyColWidthPx: 984,
    })

    const buffer = await wb.xlsx.writeBuffer()
    const readBack = new ExcelJS.Workbook()
    await readBack.xlsx.load(buffer)

    const ws = readBack.getWorksheet('Sprint_01')!
    expect(ws.getColumn(4).width).toBe(120)
  })
})

describe('azw3Parser', () => {
  it('parses KF8/AZW3 chapters, TOC, and paragraphLinks, and cleans up parser', async () => {
    const destroyMock = vi.fn()
    mobiMocks.initKf8File.mockResolvedValueOnce({
      getMetadata: () => ({ title: 'Truyện AZW3', author: ['Tác Giả AZW3'] }),
      getSpine: () => [{ id: 'sp0' }, { id: 'sp1' }],
      getToc: () => [{ label: 'Chương 1: Mở màn', href: 'ch1.html' }],
      resolveHref: (href: string) =>
        href.includes('ch1') ? { id: 'sp1', selector: '' } : undefined,
      loadChapter: (id: string) => {
        if (id === 'sp0') {
          return { html: '<div><a href="ch1.html">Chương 1: Mở màn</a></div>', css: [] }
        }
        return { html: '<p>Nội dung AZW3 tiếng Việt.</p>', css: [] }
      },
      destroy: destroyMock,
    })

    const fakeAzw3 = {
      name: 'demo.azw3',
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
    } as unknown as File

    const book = await parseAzw3File(fakeAzw3, generateDisguisedSheetTitle)

    expect(book.title).toBe('Truyện AZW3')
    expect(book.author).toBe('Tác Giả AZW3')
    expect(book.format).toBe('azw3')
    expect(book.chapters).toHaveLength(2)
    expect(book.chapters[0].paragraphLinks).toEqual({ 0: 1 })
    expect(book.chapters[1].title).toBe('Chương 1: Mở màn')
    expect(book.chapters[1].paragraphs).toEqual(['Nội dung AZW3 tiếng Việt.'])
    expect(destroyMock).toHaveBeenCalledTimes(1)
  })

  it('throws clear Vietnamese message when AZW3 file has DRM', async () => {
    mobiMocks.initKf8File.mockRejectedValueOnce(new Error('DRM encrypted book'))

    const fakeAzw3 = {
      name: 'locked.azw3',
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
    } as unknown as File

    await expect(parseAzw3File(fakeAzw3, generateDisguisedSheetTitle)).rejects.toThrow(/DRM/i)
  })
})
