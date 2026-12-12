import { initKf8File, initMobiFile } from '@lingo-reader/mobi-parser'
import type { Kf8TocItem, MobiTocItem } from '@lingo-reader/mobi-parser'
import type { Book, Chapter } from '../types/book'
import { htmlToParagraphsWithLinks, type ExtractedParagraph } from './htmlToParagraphs'

function flattenTocLabels(
  items: (Kf8TocItem | MobiTocItem)[],
  resolveHref: (href: string) => { id: string } | undefined,
  map: Map<string, string>,
) {
  for (const item of items) {
    if (item.href && item.label) {
      try {
        const resolved = resolveHref(item.href)
        if (resolved?.id && !map.has(resolved.id)) {
          map.set(resolved.id, item.label.replace(/\s+/g, ' ').trim())
        }
      } catch {
        // Ignore unresolvable TOC hrefs
      }
    }
    if (item.children?.length) {
      flattenTocLabels(item.children, resolveHref, map)
    }
  }
}

function isDrmError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase()
  return (
    msg.includes('drm') ||
    msg.includes('encrypt') ||
    msg.includes('voucher') ||
    msg.includes('tamper') ||
    msg.includes('pid')
  )
}

export async function parseAzw3File(
  file: File,
  disguiseTitleFn: (index: number) => string,
): Promise<Book> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let parser: Awaited<ReturnType<typeof initKf8File>> | Awaited<ReturnType<typeof initMobiFile>> | null = null

  try {
    try {
      parser = await initKf8File(bytes)
    } catch (kf8Err) {
      if (isDrmError(kf8Err)) {
        throw new Error(
          'File AZW3/KF8 này có khóa DRM (Amazon DRM) nên không thể giải mã trên trình duyệt. Vui lòng dùng file không có DRM.',
        )
      }
      // Fallback to classic MOBI parser for dual-format or MOBI-wrapped files
      try {
        parser = await initMobiFile(bytes)
      } catch (mobiErr) {
        if (isDrmError(mobiErr)) {
          throw new Error(
            'File AZW3/MOBI này có khóa DRM nên không thể đọc. Vui lòng dùng file không có DRM.',
          )
        }
        throw kf8Err
      }
    }

    const meta = parser.getMetadata()
    const spine = parser.getSpine()
    const toc = parser.getToc()

    const tocMap = new Map<string, string>()
    if (Array.isArray(toc) && toc.length > 0) {
      flattenTocLabels(toc, (href) => parser!.resolveHref(href), tocMap)
    }

    const chapters: Chapter[] = []
    const spineIdToChapterIndex = new Map<string, number>()
    const rawChapterItems: ExtractedParagraph[][] = []
    let totalParagraphs = 0

    for (const item of spine) {
      const processed = parser.loadChapter(item.id)
      if (!processed?.html) continue

      const extracted = htmlToParagraphsWithLinks(processed.html)
      if (extracted.length === 0) continue

      const paragraphs = extracted.map((p) => p.text)
      const chapterIdx = chapters.length
      const tocLabel = tocMap.get(item.id)
      const chapterTitle =
        tocLabel ||
        (paragraphs[0].length <= 80 ? paragraphs[0] : `Chương ${chapterIdx + 1}`)

      spineIdToChapterIndex.set(item.id, chapterIdx)
      rawChapterItems.push(extracted)
      chapters.push({
        id: `ch-${chapterIdx}`,
        index: chapterIdx,
        title: chapterTitle,
        disguisedTitle: disguiseTitleFn(chapterIdx),
        paragraphs,
      })

      totalParagraphs += paragraphs.length
    }

    // Resolve internal links between chapters (e.g., AZW3 in-book TOC pages)
    rawChapterItems.forEach((items, chIdx) => {
      const links: Record<number, number> = {}
      let hasLinks = false

      items.forEach((item, rowIdx) => {
        if (!item.href || item.href.startsWith('#')) return
        try {
          const resolved = parser!.resolveHref(item.href)
          if (resolved?.id) {
            const targetIdx = spineIdToChapterIndex.get(resolved.id)
            if (targetIdx !== undefined && targetIdx !== chIdx) {
              links[rowIdx] = targetIdx
              hasLinks = true
            }
          }
        } catch {
          // Ignore unresolvable hrefs
        }
      })

      if (hasLinks) {
        chapters[chIdx].paragraphLinks = links
      }
    })

    if (chapters.length === 0) {
      throw new Error('Không trích xuất được nội dung văn bản từ file AZW3/MOBI này.')
    }

    const title = meta.title?.trim() || file.name.replace(/\.(azw3|mobi|kf8)$/i, '')
    const author =
      Array.isArray(meta.author) && meta.author.length > 0
        ? meta.author.join(', ')
        : 'Không rõ tác giả'

    return {
      id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      author,
      format: 'azw3',
      fileName: file.name,
      addedAt: Date.now(),
      chapters,
      totalParagraphs,
    }
  } finally {
    try {
      parser?.destroy()
    } catch {
      // Ignore cleanup errors
    }
  }
}
