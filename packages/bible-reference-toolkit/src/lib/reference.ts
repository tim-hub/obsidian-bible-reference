import {
  getTranslationBooks,
  BookWithAbbreviations,
} from 'bible-book-names-intl'
import { generateOrdinalNameVariations } from './utils'
import { AllBibleBooksInAllSupportedLanguages as AllBooks } from './books'

// Internally, no strings are stored - only numbers.
//
// "id"s are UIDs, numbers are relative to parent unit; e.g.
// Mark 2 and James 2 have different ids, but the same number.

export interface IReference {
  book: number
  chapter: number
  verse?: number
}

export class Reference implements IReference {
  public book: number
  public chapter: number
  public verse?: number
  private source?: string

  constructor(reference: string | IReference) {
    let book
    let chapter
    let verse

    // If reference is a string
    if (typeof reference === 'string') {
      // Strip out any periods, usually used for abbreviations, i.e. Mk. 2
      reference = reference.replace(/\./g, '')
      this.source = reference

      // Split at the last whitespace run that is preceded by a letter: everything
      // before is the book, everything after is the chapter/verse. The matcher
      // (a letter, then whitespace, then a non-space) has no overlapping
      // quantifiers, so scanning stays linear - no ReDoS. (A single greedy regex
      // like /(.+[A-Za-z])\s+(.+)/ backtracks polynomially on long input.)
      const separator = /[A-Za-z]\s+(?=\S)/g
      let splitIndex = -1
      let match: RegExpExecArray | null
      while ((match = separator.exec(reference)) !== null) {
        splitIndex = match.index + 1
      }

      if (splitIndex === -1) {
        throw new Error(
          'You must supply a Bible reference, either a string (i.e. "Mark 2") or an object (i.e. { book: 1, chapter: 2, verse: 1 })'
        )
      }
      const bookName = reference.slice(0, splitIndex)
      const chapterAndVerse = reference.slice(splitIndex).replace(/^\s+/, '')

      // Lookup the book
      book = Reference.bookIdFromName(bookName)

      // Split on ":" for chapter and verse. If it's a chapter reference
      // (e.g. John 1) then @verse === undefined
      const chapterAndVerseParts = chapterAndVerse.split(':')
      chapter = Number(chapterAndVerseParts[0])
      verse = chapterAndVerseParts[1]
        ? Number(chapterAndVerseParts[1])
        : undefined

      // If it's not a string, try parsing as an object
    } else if (
      reference?.book >= 0 &&
      reference?.chapter >= 0 &&
      (!reference?.verse || reference?.verse >= 0)
    ) {
      book = reference.book
      chapter = reference.chapter
      verse = reference?.verse
    } else {
      throw new Error(
        'You must supply a Bible reference, either a string (i.e. "Mark 2") or an object (i.e. { book: 1, chapter: 2, verse: 1 })'
      )
    }

    this.book = book
    this.chapter = chapter
    this.verse = verse
  }

  /**
   * Get the book id from a book name
   * @param language, en, jp sp, it etc
   * @param nameInTranslation
   */
  public static bookIdFromTranslationAndName(
    language: string,
    nameInTranslation: string
  ): number {
    const booksInTranslation = getTranslationBooks(language.toLowerCase())
    return Reference.getBookIdFromTranslationAndName(
      booksInTranslation,
      nameInTranslation
    )
  }

  // Given a string of a book name (shortened or full length), get the book id
  public static bookIdFromName(nameInAnySupportedTranslation: string): number {
    return Reference.getBookIdFromTranslationAndName(
      AllBooks,
      nameInAnySupportedTranslation
    )
  }

  // Given a book id, get the full length book name
  public static bookEnglishFullNameFromId(id: number): string {
    return Reference.bookNameFromTranslationAndId('en', id)
  }

  public static bookNameFromTranslationAndId(
    language: string,
    id: number
  ): string {
    const book = getTranslationBooks(language.toLowerCase())[id - 1]
    if (!book) {
      throw new Error('Book id out of range (no such book)')
    }
    return book.fullName
  }

  /**
   * Get full book name from Book Id in English
   * @param id
   */
  public static bookNameFromId(id: number): string {
    return Reference.bookEnglishFullNameFromId(id)
  }

  // Like moment.js startOf - ref.startOf('chapter') sets the ref to the first

  // that number chapter
  public static fromChapterId(chapterId: number): Reference {
    let chaptersRemaining = chapterId
    let bookIndex = 0
    while (chaptersRemaining > 0) {
      const chaptersInThisBook = AllBooks[bookIndex].verses.length
      if (chaptersRemaining - chaptersInThisBook <= 0) {
        return new Reference({
          book: bookIndex + 1,
          chapter: chaptersRemaining,
        })
      }
      chaptersRemaining -= chaptersInThisBook
      bookIndex += 1
    }
    throw new Error(
      'There was a problem creating the a reference from chapter id ' +
        chapterId
    )
  }

  // Create a Reference from a verse id
  public static fromVerseId(verseId: number): Reference {
    let versesRemaining = verseId
    let bookIndex = 0
    while (versesRemaining > 0) {
      const versesInThisBook = Reference.versesInBookId(bookIndex + 1)
      if (versesRemaining - versesInThisBook < 0) {
        const book = AllBooks[bookIndex]
        let chapterIndex = 0
        while (versesRemaining > 0) {
          const versesInThisChapter = book.verses[chapterIndex]
          if (versesRemaining - versesInThisChapter < 0) {
            return new Reference({
              book: bookIndex + 1,
              chapter: chapterIndex + 1,
              verse: versesRemaining,
            })
          }
          versesRemaining -= versesInThisChapter
          chapterIndex += 1
        }
      }
      versesRemaining -= versesInThisBook
      bookIndex += 1
    }
    throw new Error(
      'There was a problem creating the a reference from verse id ' + verseId
    )
  }

  // Get the number of verses in the given book id
  public static versesInBookId(bookId: number): number {
    return AllBooks[bookId - 1].verses.reduce(function sum(
      a: number,
      b: number
    ) {
      return a + b
    })
  }

  // Get the number of verses in the given chapter id
  public static versesInChapterId(chapterId: number): number {
    const reference = Reference.fromChapterId(chapterId)
    return AllBooks[reference.book - 1].verses[reference.chapter - 1]
  }

  // Get the number of chapters in the given book id
  public static chaptersInBookId(bookId: number): number {
    return AllBooks[bookId - 1].verses.length
  }

  // Get the number of verses up to the start of the given book id
  public static versesUpToBookId(bookId: number): number {
    let count = 0
    let booksLeft = bookId - 1
    while (booksLeft > 0) {
      count += Reference.versesInBookId(booksLeft)
      booksLeft -= 1
    }
    return count
  }

  // Get the number of verses up to the start of the given chapter id
  public static versesUpToChapterId(chapterId: number): number {
    let count = 0
    let chaptersLeft = chapterId - 1
    while (chaptersLeft > 0) {
      count += Reference.versesInChapterId(chaptersLeft)
      chaptersLeft -= 1
    }
    return count
  }

  // Get the number of chapters up to the start of the given book id
  public static chaptersUpToBookId(bookId: number): number {
    let count = 0
    let booksLeft = bookId - 1
    while (booksLeft > 0) {
      count += Reference.chaptersInBookId(booksLeft)
      booksLeft -= 1
    }
    return count
  }

  /**
   * Fold a book name to the form both sides of a lookup are compared in: drop
   * the periods abbreviations are written with ("Eph." -> "Eph"), collapse
   * whitespace runs, lowercase. The string constructor already strips periods
   * (see above); this is the same rule, applied to the catalog entries too so
   * a dotted query and a dotted catalog entry still meet.
   */
  private static normalizeBookName(value: string): string {
    return value
      .normalize('NFC')
      .replace(/\./g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
  }

  /**
   * normalizeBookName without Latin accents ("Génesis" -> "genesis"). Marks of
   * other scripts stay: a Japanese dakuten makes a different letter.
   */
  private static normalizeBookNameWithoutAccents(value: string): string {
    if (/^[ -~]*$/.test(value)) {
      return Reference.normalizeBookName(value) // plain ASCII, nothing to strip
    }
    return Reference.normalizeBookName(
      value.normalize('NFD').replace(/(\p{Script=Latin})\p{Mn}+/gu, '$1')
    )
  }

  private static getBookIdFromTranslationAndName(
    books: BookWithAbbreviations[],
    name: string
  ): number {
    // The name as typed goes first: French "És" is Isaiah and "Es" is Ezra.
    // After that a name typed without accents may match an accented one. A name
    // typed with accents never matches a different one ("Jó" is not "Jo").
    const bookId =
      Reference.findBookId(books, name, Reference.normalizeBookName) ??
      Reference.findBookId(
        books,
        name,
        Reference.normalizeBookNameWithoutAccents
      )
    if (bookId === undefined) {
      throw new Error(`No book matched "${name}"`)
    }
    return bookId
  }

  private static findBookId(
    books: BookWithAbbreviations[],
    name: string,
    normalizeEntry: (value: string) => string
  ): number | undefined {
    // Both sides are normalized, never just the query: several
    // catalog entries carry periods of their own (German "1. Mose", Romanian
    // "F. Ap."), and those books have startNumber 0, so the exact pass is their
    // only chance to match.
    const lowerName = Reference.normalizeBookName(name)

    // Exact pass first: a real name/abbreviation must win over a generated
    // ordinal variant. Otherwise e.g. "Isa" (Isaiah) loses to the "I"+"Sa"
    // variant of 1 Samuel, which sorts earlier.
    const exactMatch = books.find((book) => {
      const exactNames =
        book?.startNumber && book.startNumber > 0
          ? [book.fullName] // numbered books resolve their bare names via the ordinal pass
          : [book.fullName, book.name, ...book.abbreviations]
      return exactNames.map(normalizeEntry).indexOf(lowerName) > -1
    })
    if (exactMatch) {
      return books.indexOf(exactMatch) + 1
    }

    // Fall back to ordinal variations for numbered books ("1 John", "I John"…).
    const ordinalMatch = books.find((book) => {
      if (!book?.startNumber || book.startNumber <= 0) {
        return false
      }
      return (
        generateOrdinalNameVariations(book.startNumber, [
          book.name,
          ...book.abbreviations,
        ])
          .map(normalizeEntry)
          .indexOf(lowerName) > -1
      )
    })
    if (ordinalMatch) {
      return books.indexOf(ordinalMatch) + 1
    }
    return undefined
  }

  // Is a Chapter level reference (no verse)
  public isChapter(): boolean {
    return !this.verse
  }

  // go to start of given unit, will make change to this reference
  public startOf(unit: 'chapter' | 'book', clone: Reference = this): Reference {
    if (unit === 'chapter') {
      clone.verse = 1
    } else if (unit === 'book') {
      clone.verse = 1
      clone.chapter = 1
    } else {
      throw new Error(
        'Unknown unit ' +
          unit +
          ' supplied to startOf() - supported units are: "book", "chapter"'
      )
    }
    return clone
  }

  // Create a clone of this reference, and set it to the start of the given unit
  public cloneToStartOf(unit: 'chapter' | 'book'): Reference {
    const clone = this.clone()
    return this.startOf(unit, clone)
  }

  public clone(): Reference {
    return new Reference(this.toString())
  }

  public toString(): string {
    const bookName = AllBooks[this.book - 1].fullName
    let tmpString = bookName + ' ' + this.chapter
    if (this.verse) {
      tmpString += ':' + this.verse
    }
    return tmpString
  }

  // Get the verse id for this reference
  public toVerseId(): number {
    let verseCount = 0
    let bookIndex = this.book - 1
    while (bookIndex >= 1) {
      verseCount += Reference.versesInBookId(bookIndex)
      bookIndex -= 1
    }
    const chapterIndex = this.chapter - 1
    while (chapterIndex >= 1) {
      verseCount += Reference.versesInBookId(bookIndex)
      verseCount += AllBooks[this.book - 1].verses[chapterIndex]
    }
    if (this.verse != null) {
      verseCount += this.verse
    }
    return verseCount
  }

  // Get the chapter id for this reference
  public toChapterId(): number {
    const previousBookChapters = Reference.chaptersUpToBookId(this.book)
    return previousBookChapters + this.chapter
  }

  // Get the book id for this reference
  public toBookId(): number {
    return this.book
  }

  // When doing math, use verse id as the value
  public valueOf(): number {
    return this.toVerseId()
  }
}

export default Reference
