/**
 * التسميع بالصوت: compares what the speech recognizer heard with the words of an ayah.
 *
 * The recognizer (Apple on iPhone Safari, Google on Chrome) writes ordinary
 * Arabic, while the mushaf text is Uthmani with marks, so both sides are
 * normalized and compared loosely. Mistakes are recorded, not announced: the
 * screen shows them when the ayah ends. There is no tajweed checking.
 */

const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** Letters only: no harakat or Quran marks, one form of alef/ya/ta marbuta. */
export function norm(s: string): string {
  return String(s || '')
    .replace(MARKS, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '')
    .replace(/[^\u0621-\u064A]/g, '');
}

/** Without long vowels: "الكتب" (mushaf) = "الكتاب" (spoken). */
const skel = (s: string) => s.replace(/[اوي]/g, '');

function lev(a: string, b: string): number {
  let cur = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const prev = cur;
    cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return cur[b.length];
}

/** Did she say this word? Loose enough for the recognizer's spelling, strict for short words. */
export function sameWord(said: string, expected: string): boolean {
  const a = norm(said), b = norm(expected);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length <= 2 || b.length <= 2) return false;
  if (skel(a).length >= 2 && skel(a) === skel(b)) return true;
  return 1 - lev(a, b) / Math.max(a.length, b.length) >= 0.75;
}

// الحروف المقطّعة (الٓمٓ، طسٓمٓ ...) are recited as letter names.
const LETTER: Record<string, string> = { ا: 'الف', ل: 'لام', م: 'ميم', ص: 'صاد', ر: 'را', ك: 'كاف', ه: 'ها', ي: 'يا', ع: 'عين', ط: 'طا', س: 'سين', ح: 'حا', ق: 'قاف', ن: 'نون' };
const MUQ = ['الم', 'المص', 'الر', 'المر', 'كهيعص', 'طه', 'طسم', 'طس', 'يس', 'ص', 'حم', 'عسق', 'ق', 'ن'];

export function letterNames(word: string): string[] | null {
  if (!word.includes('\u0653')) return null; // in the mushaf these carry the maddah sign
  const n = norm(word);
  return MUQ.includes(n) ? n.split('').map(c => LETTER[c]) : null;
}

export type MistakeKind = 'bad' | 'miss' | 'help';
export interface Mistake { idx: number; kind: MistakeKind; said?: string }

/**
 * Follows one ayah word by word.
 * `w` = words she has said so far (revealed), `mistakes` = what went wrong.
 */
export class AyahMatcher {
  w: number;
  mistakes: Mistake[] = [];
  private pend: string[] = [];
  private muq = 0;

  constructor(readonly words: string[], readonly nextFirst = '', start = 0) {
    this.w = start;
    while (this.w < words.length && !norm(words[this.w]) && !letterNames(words[this.w])) this.w++;
  }

  get done() { return this.w >= this.words.length; }
  get left() { return this.words.length - this.w; }

  private accept() {
    this.w++;
    // a lone pause mark is not a word: skip it
    while (this.w < this.words.length && !norm(this.words[this.w]) && !letterNames(this.words[this.w])) this.w++;
  }
  private wrong(kind: MistakeKind, said?: string) {
    this.mistakes.push({ idx: this.w, kind, said });
    this.accept();
  }
  /** Close the rest of the ayah as mistakes (she stopped or moved on). */
  private closeRest() {
    const p = this.pend; this.pend = [];
    let first = true;
    while (!this.done) {
      if (first && p.length) this.wrong('bad', p.join(' '));
      else this.wrong('miss');
      first = false;
    }
  }

  /**
   * One recognized word. `interim` words (not final yet) only move forward on a
   * sure match. Returns false when an interim word did not match.
   */
  feed(tok: string, interim = false): boolean {
    if (this.done || !norm(tok)) return true;
    const exp = this.words[this.w];

    const names = letterNames(exp);
    if (names) {
      if (sameWord(tok, exp) || names.some(x => sameWord(tok, x) || norm(tok) === norm(x))) {
        this.muq++;
        if (sameWord(tok, exp) || this.muq >= Math.max(1, names.length - 1)) { this.muq = 0; this.accept(); }
        return true;
      }
      if (interim) return false;
    }

    if (sameWord(tok, exp)) { this.pend = []; this.accept(); return true; }
    if (interim) return false;

    // she moved on to the next ayah with only the end of this one left
    if (this.left <= 3 && this.nextFirst && norm(this.nextFirst).length >= 3 && !letterNames(this.nextFirst) && sameWord(tok, this.nextFirst)) {
      this.closeRest();
      return true;
    }
    // two words heard as one, or one word heard as two
    if (this.w + 1 < this.words.length && sameWord(tok, exp + this.words[this.w + 1])) { this.pend = []; this.accept(); this.accept(); return true; }
    if (this.pend.length && sameWord(this.pend[this.pend.length - 1] + tok, exp)) { this.pend = []; this.accept(); return true; }
    // she skipped (or replaced) one or two words
    for (let k = 1; k <= 2; k++) {
      if (this.w + k < this.words.length && sameWord(tok, this.words[this.w + k])) {
        const p = this.pend; this.pend = [];
        for (let j = 0; j < k; j++) {
          if (j === 0 && p.length) this.wrong('bad', p.join(' '));
          else this.wrong('miss');
        }
        this.accept();
        return true;
      }
    }
    this.pend.push(tok);
    if (this.pend.length >= 2) { const said = this.pend.join(' '); this.pend = []; this.wrong('bad', said); }
    return true;
  }

  /** She went quiet. If only the last word or two are left, they were missed. */
  silence(): boolean {
    if (this.done || this.left > 2) return false;
    this.closeRest();
    return true;
  }

  /** "مش فاكرة": show the next word. */
  help() {
    if (this.done) return;
    this.pend = [];
    this.wrong('help');
  }
}
