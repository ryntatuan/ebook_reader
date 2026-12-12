import type { Book } from '../types/book'

function normalizeHeading(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractChapterNumKey(normalized: string): string | null {
  const m = normalized.match(/^(chương|chuong|hồi|hoi|chapter|quyển|quyen|tiết|tiet)\s+(\d+)\b/)
  if (!m) return null
  return `${m[1]} ${m[2]}`
}

/**
 * Resolves a row (e.g., an in-book Table of Contents entry like "Chương 621: Kẻ Cầu Đạo (1)")
 * to its target chapter index using explicit parsed links or smart title matching.
 */
export function resolveRowTargetChapter(
  book: Book | null,
  currentChapterIndex: number,
  rowIndex: number,
): number | null {
  if (!book || book.chapters.length === 0) return null
  const chapter = book.chapters[currentChapterIndex]
  if (!chapter) return null

  // 1. Explicit parsed hyperlink from EPUB/AZW3
  const linked = chapter.paragraphLinks?.[rowIndex]
  if (
    linked !== undefined &&
    linked >= 0 &&
    linked < book.chapters.length &&
    linked !== currentChapterIndex
  ) {
    return linked
  }

  // 2. Smart fallback matcher for books already in IndexedDB or TOCs without <a> links
  const rawText = chapter.paragraphs[rowIndex]
  if (!rawText) return null
  const normalized = normalizeHeading(rawText)
  if (normalized.length < 3 || normalized.length > 140) return null

  // Pass A: Exact normalized match with chapter title or chapter's first line
  for (let i = 0; i < book.chapters.length; i++) {
    if (i === currentChapterIndex) continue
    const ch = book.chapters[i]
    const chTitle = normalizeHeading(ch.title)
    const firstLine = normalizeHeading(ch.paragraphs[0] || '')
    if (chTitle === normalized || (firstLine && firstLine === normalized)) {
      return i
    }
  }

  // Pass B: Prefix/containment match (e.g., "Chương 621: Kẻ Cầu Đạo (1)" vs "Chương 621: Kẻ Cầu Đạo")
  for (let i = 0; i < book.chapters.length; i++) {
    if (i === currentChapterIndex) continue
    const ch = book.chapters[i]
    const chTitle = normalizeHeading(ch.title)
    const firstLine = normalizeHeading(ch.paragraphs[0] || '')

    if (
      chTitle.length >= 4 &&
      (chTitle.startsWith(normalized) || normalized.startsWith(chTitle))
    ) {
      return i
    }
    if (
      firstLine.length >= 4 &&
      (firstLine.startsWith(normalized) || normalized.startsWith(firstLine))
    ) {
      return i
    }
  }

  // Pass C: Chapter number prefix match (e.g., "chương 621 ...")
  const numKey = extractChapterNumKey(normalized)
  if (numKey) {
    const candidates: number[] = []
    for (let i = 0; i < book.chapters.length; i++) {
      if (i === currentChapterIndex) continue
      const ch = book.chapters[i]
      const chTitle = normalizeHeading(ch.title)
      const firstLine = normalizeHeading(ch.paragraphs[0] || '')
      if (chTitle.startsWith(numKey) || firstLine.startsWith(numKey)) {
        candidates.push(i)
      }
    }

    if (candidates.length === 1) {
      return candidates[0]
    }
    if (candidates.length > 1) {
      // Pick candidate whose title shares words after the chapter number
      const rest = normalized.slice(numKey.length).replace(/^[:.\-\s]+/, '')
      if (rest) {
        const best = candidates.find((idx) => {
          const ch = book.chapters[idx]
          const chTitle = normalizeHeading(ch.title)
          const firstLine = normalizeHeading(ch.paragraphs[0] || '')
          return chTitle.includes(rest) || firstLine.includes(rest)
        })
        if (best !== undefined) return best
      }
      return candidates[0]
    }
  }

  return null
}
