const MAX_PARAGRAPH_LENGTH = 650

export interface ExtractedParagraph {
  text: string
  href?: string
}

/**
 * Splits overly long paragraphs at sentence boundaries so Excel cells remain readable.
 */
function splitLongParagraph(text: string, maxLen = MAX_PARAGRAPH_LENGTH): string[] {
  if (text.length <= maxLen) return [text]

  const result: string[] = []
  let remaining = text

  while (remaining.length > maxLen) {
    // Look for a sentence boundary (. ! ? …) near maxLen
    let splitIdx = -1
    const searchSlice = remaining.slice(Math.floor(maxLen * 0.45), maxLen)
    const sentenceMatches = [...searchSlice.matchAll(/[.!?…]["”’)]?\s+/g)]
    if (sentenceMatches.length > 0) {
      const lastMatch = sentenceMatches[sentenceMatches.length - 1]
      if (lastMatch.index !== undefined) {
        splitIdx = Math.floor(maxLen * 0.45) + lastMatch.index + lastMatch[0].length
      }
    }

    // Fallback to comma or whitespace boundary
    if (splitIdx <= 0) {
      const spaceIdx = remaining.lastIndexOf(' ', maxLen)
      splitIdx = spaceIdx > maxLen * 0.35 ? spaceIdx + 1 : maxLen
    }

    const chunk = remaining.slice(0, splitIdx).trim()
    if (chunk) result.push(chunk)
    remaining = remaining.slice(splitIdx).trim()
  }

  if (remaining) {
    result.push(remaining)
  }

  return result
}

function cleanText(raw: string): string {
  return raw
    .replace(/\u00A0/g, ' ')
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'SVG',
  'NOSCRIPT',
  'TITLE',
  'META',
  'LINK',
  'HEAD',
])

const BLOCK_BOUNDARY_TAGS = new Set([
  'P',
  'DIV',
  'SECTION',
  'ARTICLE',
  'MAIN',
  'HEADER',
  'FOOTER',
  'ASIDE',
  'NAV',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'BLOCKQUOTE',
  'LI',
  'UL',
  'OL',
  'DL',
  'DT',
  'DD',
  'PRE',
  'FIGCAPTION',
  'FIGURE',
  'TABLE',
  'TR',
  'TD',
  'TH',
  'ADDRESS',
])

function extractValidHref(anchor: Element): string | undefined {
  const href = anchor.getAttribute('href')?.trim()
  if (!href || href === '#' || /^(https?:|mailto:|javascript:)/i.test(href)) {
    return undefined
  }
  return href
}

function parseChapterDocument(html: string): Document {
  const parser = new DOMParser()
  const trimmed = html.trimStart()
  const looksLikeXhtml =
    trimmed.startsWith('<?xml') || html.includes('http://www.w3.org/1999/xhtml')

  if (looksLikeXhtml) {
    const xhtmlDoc = parser.parseFromString(html, 'application/xhtml+xml')
    const hasParserError = Boolean(xhtmlDoc.querySelector('parsererror'))
    if (!hasParserError && xhtmlDoc.documentElement) {
      return xhtmlDoc
    }
  }

  let htmlDoc = parser.parseFromString(html, 'text/html')
  if (!htmlDoc.body || (!htmlDoc.body.textContent?.trim() && html.includes('<'))) {
    const fallbackDoc = parser.parseFromString(html, 'application/xhtml+xml')
    if (fallbackDoc.documentElement && !fallbackDoc.querySelector('parsererror')) {
      htmlDoc = fallbackDoc
    }
  }
  return htmlDoc
}

/**
 * Extracts clean, readable paragraphs along with internal TOC/chapter hrefs when present.
 * Walks all DOM nodes (both Text and Element) losslessly so bare text inside <body> or <div>
 * mixed with block tags or <br/> is never dropped.
 */
export function htmlToParagraphsWithLinks(html: string): ExtractedParagraph[] {
  if (!html || !html.trim()) return []

  const doc = parseChapterDocument(html)
  const root = doc.body || doc.getElementsByTagName('body')[0] || doc.documentElement
  if (!root) return []

  const rawItems: ExtractedParagraph[] = []

  let textParts: string[] = []
  let linkedChars = 0
  let totalChars = 0
  let bufferHref: string | undefined

  function flushBuffer() {
    if (textParts.length === 0) return
    const text = cleanText(textParts.join(''))
    const href =
      bufferHref && totalChars > 0 && linkedChars >= totalChars * 0.5 ? bufferHref : undefined

    textParts = []
    linkedChars = 0
    totalChars = 0
    bufferHref = undefined

    if (text) {
      rawItems.push({ text, href })
    }
  }

  function walkNode(node: Node, activeHref?: string) {
    if (node.nodeType === 3 /* Node.TEXT_NODE */) {
      const value = node.nodeValue || ''
      if (!value) return
      textParts.push(value)
      const nonWsCount = value.replace(/\s+/g, '').length
      if (nonWsCount > 0) {
        totalChars += nonWsCount
        if (activeHref) {
          linkedChars += nonWsCount
          if (!bufferHref) bufferHref = activeHref
        }
      }
      return
    }

    if (node.nodeType !== 1 /* Node.ELEMENT_NODE */) {
      return
    }

    const el = node as Element
    const tag = (el.localName || el.tagName).toUpperCase()

    if (SKIP_TAGS.has(tag)) {
      return
    }

    if (tag === 'BR' || tag === 'HR') {
      flushBuffer()
      return
    }

    if (tag === 'PRE') {
      flushBuffer()
      const lines = (el.textContent || '').split(/\r?\n+/)
      for (const line of lines) {
        const cleaned = cleanText(line)
        if (cleaned) {
          rawItems.push({ text: cleaned })
        }
      }
      return
    }

    if (tag === 'A') {
      const nextHref = extractValidHref(el) || activeHref
      for (const child of Array.from(el.childNodes)) {
        walkNode(child, nextHref)
      }
      return
    }

    if (BLOCK_BOUNDARY_TAGS.has(tag)) {
      flushBuffer()
      for (const child of Array.from(el.childNodes)) {
        walkNode(child, activeHref)
      }
      flushBuffer()
      return
    }

    // Inline element (SPAN, B, I, EM, STRONG, FONT, etc.)
    for (const child of Array.from(el.childNodes)) {
      walkNode(child, activeHref)
    }
  }

  walkNode(root)
  flushBuffer()

  const finalItems: ExtractedParagraph[] = []
  for (const item of rawItems) {
    if (!item.text) continue
    const chunks = splitLongParagraph(item.text)
    chunks.forEach((chunk, idx) => {
      finalItems.push({
        text: chunk,
        href: idx === 0 ? item.href : undefined,
      })
    })
  }

  return finalItems
}

/**
 * Extracts clean, readable paragraphs from chapter HTML/XHTML.
 */
export function htmlToParagraphs(html: string): string[] {
  return htmlToParagraphsWithLinks(html).map((item) => item.text)
}
