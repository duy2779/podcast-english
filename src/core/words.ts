/** Turns a displayed word ("Habit's,") into a dictionary lookup key ("habit"). */
export function normalizeWord(raw: string): string {
  let w = raw
    .normalize('NFC')
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, (m, offset: number) =>
      // keep a trailing apostrophe so "parents'" can be recognised below
      offset > 0 && m.startsWith("'") ? "'" : '',
    );
  w = w.replace(/'s$/, '').replace(/s'$/, 's').replace(/'$/, '');
  return /\p{L}/u.test(w) ? w : '';
}
