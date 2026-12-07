import "server-only";

/**
 * Small models occasionally slip a Hindi (Devanagari) function word into Urdu output,
 * e.g. "کے بارے में". Urdu and Hindi share these words, so we map the common ones back
 * to Urdu script. Content words are left alone (the prompt also forbids Devanagari).
 */
const MAP: Record<string, string> = {
  "में": "میں", "है": "ہے", "हैं": "ہیں", "और": "اور", "का": "کا", "की": "کی", "के": "کے",
  "को": "کو", "से": "سے", "पर": "پر", "यह": "یہ", "वह": "وہ", "भी": "بھی", "जो": "جو",
  "एक": "ایک", "होता": "ہوتا", "होती": "ہوتی", "होते": "ہوتے", "कि": "کہ", "नहीं": "نہیں",
};
const DEVANAGARI_WORD = /[ऀ-ॿ]+/g;

/**
 * Letter-level fallback (Devanagari and Bengali → Urdu letters). The model sometimes garbles a single
 * word, e.g. "کلورোপ্লاسٹ" (chloroplast); transliterating the stray letters restores "کلوروپلاسٹ".
 */
const LETTERS: Record<string, string> = Object.fromEntries(
  [
    // Devanagari
    ["क","ک"],["ख","کھ"],["ग","گ"],["घ","گھ"],["च","چ"],["छ","چھ"],["ज","ج"],["झ","جھ"],["ट","ٹ"],["ठ","ٹھ"],
    ["ड","ڈ"],["ढ","ڈھ"],["ण","ن"],["त","ت"],["थ","تھ"],["द","د"],["ध","دھ"],["न","ن"],["प","پ"],["फ","ف"],
    ["ब","ب"],["भ","بھ"],["म","م"],["य","ی"],["र","ر"],["ल","ل"],["व","و"],["श","ش"],["ष","ش"],["स","س"],["ह","ہ"],
    ["ा","ا"],["ि","ی"],["ी","ی"],["ु","و"],["ू","و"],["े","ے"],["ै","ے"],["ो","و"],["ौ","و"],["्",""],["ं","ں"],
    ["ँ","ں"],["़",""],["अ","ا"],["आ","آ"],["इ","ا"],["ई","ای"],["उ","ا"],["ऊ","او"],["ए","ا"],["ऐ","اے"],["ओ","او"],["औ","او"],
    // Bengali
    ["ক","ک"],["খ","کھ"],["গ","گ"],["ঘ","گھ"],["চ","چ"],["ছ","چھ"],["জ","ج"],["ঝ","جھ"],["ট","ٹ"],["ঠ","ٹھ"],
    ["ড","ڈ"],["ঢ","ڈھ"],["ণ","ن"],["ত","ت"],["থ","تھ"],["দ","د"],["ধ","دھ"],["ন","ن"],["প","پ"],["ফ","ف"],
    ["ব","ب"],["ভ","بھ"],["ম","م"],["য","ی"],["র","ر"],["ল","ل"],["শ","ش"],["ষ","ش"],["স","س"],["হ","ہ"],
    ["া","ا"],["ি","ی"],["ী","ی"],["ু","و"],["ূ","و"],["ে","ے"],["ৈ","ے"],["ো","و"],["ৌ","و"],["্",""],["ং","ں"],
    ["ঁ","ں"],["়",""],["অ","ا"],["আ","آ"],["ই","ا"],["ঈ","ای"],["উ","ا"],["ঊ","او"],["এ","ا"],["ঐ","اے"],["ও","او"],["ঔ","او"],
  ],
);
const INDIC_LETTER = /[ऀ-৿]/g;

function fix(s: string) {
  return s.replace(DEVANAGARI_WORD, (w) => MAP[w] ?? w).replace(INDIC_LETTER, (c) => LETTERS[c] ?? c);
}

/** Any Indic-script letter (Devanagari, Bengali, Gurmukhi, Gujarati, ... Sinhala) – never valid in Urdu output. */
// Range U+0900–U+0DFF (written as literal characters).
const INDIC = /[ऀ-෿]/;

export function hasIndicScript(value: unknown): boolean {
  if (typeof value === "string") return INDIC.test(value);
  if (Array.isArray(value)) return value.some(hasIndicScript);
  if (value && typeof value === "object") return Object.values(value).some(hasIndicScript);
  return false;
}

export function fixUrduScript<T>(value: T): T {
  if (typeof value === "string") return fix(value) as T;
  if (Array.isArray(value)) return value.map(fixUrduScript) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fixUrduScript(v)])) as T;
  }
  return value;
}
