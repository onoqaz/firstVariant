// Course-only reference blocks. One source supplies search, learning, and practice.
// Markers remain in Markdown and source SHA; generated reading removes practice
// duplication and presents reference tables collapsed, not as mandatory reading.
const BLOCK = /^<!-- course-reference:(practice|details)(?: \| ([^\n<>]+))? -->\n([\s\S]*?)^<!-- \/course-reference -->\s*$/gm;

export function splitCourseReading(markdown) {
  const references = [];
  let core = markdown.replace(BLOCK, (_match, kind, label, body) => {
    if (kind === 'details' && !label?.trim()) throw new Error('Reference details need a label');
    references.push({kind, label, body});
    return '';
  });
  if (core.includes('<!-- course-reference:') || core.includes('<!-- /course-reference -->')) {
    throw new Error('Unbalanced course reference markers');
  }
  return {core, references};
}
export function renderCourseReading(markdown) {
  splitCourseReading(markdown);
  return markdown.replace(BLOCK, (_match, kind, label, body) => {
    if (kind === 'practice') {
      return '[Открыть 15 слепых кейсов в тренажёре заказов](/garage-sim) — все исходные данные и разборы доступны там.\n';
    }
    const title = label.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return '<details>\n<summary>'+title+'</summary>\n\n'+body+'\n</details>\n';
  });
}
export function courseReadingWords(markdown) {
  return (splitCourseReading(markdown).core.match(/\S+/g) || []).length;
}
export function unicodeChars(text) {return [...text].length;}
