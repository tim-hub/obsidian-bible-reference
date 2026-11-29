import {
  splitBibleReference,
  isCrossChapterReference,
  splitIntoChapterSegments,
} from './splitBibleReference'
import { DASH_CHARS } from './regs'

test('splitBibleReference - single verse', () => {
  expect(splitBibleReference('1 Corinthians 1:27')).toMatchObject({
    bookName: '1 Corinthians',
    chapterNumber: 1,
    verseNumber: 27,
    verseNumberEnd: undefined,
    ranges: [{ chapterNumber: 1, verseNumber: 27, verseNumberEnd: undefined }],
  })
})

test('splitBibleReference - same chapter range', () => {
  expect(splitBibleReference('1 Corinthians 1:27-28')).toMatchObject({
    bookName: '1 Corinthians',
    chapterNumber: 1,
    verseNumber: 27,
    verseNumberEnd: 28,
    ranges: [{ chapterNumber: 1, verseNumber: 27, verseNumberEnd: 28 }],
  })
})

test('splitBibleReference - cross-chapter reference', () => {
  expect(splitBibleReference('Hebrews 9:1-10:14')).toMatchObject({
    bookName: 'Hebrews',
    chapterNumber: 9,
    verseNumber: 1,
    chapterNumberEnd: 10,
    verseNumberEndChapter: 14,
    ranges: [
      {
        chapterNumber: 9,
        verseNumber: 1,
        chapterNumberEnd: 10,
        verseNumberEndChapter: 14,
      },
    ],
  })
})

test('splitBibleReference - cross-chapter with numbered book', () => {
  expect(splitBibleReference('1 Corinthians 15:50-16:4')).toMatchObject({
    bookName: '1 Corinthians',
    chapterNumber: 15,
    verseNumber: 50,
    chapterNumberEnd: 16,
    verseNumberEndChapter: 4,
    ranges: [
      {
        chapterNumber: 15,
        verseNumber: 50,
        chapterNumberEnd: 16,
        verseNumberEndChapter: 4,
      },
    ],
  })
})

test('isCrossChapterReference - returns true for cross-chapter', () => {
  const ref = {
    bookName: 'Hebrews',
    chapterNumber: 9,
    verseNumber: 1,
    chapterNumberEnd: 10,
    verseNumberEndChapter: 14,
    ranges: [],
  }
  expect(isCrossChapterReference(ref)).toBe(true)
})

test('isCrossChapterReference - returns false for same-chapter', () => {
  const ref = {
    bookName: 'John',
    chapterNumber: 3,
    verseNumber: 16,
    verseNumberEnd: 17,
    ranges: [],
  }
  expect(isCrossChapterReference(ref)).toBe(false)
})

test('splitIntoChapterSegments - same chapter returns single segment', () => {
  const ref = {
    bookName: 'John',
    chapterNumber: 3,
    verseNumber: 16,
    verseNumberEnd: 21,
    ranges: [],
  }
  expect(splitIntoChapterSegments(ref)).toEqual([
    {
      bookName: 'John',
      chapterNumber: 3,
      verseStart: 16,
      verseEnd: 21,
    },
  ])
})

test('splitIntoChapterSegments - two consecutive chapters', () => {
  const ref = {
    bookName: 'Hebrews',
    chapterNumber: 9,
    verseNumber: 1,
    chapterNumberEnd: 10,
    verseNumberEndChapter: 14,
    ranges: [],
  }
  expect(splitIntoChapterSegments(ref)).toEqual([
    {
      bookName: 'Hebrews',
      chapterNumber: 9,
      verseStart: 1,
      verseEnd: undefined, // to end of chapter
    },
    {
      bookName: 'Hebrews',
      chapterNumber: 10,
      verseStart: 1,
      verseEnd: 14,
    },
  ])
})

test('splitIntoChapterSegments - multiple chapters', () => {
  const ref = {
    bookName: 'Hebrews',
    chapterNumber: 9,
    verseNumber: 1,
    chapterNumberEnd: 12,
    verseNumberEndChapter: 14,
    ranges: [],
  }
  expect(splitIntoChapterSegments(ref)).toEqual([
    {
      bookName: 'Hebrews',
      chapterNumber: 9,
      verseStart: 1,
      verseEnd: undefined, // to end of chapter
    },
    {
      bookName: 'Hebrews',
      chapterNumber: 10,
      verseStart: 1,
      verseEnd: undefined, // full chapter
    },
    {
      bookName: 'Hebrews',
      chapterNumber: 11,
      verseStart: 1,
      verseEnd: undefined, // full chapter
    },
    {
      bookName: 'Hebrews',
      chapterNumber: 12,
      verseStart: 1,
      verseEnd: 14,
    },
  ])
})

test('splitBibleReference - validates backward chapter reference throws error', () => {
  // We need to implement the validation in the new loop
  expect(() => {
    splitBibleReference('Hebrews 10:1-9:14')
  }).toThrow()
})

test('splitBibleReference - same chapter in cross-chapter format converts to single chapter', () => {
  // John 3:1-3:16 should be treated as single chapter range
  expect(splitBibleReference('John 3:1-3:16')).toMatchObject({
    bookName: 'John',
    chapterNumber: 3,
    verseNumber: 1,
    verseNumberEnd: 16,
  })
})

test('splitBibleReference - no space single word book', () => {
  expect(splitBibleReference('john1:1')).toMatchObject({
    bookName: 'john',
    chapterNumber: 1,
    verseNumber: 1,
    verseNumberEnd: undefined,
  })
})

test('splitBibleReference - no space numbered book', () => {
  expect(splitBibleReference('1John1:1')).toMatchObject({
    bookName: '1John',
    chapterNumber: 1,
    verseNumber: 1,
    verseNumberEnd: undefined,
  })
})

test('splitBibleReference - no space verse range', () => {
  expect(splitBibleReference('john1:1-5')).toMatchObject({
    bookName: 'john',
    chapterNumber: 1,
    verseNumber: 1,
    verseNumberEnd: 5,
  })
})

test('splitBibleReference - hybrid space pattern (space after number, no space before chapter)', () => {
  expect(splitBibleReference('1 John1:1')).toMatchObject({
    bookName: '1 John',
    chapterNumber: 1,
    verseNumber: 1,
    verseNumberEnd: undefined,
  })
})

test('splitBibleReference - throws error for invalid chapter number', () => {
  expect(() => splitBibleReference('John abc:16')).toThrow(
    'Invalid chapter number'
  )
})

test('splitBibleReference - throws error for invalid verse number', () => {
  expect(() => splitBibleReference('John 3:abc')).toThrow(
    'Invalid verse number'
  )
})

test('splitBibleReference - throws error for invalid start verse in range', () => {
  expect(() => splitBibleReference('John 3:abc-17')).toThrow(
    'Invalid start verse'
  )
})

test('splitBibleReference - throws error for invalid end verse in range', () => {
  expect(() => splitBibleReference('John 3:16-abc')).toThrow(
    'Invalid end verse'
  )
})

test('splitBibleReference - throws error for invalid end chapter in cross-chapter range', () => {
  expect(() => splitBibleReference('John 3:16-abc:2')).toThrow(
    'Invalid end chapter number'
  )
})

test('splitBibleReference - throws error for start verse > end verse', () => {
  expect(() => splitBibleReference('John 3:19-16')).toThrow('Invalid range')
})

test('splitBibleReference - throws error for "a" at start of range', () => {
  expect(() => splitBibleReference('John 3:a-16')).toThrow('Invalid range')
})

test('splitBibleReference - throws error for start verse > end verse in cross-chapter format', () => {
  expect(() => splitBibleReference('John 3:16-3:5')).toThrow('Invalid range')
})

test('splitBibleReference - throws error for non-existent chapter', () => {
  expect(() => splitBibleReference('John 99:1')).toThrow(
    'Invalid chapter number'
  )
})

test('splitBibleReference - throws error for non-existent end chapter', () => {
  expect(() => splitBibleReference('John 3:16-99:1')).toThrow(
    'Invalid end chapter number'
  )
})

test('splitBibleReference - throws error for non-existent start verse', () => {
  expect(() => splitBibleReference('John 3:500')).toThrow(
    'Invalid verse number'
  )
})

test('splitBibleReference - throws error for non-existent start verse in range', () => {
  expect(() => splitBibleReference('John 3:500-501')).toThrow(
    'Invalid start verse'
  )
})

test('splitBibleReference - throws error for non-existent end verse in same chapter', () => {
  expect(() => splitBibleReference('John 3:16-500')).toThrow(
    'Invalid end verse'
  )
})

test('splitBibleReference - throws error when "a" indicator cannot be resolved due to missing metadata', () => {
  expect(() => splitBibleReference('NonExistentBook 1:a')).toThrow(
    'Could not resolve "a" indicator'
  )
})

test('splitBibleReference - throws error for malformed range with multiple dashes', () => {
  expect(() => splitBibleReference('John 3:1-2-3')).toThrow(
    'Invalid verse range'
  )
})

test('splitBibleReference - throws error for empty range start', () => {
  expect(() => splitBibleReference('John 3:-4')).toThrow('Invalid verse range')
})

test('splitBibleReference - empty range end runs to the end of the chapter', () => {
  expect(splitBibleReference('John 3:1-').ranges).toEqual([
    { chapterNumber: 3, verseNumber: 1, verseNumberEnd: 36 },
  ])
})

test('splitBibleReference - throws error for malformed cross-chapter end with multiple colons', () => {
  expect(() => splitBibleReference('John 3:16-4:2:8')).toThrow(
    'Invalid cross-chapter verse range'
  )
})

test('splitBibleReference - throws error for empty cross-chapter chapter', () => {
  expect(() => splitBibleReference('John 3:16-:2')).toThrow(
    'Invalid cross-chapter verse range'
  )
})

test('splitBibleReference - throws error for empty cross-chapter verse', () => {
  expect(() => splitBibleReference('John 3:16-4:')).toThrow(
    'Invalid cross-chapter verse range'
  )
})

describe('splitBibleReference - multi-word book abbreviations', () => {
  // The book name is normalized for metadata lookups, so abbreviations are
  // validated like full names. Over-range references are blocked everywhere.
  // (1 Corinthians 2 = 16 verses, Romans 9 = 33 verses, 16 chapters,
  // 2 Timothy 1 = 18 verses, 4 chapters)

  test('blocks over-range end verse for an abbreviation', () => {
    expect(() => splitBibleReference('1 cor 2:1-18')).toThrow(
      'Invalid end verse'
    )
  })

  test('blocks over-range end verse for an abbreviation', () => {
    expect(() => splitBibleReference('rom 9:30-40')).toThrow(
      'Invalid end verse'
    )
  })

  test('blocks over-range end verse for an abbreviation (2 Timothy)', () => {
    expect(() => splitBibleReference('2 tim 1:1-50')).toThrow(
      'Invalid end verse'
    )
  })

  test('blocks over-range single verse for an abbreviation', () => {
    expect(() => splitBibleReference('2 tim 1:50')).toThrow(
      'Invalid verse number'
    )
  })

  test('blocks over-range chapter for an abbreviation', () => {
    expect(() => splitBibleReference('1 cor 99:1')).toThrow(
      'Invalid chapter number'
    )
  })

  test('parses a valid in-range abbreviation and keeps the raw book name', () => {
    expect(splitBibleReference('1 cor 2:1-16')).toMatchObject({
      bookName: '1 cor',
      chapterNumber: 2,
      verseNumber: 1,
      verseNumberEnd: 16,
    })
  })

  // Regression guards: full names and one-word books already blocked over-range.
  test('still blocks over-range for the full multi-word name', () => {
    expect(() => splitBibleReference('1 corinthians 2:1-18')).toThrow(
      'Invalid end verse'
    )
  })

  test('still blocks over-range for a one-word book', () => {
    expect(() => splitBibleReference('John 3:16-99')).toThrow(
      'Invalid end verse'
    )
  })
})

describe('splitBibleReference - abbreviations written with a period', () => {
  // Citations copied out of books and articles carry the abbreviating period.
  // The period is dropped from the returned book name; nothing else changes.
  test.each([
    ['Eph. 2:8', 'Eph', 2, 8],
    ['Matt. 5:3', 'Matt', 5, 3],
    ['Gen. 1:1', 'Gen', 1, 1],
    ['Mk. 2:1', 'Mk', 2, 1],
  ])('parses %s', (ref, bookName, chapterNumber, verseNumber) => {
    expect(splitBibleReference(ref)).toMatchObject({
      bookName,
      chapterNumber,
      verseNumber,
    })
  })

  test('parses a numbered book abbreviation with a period', () => {
    expect(splitBibleReference('1 Cor. 13:4-7')).toMatchObject({
      bookName: '1 Cor',
      chapterNumber: 13,
      verseNumber: 4,
      verseNumberEnd: 7,
    })
  })

  test('validates a dotted abbreviation like a full name', () => {
    expect(() => splitBibleReference('1 Cor. 99:1')).toThrow(
      'Invalid chapter number'
    )
  })
})

describe('splitBibleReference - multi-word book names', () => {
  test.each(['Song of Solomon 1:1', 'Song of Songs 1:1'])(
    'parses %s without losing the trailing words',
    (ref) => {
      expect(splitBibleReference(ref)).toMatchObject({
        chapterNumber: 1,
        verseNumber: 1,
      })
    }
  )

  test('keeps the whole multi-word name', () => {
    expect(splitBibleReference('Song of Solomon 2:1').bookName).toBe(
      'Song of Solomon'
    )
  })

  test('validates a multi-word name like any other', () => {
    // Song of Solomon has 8 chapters
    expect(() => splitBibleReference('Song of Solomon 99:1')).toThrow(
      'Invalid chapter number'
    )
  })
})

describe('splitBibleReference - unicode dashes in verse ranges', () => {
  // The regression these guard: only the ASCII hyphen entered the range branch,
  // so "John 3:16-18" written with an en dash fell through to the single-verse
  // path and parseInt quietly returned verse 16 with no error at all.
  test.each([...DASH_CHARS])('parses a verse range across %s', (dash) => {
    expect(splitBibleReference(`John 3:16${dash}18`)).toMatchObject({
      bookName: 'John',
      chapterNumber: 3,
      verseNumber: 16,
      verseNumberEnd: 18,
    })
  })

  test.each([...DASH_CHARS])(
    'parses a cross-chapter range across %s',
    (dash) => {
      expect(splitBibleReference(`Hebrews 9:1${dash}10:14`)).toMatchObject({
        chapterNumber: 9,
        verseNumber: 1,
        chapterNumberEnd: 10,
        verseNumberEndChapter: 14,
      })
    }
  )

  test('every dash parses identically to the ASCII hyphen', () => {
    const ascii = splitBibleReference('John 3:16-18')
    for (const dash of DASH_CHARS) {
      expect(splitBibleReference(`John 3:16${dash}18`)).toEqual(ascii)
    }
  })

  test('a malformed range throws rather than half-parsing', () => {
    expect(() => splitBibleReference('John 3:1–2–3')).toThrow(
      'Invalid verse range'
    )
  })

  test('validation applies across a unicode dash too', () => {
    expect(() => splitBibleReference('John 3:16–500')).toThrow(
      'Invalid end verse'
    )
  })
})

describe('splitBibleReference - chapter only and open-ended ranges', () => {
  // Psalm 2 has 12 verses, Psalm 3 has 8.
  test('a bare chapter is the whole chapter', () => {
    expect(splitBibleReference('Ps 2').ranges).toEqual([
      { chapterNumber: 2, verseNumber: 1, verseNumberEnd: 12 },
    ])
  })

  test.each(['Ps 2:4-', 'Ps 2,4-', 'Ps 2, 4 -'])(
    '%s runs from verse 4 to the end of the chapter',
    (reference) => {
      expect(splitBibleReference(reference).ranges).toEqual([
        { chapterNumber: 2, verseNumber: 4, verseNumberEnd: 12 },
      ])
    }
  )

  test('comma notation reads chapter,verse', () => {
    expect(splitBibleReference('Ps 2,4').ranges).toEqual([
      { chapterNumber: 2, verseNumber: 4, verseNumberEnd: undefined },
    ])
    expect(splitBibleReference('Ps 2,4-6').ranges).toEqual([
      { chapterNumber: 2, verseNumber: 4, verseNumberEnd: 6 },
    ])
  })

  test('comma notation: periods list verses, semicolons chapters', () => {
    expect(splitBibleReference('Ps 2,4-6.8; 3,1').ranges).toEqual([
      { chapterNumber: 2, verseNumber: 4, verseNumberEnd: 6 },
      { chapterNumber: 2, verseNumber: 8, verseNumberEnd: undefined },
      { chapterNumber: 3, verseNumber: 1, verseNumberEnd: undefined },
    ])
  })

  test('comma notation across chapters', () => {
    expect(splitBibleReference('Ps 2,4-3,5').ranges).toEqual([
      {
        chapterNumber: 2,
        verseNumber: 4,
        chapterNumberEnd: 3,
        verseNumberEndChapter: 5,
      },
    ])
  })

  test('a colon keeps the comma as segment separator', () => {
    expect(splitBibleReference('John 3:16,19').ranges).toHaveLength(2)
  })

  // John 3 has 36 verses. "3.16" is not the whole chapter.
  test.each([
    [
      'John 3.16',
      [{ chapterNumber: 3, verseNumber: 16, verseNumberEnd: undefined }],
    ],
    [
      'John 3.16-18',
      [{ chapterNumber: 3, verseNumber: 16, verseNumberEnd: 18 }],
    ],
    [
      'John 3.16-4.2',
      [
        {
          chapterNumber: 3,
          verseNumber: 16,
          chapterNumberEnd: 4,
          verseNumberEndChapter: 2,
        },
      ],
    ],
    [
      'John 3.16,19',
      [
        { chapterNumber: 3, verseNumber: 16, verseNumberEnd: undefined },
        { chapterNumber: 3, verseNumber: 19, verseNumberEnd: undefined },
      ],
    ],
  ])('period notation %s reads chapter.verse', (reference, ranges) => {
    expect(splitBibleReference(reference).ranges).toEqual(ranges)
  })

  // Psalm 5 has 12 verses, Psalm 7 has 17.
  test('comma notation: a bare number after a semicolon is a chapter', () => {
    expect(splitBibleReference('Ps 2,4; 5').ranges).toEqual([
      { chapterNumber: 2, verseNumber: 4, verseNumberEnd: undefined },
      { chapterNumber: 5, verseNumber: 1, verseNumberEnd: 12 },
    ])
  })

  test('comma notation: a bare range after a semicolon is a chapter range', () => {
    expect(splitBibleReference('Ps 2,4; 5-7').ranges).toEqual([
      { chapterNumber: 2, verseNumber: 4, verseNumberEnd: undefined },
      {
        chapterNumber: 5,
        verseNumber: 1,
        chapterNumberEnd: 7,
        verseNumberEndChapter: 17,
      },
    ])
  })

  test('colon notation keeps a number after a semicolon as a verse', () => {
    expect(splitBibleReference('John 3:16; 18').ranges).toEqual([
      { chapterNumber: 3, verseNumber: 16, verseNumberEnd: undefined },
      { chapterNumber: 3, verseNumber: 18, verseNumberEnd: undefined },
    ])
  })
})

describe('splitBibleReference - 3 John 1:15', () => {
  // The regression these guard: the verse-count table carried the KJV count of
  // 14 for 3 John 1, where verses 14 and 15 are merged. ESV, NIV and AMP all
  // number 15 verses, so verse 15 was rejected and "a" stopped at verse 14.
  test('accepts verse 15', () => {
    expect(splitBibleReference('3 John 1:15')).toMatchObject({
      bookName: '3 John',
      chapterNumber: 1,
      verseNumber: 15,
    })
  })

  test('the "a" indicator reaches verse 15', () => {
    expect(splitBibleReference('3 John 1:a')).toMatchObject({
      bookName: '3 John',
      chapterNumber: 1,
      verseNumber: 1,
      verseNumberEnd: 15,
    })
  })
})
