import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import {
  DEFAULT_READER_SETTINGS,
  type Book,
  type BookMeta,
  type ReaderSettings,
  type ReadingProgress,
} from '../types/book'

interface EbookReaderDB extends DBSchema {
  books: {
    key: string
    value: Book
  }
  bookMeta: {
    key: string
    value: BookMeta
  }
  progress: {
    key: string
    value: ReadingProgress
  }
}

const DB_NAME = 'excel-ebook-reader-db'
const DB_VERSION = 2
const SETTINGS_KEY = 'excel-ebook-reader-settings-v1'
const ACTIVE_BOOK_KEY = 'excel-ebook-active-book-v1'

let dbPromise: Promise<IDBPDatabase<EbookReaderDB>> | null = null

export function toBookMeta(book: Book): BookMeta {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    format: book.format,
    fileName: book.fileName,
    addedAt: book.addedAt,
    chapterCount: book.chapters.length,
    totalParagraphs: book.totalParagraphs,
  }
}

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<EbookReaderDB>(DB_NAME, DB_VERSION, {
      async upgrade(db, oldVersion, _newVersion, transaction) {
        if (!db.objectStoreNames.contains('books')) {
          db.createObjectStore('books', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('bookMeta')) {
          db.createObjectStore('bookMeta', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('progress')) {
          db.createObjectStore('progress', { keyPath: 'bookId' })
        }

        if (oldVersion > 0 && oldVersion < 2) {
          const bookStore = transaction.objectStore('books')
          const metaStore = transaction.objectStore('bookMeta')
          const existingBooks = await bookStore.getAll()
          for (const b of existingBooks) {
            await metaStore.put(toBookMeta(b))
          }
        }
      },
    })
  }
  return dbPromise
}

export async function saveBook(book: Book): Promise<void> {
  const db = await getDb()
  const tx = db.transaction(['books', 'bookMeta'], 'readwrite')
  await Promise.all([
    tx.objectStore('books').put(book),
    tx.objectStore('bookMeta').put(toBookMeta(book)),
    tx.done,
  ])
}

export async function getAllBookMetas(): Promise<BookMeta[]> {
  const db = await getDb()
  const metas = await db.getAll('bookMeta')
  return metas.sort((a, b) => b.addedAt - a.addedAt)
}

export async function getAllBooks(): Promise<Book[]> {
  const db = await getDb()
  const books = await db.getAll('books')
  return books.sort((a, b) => b.addedAt - a.addedAt)
}

export async function getBookById(id: string): Promise<Book | undefined> {
  const db = await getDb()
  return db.get('books', id)
}

export async function deleteBook(id: string): Promise<void> {
  const db = await getDb()
  const tx = db.transaction(['books', 'bookMeta', 'progress'], 'readwrite')
  await Promise.all([
    tx.objectStore('books').delete(id),
    tx.objectStore('bookMeta').delete(id),
    tx.objectStore('progress').delete(id),
    tx.done,
  ])
}

export async function saveReadingProgress(progress: ReadingProgress): Promise<void> {
  const db = await getDb()
  await db.put('progress', progress)
}

export async function getReadingProgress(bookId: string): Promise<ReadingProgress | undefined> {
  const db = await getDb()
  return db.get('progress', bookId)
}

export async function getAllProgress(): Promise<Record<string, ReadingProgress>> {
  const db = await getDb()
  const all = await db.getAll('progress')
  const record: Record<string, ReadingProgress> = {}
  for (const p of all) {
    record[p.bookId] = p
  }
  return record
}

export function loadSettings(): ReaderSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_READER_SETTINGS
    const parsed = JSON.parse(raw) as Partial<ReaderSettings>
    return { ...DEFAULT_READER_SETTINGS, ...parsed }
  } catch {
    return DEFAULT_READER_SETTINGS
  }
}

export function saveSettings(settings: ReaderSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage quota errors
  }
}

export function getLastActiveBookId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_BOOK_KEY)
  } catch {
    return null
  }
}

export function setLastActiveBookId(bookId: string): void {
  try {
    localStorage.setItem(ACTIVE_BOOK_KEY, bookId)
  } catch {
    // Ignore
  }
}
