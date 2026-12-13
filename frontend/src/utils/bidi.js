const ARABIC_REGEX = /[\u0600-\u06FF]/;

export function isArabicText(text) {
  return typeof text === 'string' && ARABIC_REGEX.test(text);
}

export function getTextDir(text) {
  return isArabicText(text) ? 'rtl' : 'ltr';
}
