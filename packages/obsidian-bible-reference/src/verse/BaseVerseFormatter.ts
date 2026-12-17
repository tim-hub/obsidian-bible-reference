import { BibleReferencePluginSettings } from '../data/constants'
import { BibleVerseReferenceLinkPosition } from '../data/BibleVerseReferenceLinkPosition'
import { BibleVerseNumberFormat } from '../data/BibleVerseNumberFormat'
import { VerseReference } from '../utils/splitBibleReference'
import { BibleVerseFormat } from '../data/BibleVerseFormat'
import { BibleMultiChapterSeparatorFormat } from '../data/BibleMultiChapterSeparatorFormat'
import { BibleVerseSegmentSeparatorFormat } from '../data/BibleVerseSegmentSeparatorFormat'
import { IVerse } from '../interfaces/IVerse'
import { getBookTag, getChapterTag } from '../utils/getTags'

export abstract class BaseVerseFormatter {
  protected settings: BibleReferencePluginSettings
  protected verseReference: VerseReference

  protected verses?: IVerse[] = []

  protected constructor(
    settings: BibleReferencePluginSettings,
    verseReference: VerseReference,
    verseTexts?: string[]
  ) {
    this.settings = settings
    this.verseReference = verseReference
    const { bookName } = this.verseReference
    this.verses = []
    if (verseTexts && verseTexts.length > 0) {
      this.verses = verseTexts.map((verse, index) => {
        return {
          book_name: bookName,
          chapter: this.verseReference.chapterNumber,
          verse: this.verseReference.verseNumber + index,
          text: verse,
        }
      })
    }
  }

  /**
   * To get the content of the bible verses
   */
  public get allFormattedContent(): string {
    if (!this.verses?.length) {
      console.error('No verses found')
    }
    const parts = [this.head, this.bodyContent, this.bottom].filter(
      (p) => p !== ''
    )
    const content = parts.join('\n')
    const shouldAddNewLine =
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.Bottom ||
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.AllAbove

    return shouldAddNewLine ? content + '\n' : content
  }

  public get bodyContent(): string {
    if (!this.verses?.length) {
      return ''
    }
    let text = ''
    let previousChapter: number | undefined = undefined
    let previousVerse: number | undefined = undefined

    if (this.settings?.verseFormatting === BibleVerseFormat.Paragraph) {
      text = '>'
    } else {
      text = ''
    }
    this.verses.forEach((verse, index) => {
      // Detect chapter transition
      const needsSeparator =
        this.settings?.multiChapterSeparatorFormat ===
          BibleMultiChapterSeparatorFormat.ChapterSeparator &&
        previousChapter !== undefined &&
        verse.chapter !== previousChapter

      if (needsSeparator) {
        if (this.settings?.showChapterNumberInSeparator) {
          if (this.settings?.verseFormatting === BibleVerseFormat.Paragraph) {
            text = text.trim() + `\n>\n> ---\n> ${verse.chapter}\n> ---\n>`
          } else {
            text += `>\n> ---\n> ${verse.chapter}\n> ---\n`
          }
        } else {
          const separator = `---`
          if (this.settings?.verseFormatting === BibleVerseFormat.Paragraph) {
            text = text.trim() + `\n>\n> ${separator}\n>`
          } else {
            text += `>\n> ${separator}\n`
          }
        }
      } else if (
        this.settings?.verseSegmentSeparatorFormat ===
          BibleVerseSegmentSeparatorFormat.VerseSeparator &&
        previousChapter !== undefined &&
        verse.chapter === previousChapter &&
        previousVerse !== undefined &&
        verse.verse !== previousVerse + 1
      ) {
        // Detect verse gap in same chapter
        const separator = `---`
        if (this.settings?.verseFormatting === BibleVerseFormat.Paragraph) {
          text = text.trim() + `\n>\n> ${separator}\n>`
        } else {
          text += `>\n> ${separator}\n`
        }
      }

      let singleVerseText = verse.text.trim()
      if (
        index === this.verses!.length - 1 &&
        singleVerseText.endsWith('<br/>')
      ) {
        // Remove the last <br/> tag that appears in LSB verses.
        singleVerseText = singleVerseText.slice(0, -5)
      }
      // A verse number at the start of a line ("> 9. ") is Markdown list
      // syntax, and Obsidian renumbers lists consecutively ("4. 5. 9."
      // becomes "4. 5. 6."), so those numbers get their period escaped.
      const startsLine =
        this.settings?.verseFormatting !== BibleVerseFormat.Paragraph ||
        text.endsWith('>')
      const verseNumberFormatted = this.formatVerseNumber(
        verse.verse,
        verse.chapter,
        startsLine
      )
      if (this.settings?.verseFormatting === BibleVerseFormat.Paragraph) {
        text +=
          ' ' + verseNumberFormatted + singleVerseText.replaceAll('\n', ' ')
      } else {
        text +=
          '> ' +
          verseNumberFormatted +
          singleVerseText.replace(/\r\n|\n|\r/g, ' ') +
          '\n'
      }

      // Update previous trackers
      previousChapter = verse.chapter
      previousVerse = verse.verse
    })
    console.debug('text', text)
    return text.trim()
  }

  protected get head(): string {
    let head = `> `

    if (this.settings.displayBibleIconPrefixAtHeader) {
      head += '[!bible]'

      if (this.settings?.collapsibleVerses) {
        if (this.settings.collapsedByDefault) {
          head += '-'
        } else {
          head += '+'
        }
      }
    }

    if (
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.Header ||
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.AllAbove
    ) {
      head += this.getVerseReferenceLink()
    }
    return head
  }

  protected get bottom(): string {
    let bottom = ''
    if (
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.Bottom ||
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.AllAbove
    ) {
      bottom += `> \n`
      bottom += this.getVerseReferenceLink()
    }
    if (this.settings?.bookTagging || this.settings?.chapterTagging) {
      bottom += ' %%'
      bottom += this.settings?.bookTagging
        ? ' ' +
          getBookTag(
            this.verseReference.bookName,
            this.settings.bookTaggingFormat
          )
        : ''
      if (this.settings?.chapterTagging) {
        const startChapter = this.verseReference.chapterNumber
        const endChapter = this.verseReference.chapterNumberEnd ?? startChapter
        for (let ch = startChapter; ch <= endChapter; ch++) {
          bottom +=
            ' ' +
            getChapterTag(
              this.verseReference.bookName,
              ch,
              this.settings.chapterTaggingFormat
            )
        }
      }
      bottom += ' %%'
    }
    return bottom
  }

  protected abstract getVerseReferenceLink(): string

  protected getVerseLink(verseNumber: number, chapterNumber: number): string {
    const { bookName } = this.verseReference
    const verseNumberLinkFormat = this.settings.internalLinkingFormat || 'None'
    if (verseNumberLinkFormat === 'None') return ''
    const verseNumStr = verseNumber.toString()
    switch (verseNumberLinkFormat) {
      case '[[Book Chapter#^Verse|Verse]]':
        return `[[${bookName} ${chapterNumber}#^${verseNumStr}|${verseNumStr}]]`
      case '[[Book Chapter#Verse|Verse]]':
        return `[[${bookName} ${chapterNumber}#${verseNumStr}|${verseNumStr}]]`
      case '[[Book Chapter.Verse|Verse]]':
        return `[[${bookName} ${chapterNumber}.${verseNumStr}|${verseNumStr}]]`
      default:
        return ''
    }
  }

  /**
   * @param startsLine the number opens a line, where "9. " and "9) " would
   * start a Markdown ordered list; their punctuation is escaped there.
   */
  protected formatVerseNumber(
    verseNumber: number | string,
    chapterNumber: number,
    startsLine: boolean
  ): string {
    const verseNumStr2 = verseNumber.toString()
    const verseNumLink = this.getVerseLink(Number(verseNumber), chapterNumber)
    const verseNumberFormatted = verseNumLink || verseNumStr2
    // Only a bare number forms a list marker; a link ("[[...|9]]. ") does not.
    const escape = startsLine && !verseNumLink ? '\\' : ''

    switch (this.settings.verseNumberFormatting) {
      case BibleVerseNumberFormat.Period:
        return verseNumberFormatted + escape + '. '
      case BibleVerseNumberFormat.PeriodParenthesis:
        return verseNumberFormatted + '.) '
      case BibleVerseNumberFormat.Parenthesis:
        return verseNumberFormatted + escape + ') '
      case BibleVerseNumberFormat.Dash:
        return verseNumberFormatted + ' - '
      case BibleVerseNumberFormat.NumberOnly:
        return verseNumberFormatted + ' '
      case BibleVerseNumberFormat.SuperScript:
        return `<sup>${verseNumberFormatted}</sup> `
      case BibleVerseNumberFormat.SuperScriptBold:
        return `<sup>**${verseNumberFormatted}**</sup> `
      case BibleVerseNumberFormat.SuperScriptItalic:
        return `<sup>*${verseNumberFormatted}*</sup> `
      case BibleVerseNumberFormat.Bold:
        return `**${verseNumberFormatted}** `
      case BibleVerseNumberFormat.Italic:
        return `*${verseNumberFormatted}* `
      case BibleVerseNumberFormat.None:
        return ' '
      default:
        return verseNumberFormatted + escape + '. '
    }
  }
}
