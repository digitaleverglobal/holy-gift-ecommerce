// ═══════════════════════════════════════════════════════════════
// BANGLA-TOLERANT SEARCH PATTERN
// ═══════════════════════════════════════════════════════════════
// Some Bangla letters have two valid encodings that look identical:
//   য় = U+09DF            or য + ় (U+09AF U+09BC)
//   ড় = U+09DC            or ড + ় (U+09A1 U+09BC)
//   ঢ় = U+09DD            or ঢ + ় (U+09A2 U+09BC)
//   ো = U+09CB            or ে + া (U+09C7 U+09BE)
//   ৌ = U+09CC            or ে + ৗ (U+09C7 U+09D7)
// Product titles in the database mostly use the single code point, while
// keyboards (Avro, phonetic) and Unicode NFC produce the two-part form, so a
// plain regex on the typed text found nothing for words like "আরামদায়ক".
//
// banglaSearchPattern() returns a regex *source* that matches either form,
// with every regex metacharacter escaped ("(" no longer breaks the query).
// Zero-width (non-)joiners from some keyboards are dropped and runs of
// whitespace match any whitespace. Characters are written literally, not as
// \uXXXX escapes: MongoDB's PCRE2 engine rejects \u.

const ch = (...codes: number[]) => String.fromCharCode(...codes);
const NUKTA = ch(0x09bc);

/** Two-part form (after NFC) → both forms. Order matters: longest first. */
const EQUIVALENTS: Array<[string, string]> = [
  [ch(0x09af) + NUKTA, ch(0x09df)], // য়
  [ch(0x09a1) + NUKTA, ch(0x09dc)], // ড়
  [ch(0x09a2) + NUKTA, ch(0x09dd)], // ঢ়
  [ch(0x09cb), ch(0x09c7, 0x09be)], // ো (NFC composes this one)
  [ch(0x09cc), ch(0x09c7, 0x09d7)], // ৌ
];

const ZERO_WIDTH = new RegExp(`[${ch(0x200c)}${ch(0x200d)}]`, "g");

function escapeRegexChar(c: string): string {
  return /[.*+?^${}()|[\]\\/]/.test(c) ? `\\${c}` : c;
}

/** Canonical form for comparing in JavaScript (both encodings → NFC, joiners removed). */
export function normalizeBangla(value: string): string {
  return value.normalize("NFC").replace(ZERO_WIDTH, "");
}

export function banglaSearchPattern(input: string): string {
  const text = normalizeBangla(input).trim();
  let out = "";
  let i = 0;
  while (i < text.length) {
    const match = EQUIVALENTS.find(([canonical]) => text.startsWith(canonical, i));
    if (match) {
      out += `(?:${match[0]}|${match[1]})`;
      i += match[0].length;
      continue;
    }
    const c = text[i];
    if (/\s/.test(c)) {
      while (i < text.length && /\s/.test(text[i])) i++;
      out += "\\s+";
      continue;
    }
    out += escapeRegexChar(c);
    i++;
  }
  return out;
}
