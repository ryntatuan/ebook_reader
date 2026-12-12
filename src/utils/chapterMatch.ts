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

export interface ChapterLookupEntry {
  index: number
  normTitle: string
  normFirst: string
}

export interface ChapterLookup {
  entries: ChapterLookupEntry[]
  exactMap: Map<string, number[]>
  numKeyMap: Map<string, number[]>
}

function pushToMap(map: Map<string, number[]>, key: string, idx: number) {
  if (!key) return
  const list = map.get(key)
  if (list) {
    if (!list.includes(idx)) list.push(idx)
  } else {
    map.set(key, [idx])
  }
}

/**
 * Builds an indexed lookup structure for fast TOC/chapter matching across large books.
 */
export function createChapterLookup(book: Book): ChapterLookup {
  const entries: ChapterLookupEntry[] = []
  const exactMap = new Map<string, number[]>()
  const numKeyMap = new Map<string, number[]>()

  for (let i = 0; i < book.chapters.length; i++) {
    const ch = book.chapters[i]
    const normTitle = normalizeHeading(ch.title)
    const normFirst = normalizeHeading(ch.paragraphs[0] || '')

    entries.push({ index: i, normTitle, normFirst })
    pushToMap(exactMap, normTitle, i)
    pushToMap(exactMap, normFirst, i)

    const keyFromTitle = extractChapterNumKey(normTitle)
    if (keyFromTitle) pushToMap(numKeyMap, keyFromTitle, i)
    const keyFromFirst = extractChapterNumKey(normFirst)
    if (keyFromFirst) pushToMap(numKeyMap, keyFromFirst, i)
  }

  return { entries, exactMap, numKeyMap }
}

/**
 * Resolves a row to its target chapter index using a prebuilt ChapterLookup.
 */
export function resolveRowTargetChapterFast(
  book: Book,
  lookup: ChapterLookup,
  currentChapterIndex: number,
  rowIndex: number,
): number | null {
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

  // 2. Smart fallback matcher
  const rawText = chapter.paragraphs[rowIndex]
  if (!rawText) return null
  const normalized = normalizeHeading(rawText)
  if (normalized.length < 3 || normalized.length > 140) return null

  // Pass A: Exact normalized match
  const exactCandidates = lookup.exactMap.get(normalized)
  if (exactCandidates) {
    const hit = exactCandidates.find((idx) => idx !== currentChapterIndex)
    if (hit !== undefined) return hit
  }

  // Pass B (O(1) fast path): Chapter number prefix match before linear scan
  const numKey = extractChapterNumKey(normalized)
  if (numKey) {
    const rawCandidates = lookup.numKeyMap.get(numKey) || []
    const candidates = rawCandidates.filter((idx) => idx !== currentChapterIndex)
    if (candidates.length === 1) {
      return candidates[0]
    }
    if (candidates.length > 1) {
      const rest = normalized.slice(numKey.length).replace(/^[:.\-\s]+/, '')
      if (rest) {
        const best = candidates.find((idx) => {
          const entry = lookup.entries[idx]
          return entry && (entry.normTitle.includes(rest) || entry.normFirst.includes(rest))
        })
        if (best !== undefined) return best
      }
      return candidates[0]
    }
  }

  // Pass C: Prefix/containment match fallback
  for (const entry of lookup.entries) {
    if (entry.index === currentChapterIndex) continue
    if (
      entry.normTitle.length >= 4 &&
      (entry.normTitle.startsWith(normalized) || normalized.startsWith(entry.normTitle))
    ) {
      return entry.index
    }
    if (
      entry.normFirst.length >= 4 &&
      (entry.normFirst.startsWith(normalized) || normalized.startsWith(entry.normFirst))
    ) {
      return entry.index
    }
  }

  return null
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
  const lookup = createChapterLookup(book)
  return resolveRowTargetChapterFast(book, lookup, currentChapterIndex, rowIndex)
}

const TOC_TITLE_REGEX = /^(mục lục|muc luc|table of contents|contents|toc)\b/i

/**
 * Detects which chapter in the book serves as the in-book Table of Contents / Index sheet.
 */
export function findTocChapterIndex(book: Book | null): number | null {
  if (!book || book.chapters.length < 2) return null

  // 1. Chapter with the most explicit paragraphLinks (>= 3)
  let bestLinkedIdx: number | null = null
  let bestLinkCount = 2
  for (let i = 0; i < book.chapters.length; i++) {
    const links = book.chapters[i].paragraphLinks
    if (!links) continue
    const count = Object.keys(links).length
    if (count > bestLinkCount) {
      bestLinkCount = count
      bestLinkedIdx = i
    }
  }
  if (bestLinkedIdx !== null) return bestLinkedIdx

  // 2. Chapter title explicitly named Mục lục / Table of Contents
  for (let i = 0; i < Math.min(10, book.chapters.length); i++) {
    const ch = book.chapters[i]
    if (TOC_TITLE_REGEX.test(ch.title.trim()) || TOC_TITLE_REGEX.test((ch.paragraphs[0] || '').trim())) {
      return i
    }
  }

  // 3. Heuristic: inspect first 3 chapters to see if >= 3 of first 15 rows resolve to other chapters
  const lookup = createChapterLookup(book)
  for (let i = 0; i < Math.min(3, book.chapters.length); i++) {
    const ch = book.chapters[i]
    let matchedRows = 0
    const limit = Math.min(15, ch.paragraphs.length)
    for (let r = 0; r < limit; r++) {
      if (resolveRowTargetChapterFast(book, lookup, i, r) !== null) {
        matchedRows++
        if (matchedRows >= 3) return i
      }
    }
  }

  return null
}
