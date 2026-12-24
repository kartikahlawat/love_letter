// 52 authentic "I love you" translations across global scripts
export const LOVE_PHRASES = [
  { lang: 'ENGLISH', text: 'I love you', family: 'latin' },
  { lang: 'HINDI', text: 'मैं तुमसे प्यार करती हूँ', family: 'devanagari' },
  { lang: 'BENGALI', text: 'আমি তোমাকে ভালোবাসি', family: 'bengali' },
  { lang: 'TAMIL', text: 'நான் உன்னை காதலிக்கிறேன்', family: 'tamil' },
  { lang: 'TELUGU', text: 'నేను నిన్ను ప్రేమిస్తున్నాను', family: 'telugu' },
  { lang: 'GUJARATI', text: 'હું તને પ્રેમ કરું છું', family: 'gujarati' },
  { lang: 'KANNADA', text: 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ', family: 'kannada' },
  { lang: 'MALAYALAM', text: 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു', family: 'malayalam' },
  { lang: 'PUNJABI', text: 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦੀ ਹਾਂ', family: 'gurmukhi' },
  { lang: 'MARATHI', text: 'मी तुझ्यावर प्रेम करते', family: 'devanagari' },
  { lang: 'NEPALI', text: 'म तिमीलाई माया गर्छु', family: 'devanagari' },
  { lang: 'ODIA', text: 'ମୁଁ ତୁମକୁ ଭଲ ପାଏ', family: 'odia' },
  { lang: 'URDU', text: 'میں تم سے محبت کرتی ہوں', family: 'arabic', dir: 'rtl' },
  { lang: 'FRENCH', text: "Je t'aime", family: 'latin' },
  { lang: 'SPANISH', text: 'Te amo', family: 'latin' },
  { lang: 'ITALIAN', text: 'Ti amo', family: 'latin' },
  { lang: 'PORTUGUESE', text: 'Eu te amo', family: 'latin' },
  { lang: 'GERMAN', text: 'Ich liebe dich', family: 'latin' },
  { lang: 'DUTCH', text: 'Ik hou van jou', family: 'latin' },
  { lang: 'SWEDISH', text: 'Jag älskar dig', family: 'latin' },
  { lang: 'NORWEGIAN', text: 'Jeg elsker deg', family: 'latin' },
  { lang: 'DANISH', text: 'Jeg elsker dig', family: 'latin' },
  { lang: 'FINNISH', text: 'Rakastan sinua', family: 'latin' },
  { lang: 'ICELANDIC', text: 'Ég elska þig', family: 'latin' },
  { lang: 'IRISH', text: 'Grá agam ort', family: 'latin' },
  { lang: 'WELSH', text: "Rwy'n dy garu di", family: 'latin' },
  { lang: 'CATALAN', text: "T'estimo", family: 'latin' },
  { lang: 'POLISH', text: 'Kocham cię', family: 'latin' },
  { lang: 'CZECH', text: 'Miluji tě', family: 'latin' },
  { lang: 'SLOVAK', text: 'Ľúbim ťa', family: 'latin' },
  { lang: 'HUNGARIAN', text: 'Szeretlek', family: 'latin' },
  { lang: 'ROMANIAN', text: 'Te iubesc', family: 'latin' },
  { lang: 'CROATIAN', text: 'Volim te', family: 'latin' },
  { lang: 'RUSSIAN', text: 'Я тебя люблю', family: 'cyrillic' },
  { lang: 'UKRAINIAN', text: 'Я тебе кохаю', family: 'cyrillic' },
  { lang: 'GREEK', text: "Σ' αγαπώ", family: 'greek' },
  { lang: 'TURKISH', text: 'Seni seviyorum', family: 'latin' },
  { lang: 'ARABIC', text: 'أحبك', family: 'arabic', dir: 'rtl' },
  { lang: 'PERSIAN', text: 'دوستت دارم', family: 'arabic', dir: 'rtl' },
  { lang: 'HEBREW', text: 'אני אוהב אותך', family: 'hebrew', dir: 'rtl' },
  { lang: 'JAPANESE', text: '愛してる', family: 'jp' },
  { lang: 'KOREAN', text: '사랑해', family: 'kr' },
  { lang: 'CHINESE', text: '我爱你', family: 'sc' },
  { lang: 'THAI', text: 'ฉันรักคุณ', family: 'thai' },
  { lang: 'VIETNAMESE', text: 'Anh yêu em', family: 'latin' },
  { lang: 'INDONESIAN', text: 'Aku cinta kamu', family: 'latin' },
  { lang: 'MALAY', text: 'Saya cintakan awak', family: 'latin' },
  { lang: 'FILIPINO', text: 'Mahal kita', family: 'latin' },
  { lang: 'SWAHILI', text: 'Nakupenda', family: 'latin' },
  { lang: 'HAWAIIAN', text: 'Aloha au iā ʻoe', family: 'latin' },
  { lang: 'GEORGIAN', text: 'მიყვარხარ', family: 'georgian' },
  { lang: 'ARMENIAN', text: 'Ես քեզ սիրում եմ', family: 'armenian' },
];

// Soft glowing macro palette faithfully matching the reel's luminous zoomed-in phrases
export const MACRO_COLORS = [
  '#fff4d9', // warm ivory cream
  '#ff8ab4', // blush rose pink
  '#ffd688', // soft champagne gold
  '#ffffff', // pure starlight white
  '#e7b0ff', // orchid lavender
  '#ff9f87', // soft peach coral
  '#f8b8d0', // petal pink
  '#ffe8c8', // candlelight amber
];

export const FONT_BY_FAMILY = {
  latin: '"Cormorant Garamond", "Georgia", serif',
  cyrillic: '"Cormorant Garamond", "Noto Serif", serif',
  greek: '"Cormorant Garamond", "Noto Serif", serif',
  devanagari: '"Noto Serif Devanagari", "Nirmala UI", serif',
  bengali: '"Noto Serif Bengali", "Vrinda", serif',
  tamil: '"Noto Serif Tamil", "Latha", serif',
  telugu: '"Noto Serif Telugu", "Gautami", serif',
  gujarati: '"Noto Serif Gujarati", "Shruti", serif',
  kannada: '"Noto Serif Kannada", "Tunga", serif',
  malayalam: '"Noto Serif Malayalam", "Kartika", serif',
  gurmukhi: '"Noto Serif Gurmukhi", "Raavi", serif',
  odia: '"Noto Serif Oriya", "Kalinga", serif',
  arabic: '"Noto Naskh Arabic", "Tahoma", serif',
  hebrew: '"Noto Serif Hebrew", "Arial", serif',
  jp: '"Noto Serif JP", "Yu Gothic", sans-serif',
  kr: '"Noto Serif KR", "Malgun Gothic", sans-serif',
  sc: '"Noto Serif SC", "Microsoft YaHei", sans-serif',
  thai: '"Noto Serif Thai", "Leelawadee UI", sans-serif',
  georgian: '"Noto Serif Georgian", "Sylfaen", serif',
  armenian: '"Noto Serif Armenian", "Sylfaen", serif',
};
