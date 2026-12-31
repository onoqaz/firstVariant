// Course-only reference blocks. One source supplies search, learning, and practice.
// One source and stable keys for authored reference/practice blocks. Optional
// details stay collapsed; required in-lesson evidence is visible by default.
const BLOCK = /^<!-- course-reference:(practice|details|required)(?: key=([a-z0-9]+(?:[-:][a-z0-9]+)*))?(?: \| ([^\n<>]+))? -->\n([\s\S]*?)^<!-- \/course-reference -->\s*$/gm;

export function splitCourseReading(markdown) {
  const references = [];
  const keys = new Set();
  let core = markdown.replace(BLOCK, (_match, kind, key, label, body) => {
    if (kind !== 'practice' && !label?.trim()) throw new Error('Reference details need a label');
    if (kind === 'required' && !key) throw new Error('Required reference needs a stable key');
    if (key && keys.has(key)) throw new Error('Duplicate course reference key: ' + key);
    if (key) keys.add(key);
    references.push({kind, key, label, body});
    return '';
  });
  if (core.includes('<!-- course-reference:') || core.includes('<!-- /course-reference -->')) {
    throw new Error('Unbalanced course reference markers');
  }
  return {core, references};
}
export function renderCourseReading(markdown) {
  splitCourseReading(markdown);
  return markdown.replace(BLOCK, (_match, kind, key, label, body) => {
    const attrs = key ? ' id="course-ref-' + key.replaceAll(':', '-') + '" data-reference-key="' + key + '"' : '';
    if (kind === 'practice') {
      return '<p' + attrs + '><strong>Обязательный практический материал: банк из 15 задач.</strong></p>\n\n[Открыть 15 слепых кейсов в тренажёре заказов](/garage-sim) — все исходные данные и разборы доступны там; сначала разберите записи без подсказок.\n';
    }
    const title = label.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const prefix = kind === 'required' ? 'Обязательный практический материал: ' : key ? 'Дополнительный справочник: ' : '';
    return '<details'+attrs+(kind === 'required' ? ' open' : '')+'>\n<summary>'+prefix+title+'</summary>\n\n'+body+'\n</details>\n';
  });
}
export function courseReadingWords(markdown) {
  const {core, references} = splitCourseReading(markdown);
  // Open-by-default evidence contributes to the displayed reading estimate.
  // Separate simulator practice is not counted as text-reading time.
  const visible = [core, ...references.filter(r => r.kind === 'required').map(r => r.body)].join('\n');
  return (visible.match(/\S+/g) || []).length;
}
export function unicodeChars(text) {return [...text].length;}
