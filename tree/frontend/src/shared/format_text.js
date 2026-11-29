const MINOR_WORDS = new Set(['to', 'of', 'for', 'and', 'or', 'a', 'the', 'at', 'in', 'on', 'by', 'with']);
const PHRASAL_VERBS = new Set(['log', 'sign', 'check', 'opt', 'turn', 'set', 'back', 'look', 'fill', 'hold', 'pick']);

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function format_word(word, is_first, previous) {
  const parts = word.match(/^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/);
  const [, lead, core, tail] = parts;
  if (!core) return word;
  if (/[@/]/.test(core) || /^\d/.test(core)) return word;
  if (core === core.toUpperCase() && /[A-Z]/.test(core)) return word;
  if (/[a-z][A-Z]/.test(core)) return word;
  if (core.includes('-')) {
    const pieces = core.split('-').map((piece) => (piece ? capitalize(piece) : piece));
    return `${lead}${pieces.join('-')}${tail}`;
  }
  if (!is_first && MINOR_WORDS.has(core.toLowerCase()) && !(PHRASAL_VERBS.has(previous) && ['in', 'on'].includes(core.toLowerCase()))) return `${lead}${core.toLowerCase()}${tail}`;
  return `${lead}${capitalize(core)}${tail}`;
}

export function format_text(value) {
  if (typeof value !== 'string' || value === '') return value;
  const sentences = value.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length >= 3) return value.charAt(0).toUpperCase() + value.slice(1);

  let first_done = false;
  let previous = '';
  return value
    .split(/(\s+)/)
    .map((token) => {
      if (!token || /^\s+$/.test(token)) return token;
      const formatted = format_word(token, !first_done, previous);
      if (/[A-Za-z0-9]/.test(token)) first_done = true;
      previous = token.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
      return formatted;
    })
    .join('');
}
