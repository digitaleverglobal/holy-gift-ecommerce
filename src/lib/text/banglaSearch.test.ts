import { test } from "node:test";
import assert from "node:assert/strict";
import { banglaSearchPattern, normalizeBangla } from "./banglaSearch";

const ch = (...codes: number[]) => String.fromCharCode(...codes);
// "আরামদায়ক" with য় as the single code point (how product titles are stored)
const storedYa = `আরামদা${ch(0x09df)}ক নামাজের পোশাক`;
// The same word typed with য + ় (Avro / NFC)
const typedYa = `আরামদা${ch(0x09af, 0x09bc)}ক`;

const matches = (input: string, title: string) => new RegExp(banglaSearchPattern(input), "i").test(title);

test("য় typed as two code points finds a title stored with U+09DF, and the reverse", () => {
  assert.ok(matches(typedYa, storedYa));
  assert.ok(matches(`আরামদা${ch(0x09df)}ক`, `আরামদা${ch(0x09af, 0x09bc)}ক`));
});

test("ড় / ঢ় / ো / ৌ match both encodings", () => {
  assert.ok(matches(`প${ch(0x09a1, 0x09bc)}া`, `প${ch(0x09dc)}া`)); // পড়া
  assert.ok(matches(`আষা${ch(0x09dd)}`, `আষা${ch(0x09a2, 0x09bc)}`)); // আষাঢ়
  assert.ok(matches(`প${ch(0x09c7, 0x09be)}শাক`, `প${ch(0x09cb)}শাক`)); // পোশাক
  assert.ok(matches(`প${ch(0x09cb)}শাক`, `প${ch(0x09c7, 0x09be)}শাক`));
  assert.ok(matches(`${ch(0x09a6, 0x09cc)}ড়`, `${ch(0x09a6, 0x09c7, 0x09d7)}ড়`)); // দৌড়
});

test("plain Bangla, English and mixed text still match; non-matches don't", () => {
  assert.ok(matches("খেজুর", "সৌদির প্রিমিয়াম সুক্কারি খেজুর"));
  assert.ok(matches("bmw", "১৬ শিকের প্রিমিয়াম BMW ছাতা"));
  assert.ok(!matches("খিমার", "আরামদায়ক নামাজের পোশাক"));
});

test("regex metacharacters are literal (no crash on '(')", () => {
  const pattern = banglaSearchPattern("(সাথে");
  assert.doesNotThrow(() => new RegExp(pattern));
  assert.ok(matches("(সাথে", "৪০০ মিলি কাবা ঘরের সুগন্ধী (সাথে তুর্কি জায়নামাজ ফ্রি)"));
  assert.ok(matches("a.b", "a.b") && !matches("a.b", "axb"));
});

test("zero-width joiners are ignored and whitespace runs match any spacing", () => {
  assert.ok(matches(`নামাজের${ch(0x200c)}  পোশাক`, "আরামদায়ক নামাজের পোশাক"));
  assert.equal(banglaSearchPattern("   "), "");
});

test("pattern has no \\u escapes (MongoDB PCRE2 rejects them)", () => {
  assert.ok(!banglaSearchPattern(typedYa).includes("\\u"));
});

test("normalizeBangla makes both encodings equal", () => {
  assert.equal(normalizeBangla(storedYa), normalizeBangla(`আরামদা${ch(0x09af, 0x09bc)}ক নামাজের পোশাক`));
});
