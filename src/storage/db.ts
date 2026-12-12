import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import {
  DEFAULT_READER_SETTINGS,
  type Book,
  type ReaderSettings,
  type ReadingProgress,
} from '../types/book'

interface EbookReaderDB extends DBSchema {
  books: {
    key: string
    value: Book
  }
  progress: {
    key: string
    value: ReadingProgress
  }
}

const DB_NAME = 'excel-ebook-reader-db'
const DB_VERSION = 1
const SETTINGS_KEY = 'excel-ebook-reader-settings-v1'
const ACTIVE_BOOK_KEY = 'excel-ebook-active-book-v1'

let dbPromise: Promise<IDBPDatabase<EbookReaderDB>> | null = null

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<EbookReaderDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('books')) {
          db.createObjectStore('books', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('progress')) {
          db.createObjectStore('progress', { keyPath: 'bookId' })
        }
      },
    })
  }
  return dbPromise
}

export async function saveBook(book: Book): Promise<void> {
  const db = await getDb()
  await db.put('books', book)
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
  await db.delete('books', id)
  await db.delete('progress', id)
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
