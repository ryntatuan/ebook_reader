import JSZip from 'jszip'
import type { Book, Chapter } from '../types/book'
import { htmlToParagraphsWithLinks, type ExtractedParagraph } from './htmlToParagraphs'

function dirnamePosix(filePath: string): string {
  const idx = filePath.lastIndexOf('/')
  return idx === -1 ? '' : filePath.slice(0, idx)
}

function resolvePath(baseDir: string, relativeHref: string): string {
  const cleanHref = relativeHref.split('#')[0].split('?')[0]
  if (!baseDir) return normalizePosix(cleanHref)
  if (cleanHref.startsWith('/')) return normalizePosix(cleanHref.slice(1))
  return normalizePosix(`${baseDir}/${cleanHref}`)
}

function normalizePosix(path: string): string {
  const parts = path.split('/')
  const stack: string[] = []
  for (const part of parts) {
    if (!part || part === '.') continue
    if (part === '..') {
      stack.pop()
    } else {
      stack.push(part)
    }
  }
  return stack.join('/')
}

function stripHash(href: string): string {
  return href.split('#')[0].split('?')[0]
}

function findZipFile(zip: JSZip, targetPath: string): JSZip.JSZipObject | null {
  const exact = zip.file(targetPath)
  if (exact) return exact
  try {
    const decoded = decodeURIComponent(targetPath)
    const byDecoded = zip.file(decoded)
    if (byDecoded) return byDecoded
  } catch {
    // Ignore malformed URI components
  }
  const lower = targetPath.toLowerCase()
  const matchedKey = Object.keys(zip.files).find((k) => k.toLowerCase() === lower)
  return matchedKey ? zip.files[matchedKey] : null
}

function getTextByLocalName(doc: Document, localName: string): string {
  const all = doc.getElementsByTagName('*')
  for (const el of Array.from(all)) {
    if (el.localName === localName || el.tagName.endsWith(`:${localName}`)) {
      const text = el.textContent?.trim()
      if (text) return text
    }
  }
  return ''
}

function getElementsByLocalName(root: Document | Element, localName: string): Element[] {
  const results: Element[] = []
  const all = root.getElementsByTagName('*')
  for (const el of Array.from(all)) {
    if (el.localName === localName || el.tagName.endsWith(`:${localName}`)) {
      results.push(el)
    }
  }
  return results
}

export async function parseEpubFile(
  file: File,
  disguiseTitleFn: (index: number) => string,
): Promise<Book> {
  const buffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(buffer)

  // Check encryption/DRM
  const encryptionFile = findZipFile(zip, 'META-INF/encryption.xml')
  if (encryptionFile) {
    const encXml = await encryptionFile.async('string')
    if (encXml.includes('EncryptedData') && !encXml.includes('http://www.idpf.org/2008/embedding')) {
      throw new Error('File EPUB này có khóa DRM (mã hóa bản quyền) nên không thể đọc trực tiếp.')
    }
  }

  // 1. Locate OPF via META-INF/container.xml
  const containerFile = findZipFile(zip, 'META-INF/container.xml')
  if (!containerFile) {
    throw new Error('File EPUB không hợp lệ: thiếu META-INF/container.xml.')
  }

  const xmlParser = new DOMParser()
  const containerXml = await containerFile.async('string')
  const containerDoc = xmlParser.parseFromString(containerXml, 'application/xml')
  const rootfiles = getElementsByLocalName(containerDoc, 'rootfile')
  const opfPath = rootfiles[0]?.getAttribute('full-path')

  if (!opfPath) {
    throw new Error('File EPUB không hợp lệ: không tìm thấy đường dẫn OPF.')
  }

  const opfFile = findZipFile(zip, opfPath)
  if (!opfFile) {
    throw new Error(`Không tìm thấy file OPF tại ${opfPath}.`)
  }

  const opfXml = await opfFile.async('string')
  const opfDoc = xmlParser.parseFromString(opfXml, 'application/xml')
  const opfDir = dirnamePosix(opfPath)

  // 2. Metadata
  const rawTitle = getTextByLocalName(opfDoc, 'title')
  const rawAuthor = getTextByLocalName(opfDoc, 'creator')
  const title = rawTitle || file.name.replace(/\.epub$/i, '')
  const author = rawAuthor || 'Không rõ tác giả'

  // 3. Manifest
  interface ManifestEntry {
    id: string
    href: string
    resolvedPath: string
    mediaType: string
    properties: string
  }

  const manifestById = new Map<string, ManifestEntry>()
  for (const item of getElementsByLocalName(opfDoc, 'item')) {
    const id = item.getAttribute('id') || ''
    const href = item.getAttribute('href') || ''
    const mediaType = item.getAttribute('media-type') || ''
    const properties = item.getAttribute('properties') || ''
    if (id && href) {
      manifestById.set(id, {
        id,
        href,
        resolvedPath: resolvePath(opfDir, href),
        mediaType,
        properties,
      })
    }
  }

  // 4. TOC mapping (resolved path -> label)
  const tocTitleMap = new Map<string, string>()

  // Try EPUB 3 nav first
  const navEntry = Array.from(manifestById.values()).find((m) =>
    m.properties.split(/\s+/).includes('nav'),
  )
  if (navEntry) {
    const navFile = findZipFile(zip, navEntry.resolvedPath)
    if (navFile) {
      const navHtml = await navFile.async('string')
      const navDoc = xmlParser.parseFromString(navHtml, 'text/html')
      const navDir = dirnamePosix(navEntry.resolvedPath)
      const links = navDoc.querySelectorAll('nav a[href]')
      for (const link of Array.from(links)) {
        const href = link.getAttribute('href')
        const label = link.textContent?.replace(/\s+/g, ' ').trim()
        if (href && label) {
          const target = resolvePath(navDir, stripHash(href))
          if (!tocTitleMap.has(target)) {
            tocTitleMap.set(target, label)
          }
        }
      }
    }
  }

  // Try NCX (EPUB 2 or fallback)
  const spineEl = getElementsByLocalName(opfDoc, 'spine')[0]
  const ncxId = spineEl?.getAttribute('toc') || ''
  const ncxEntry =
    (ncxId ? manifestById.get(ncxId) : undefined) ||
    Array.from(manifestById.values()).find(
      (m) => m.mediaType === 'application/x-dtbncx+xml' || m.href.toLowerCase().endsWith('.ncx'),
    )

  if (ncxEntry) {
    const ncxFile = findZipFile(zip, ncxEntry.resolvedPath)
    if (ncxFile) {
      const ncxXml = await ncxFile.async('string')
      const ncxDoc = xmlParser.parseFromString(ncxXml, 'application/xml')
      const ncxDir = dirnamePosix(ncxEntry.resolvedPath)
      const navPoints = getElementsByLocalName(ncxDoc, 'navPoint')
      for (const np of navPoints) {
        const labelEl = getElementsByLocalName(np, 'text')[0]
        const contentEl = getElementsByLocalName(np, 'content')[0]
        const label = labelEl?.textContent?.replace(/\s+/g, ' ').trim()
        const src = contentEl?.getAttribute('src')
        if (label && src) {
          const target = resolvePath(ncxDir, stripHash(src))
          if (!tocTitleMap.has(target)) {
            tocTitleMap.set(target, label)
          }
        }
      }
    }
  }

  // 5. Spine chapters
  const itemRefs = getElementsByLocalName(opfDoc, 'itemref')
  const chapters: Chapter[] = []
  const pathToChapterIndex = new Map<string, number>()
  const rawChapterItems: { resolvedPath: string; items: ExtractedParagraph[] }[] = []
  let totalParagraphs = 0

  for (const ref of itemRefs) {
    const idref = ref.getAttribute('idref')
    if (!idref) continue
    const entry = manifestById.get(idref)
    if (!entry) continue

    // Skip non-HTML spine items
    const isHtml =
      entry.mediaType.includes('html') ||
      /\.(xhtml|html|htm)$/i.test(entry.resolvedPath)
    if (!isHtml) continue

    const chapterFile = findZipFile(zip, entry.resolvedPath)
    if (!chapterFile) continue

    const html = await chapterFile.async('string')
    const extracted = htmlToParagraphsWithLinks(html)
    if (extracted.length === 0) continue

    const paragraphs = extracted.map((p) => p.text)
    const chapterIdx = chapters.length
    const tocLabel = tocTitleMap.get(entry.resolvedPath)
    const chapterTitle =
      tocLabel ||
      (paragraphs[0].length <= 80 ? paragraphs[0] : `Chương ${chapterIdx + 1}`)

    pathToChapterIndex.set(entry.resolvedPath.toLowerCase(), chapterIdx)
    try {
      pathToChapterIndex.set(decodeURIComponent(entry.resolvedPath).toLowerCase(), chapterIdx)
    } catch {
      // Ignore malformed URI
    }

    rawChapterItems.push({ resolvedPath: entry.resolvedPath, items: extracted })
    chapters.push({
      id: `ch-${chapterIdx}`,
      index: chapterIdx,
      title: chapterTitle,
      disguisedTitle: disguiseTitleFn(chapterIdx),
      paragraphs,
    })

    totalParagraphs += paragraphs.length
  }

  // Resolve internal links between chapters (e.g., TOC pages)
  rawChapterItems.forEach((rawCh, chIdx) => {
    const baseDir = dirnamePosix(rawCh.resolvedPath)
    const links: Record<number, number> = {}
    let hasLinks = false

    rawCh.items.forEach((item, rowIdx) => {
      if (!item.href || item.href.startsWith('#')) return
      const targetPath = resolvePath(baseDir, item.href).toLowerCase()
      let targetIdx = pathToChapterIndex.get(targetPath)
      if (targetIdx === undefined) {
        try {
          targetIdx = pathToChapterIndex.get(decodeURIComponent(targetPath))
        } catch {
          // Ignore
        }
      }
      if (targetIdx !== undefined && targetIdx !== chIdx) {
        links[rowIdx] = targetIdx
        hasLinks = true
      }
    })

    if (hasLinks) {
      chapters[chIdx].paragraphLinks = links
    }
  })

  if (chapters.length === 0) {
    throw new Error('Không trích xuất được nội dung văn bản nào từ file EPUB này.')
  }

  return {
    id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    author,
    format: 'epub',
    fileName: file.name,
    addedAt: Date.now(),
    chapters,
    totalParagraphs,
  }
}
