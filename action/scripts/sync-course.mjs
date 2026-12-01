import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ACTION_DIR = path.resolve(__dirname, '..');
const COURSE_DIR = path.resolve(ACTION_DIR, '..', 'курс по автоэлектрике');
const DATA_DIR = path.join(ACTION_DIR, 'src', 'data');
const PUBLIC_IMAGES_DIR = path.join(ACTION_DIR, 'public', 'course-images');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_IMAGES_DIR, { recursive: true });

function sortModuleId(a, b) {
  const parse = (id) => {
    const m = id.match(/^(\d+)([a-z]?)$/i);
    if (!m) return [999, id];
    return [Number(m[1]), m[2] || ''];
  };
  const [na, sa] = parse(a);
  const [nb, sb] = parse(b);
  if (na !== nb) return na - nb;
  return sa.localeCompare(sb);
}

function getModuleMeta(id) {
  const level2 = new Set(['10', '11', '12', '13', '14', '17b']);
  const level3 = new Set(['25', '26', '27', '28', '29', '30', '31', '32', '33']);
  const level = level3.has(id) ? 3 : level2.has(id) ? 2 : 1;

  if (level === 3) {
    return { level, track: 'Профессиональный диагност' };
  }
  if (['01', '02', '03', '04', '05', '06', '07', '08'].includes(id)) {
    return { level, track: id === '01' || id === '02' ? 'Фундамент' : 'Системы автомобиля' };
  }
  if (['09', '15', '16', '20', '21'].includes(id)) {
    return { level, track: 'Диагностика и практика' };
  }
  if (['18', '22', '23', '24'].includes(id)) {
    return { level, track: 'Чтение схем' };
  }
  if (['17', '19'].includes(id)) {
    return { level, track: 'Справочник мастера' };
  }
  return { level, track: 'Специализации' };
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return 0;
  fs.mkdirSync(dest, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.svg')) {
      fs.copyFileSync(srcPath, destPath);
      count++;
    }
  }
  return count;
}

// 1. Copy SVGs
const svgCount = copyDirRecursive(path.join(COURSE_DIR, 'images'), PUBLIC_IMAGES_DIR);

// 2. Parse modules
const allFiles = fs.readdirSync(COURSE_DIR);
const moduleFiles = allFiles
  .filter((f) => /^Module_\d+[a-z]?_.+\.md$/i.test(f) && !f.endsWith('_questions.md'));

const modules = [];
const idToSlug = new Map();

for (const file of moduleFiles) {
  const matchId = file.match(/^Module_(\d+[a-z]?)_/i);
  if (!matchId) continue;
  const id = matchId[1];
  idToSlug.set(file, id);
}

for (const file of moduleFiles) {
  const id = idToSlug.get(file);
  const raw = fs.readFileSync(path.join(COURSE_DIR, file), 'utf8').replace(/\r\n/g, '\n');

  const titleMatch = raw.match(/^#\s+(.+)$/m);
  const fullTitle = titleMatch ? titleMatch[1].trim() : file;
  const shortTitle = fullTitle.replace(/^Модуль\s+\d+[a-z]?\.\s*/i, '').trim();

  // Extract intro paragraph (first non-empty paragraph after # title)
  const afterH1 = raw.replace(/^#\s+.+\n+/, '');
  const firstPara = afterH1.split(/\n\n/)[0]?.replace(/^>.*$/gm, '').trim() || '';
  const summary = firstPara.replace(/[#*`]/g, '').slice(0, 220);

  // Rewrite image paths and relative module links
  let content = raw.replace(/\]\(images\/(module_[^)]+\.svg)\)/g, '](/course-images/$1)');
  // Rewrite links to other modules to SPA route /course/:id
  content = content.replace(/\]\((Module_(\d+[a-z]?)_[^)#]+_questions\.md)(?:#[^)]*)?\)/g, '](/quiz/$2)');
  content = content.replace(/\]\((Module_(\d+[a-z]?)_[^)#]+\.md)(?:#[^)]*)?\)/g, '](/course/$2)');

  const images = [...content.matchAll(/!\[([^\]]*)\]\((\/course-images\/[^)]+\.svg)\)/g)].map((m) => ({
    alt: m[1],
    src: m[2],
  }));

  const words = (raw.match(/\S+/g) || []).length;
  const readingMinutes = Math.max(3, Math.round(words / 180));
  const { level, track } = getModuleMeta(id);

  modules.push({
    id,
    file,
    fullTitle,
    shortTitle,
    summary,
    level,
    track,
    words,
    readingMinutes,
    images,
    content,
  });
}

modules.sort((a, b) => sortModuleId(a.id, b.id));

// 3. Parse quizzes
const questionFiles = allFiles.filter((f) => /^Module_\d+[a-z]?_.+_questions\.md$/i.test(f));
const quizzes = [];
let totalQuestions = 0;
let totalAnswers = 0;

for (const file of questionFiles) {
  const matchId = file.match(/^Module_(\d+[a-z]?)_/i);
  if (!matchId) continue;
  const id = matchId[1];
  const raw = fs.readFileSync(path.join(COURSE_DIR, file), 'utf8').replace(/\r\n/g, '\n');

  const titleMatch = raw.match(/^#\s+(.+)$/m);
  const title = (titleMatch ? titleMatch[1].trim() : file).replace(/\s+—\s+стр\.\s*\d+$/i, '');

  const detailsSplit = raw.split(/<details>/i);
  const questionsPart = detailsSplit[0] || '';
  const answersPart = detailsSplit[1] || '';

  const questions = [];
  for (const line of questionsPart.split('\n')) {
    const qMatch = line.match(/^(\d+)\.\s+(.+)$/);
    if (qMatch) {
      const qNum = Number(qMatch[1]);
      const text = qMatch[2].trim();
      const isPractical =
        /\*\*Задача|\b(В|А|Ом|мВ|мА|бар|об\/мин|P0\d{3}|C0\d{3}|B[01]\d{3}|U0\d{3}|STFT|LTFT|CAN|LIN)\b/.test(text);
      questions.push({ number: qNum, text, isPractical });
    }
  }

  const answers = {};
  for (const line of answersPart.split('\n')) {
    const aMatch = line.match(/^-\s+\*\*Вопрос\s+(\d+):\*\*\s*(.+)$/);
    if (aMatch) {
      answers[Number(aMatch[1])] = aMatch[2].trim();
    }
  }

  const items = questions.map((q) => ({
    id: `${id}-q${q.number}`,
    number: q.number,
    question: q.text,
    answer: answers[q.number] || 'Ответ в процессе уточнения.',
    isPractical: q.isPractical,
  }));

  totalQuestions += items.length;
  totalAnswers += Object.keys(answers).length;

  quizzes.push({
    moduleId: id,
    title,
    items,
  });
}

quizzes.sort((a, b) => sortModuleId(a.moduleId, b.moduleId));

// 4. Parse 15 blind cases from Module 20
const m20 = modules.find((m) => m.id === '20');
const blindCases = [];
if (m20) {
  const raw20 = fs.readFileSync(path.join(COURSE_DIR, m20.file), 'utf8').replace(/\r\n/g, '\n');
  const bankSection = raw20.split(/^## Банк слепых диагностических кейсов/m)[1]?.split(/^---\s*\n+## Как думает мастер/m)[0] || '';
  const caseBlocks = bankSection.split(/^### Кейс\s+(\d+)\s*$/m);
  for (let i = 1; i < caseBlocks.length; i += 2) {
    const num = Number(caseBlocks[i]);
    const block = caseBlocks[i + 1] || '';
    const [frontPart, backPart = ''] = block.split(/<details>/i);

    const getField = (src, label) => {
      const re = new RegExp(`^-\\s*\\*\\*${label}:\\*\\*\\s*(.+)$`, 'm');
      return src.match(re)?.[1]?.trim() || '';
    };

    const complaint = getField(frontPart, 'Жалоба клиента');
    const dtc = getField(frontPart, 'Коды DTC');
    const liveData = getField(frontPart, 'Фрагмент Live Data[^:]*');

    const measurements = [];
    const measSection = frontPart.split(/-\s*\*\*Замеры:\*\*/)[1] || '';
    for (const line of measSection.split('\n')) {
      const mLine = line.match(/^\s*\d+\.\s+(.+)$/);
      if (mLine) measurements.push(mLine[1].trim());
    }

    const diagnosis = getField(backPart, 'Система и диагноз');
    const logic = getField(backPart, 'Логика отсечения');
    const rootCause = getField(backPart, 'Первопричина');

    blindCases.push({
      id: `case-${num}`,
      number: num,
      complaint,
      dtc,
      liveData,
      measurements,
      diagnosis,
      logic,
      rootCause,
    });
  }
}

fs.writeFileSync(path.join(DATA_DIR, 'courseData.json'), JSON.stringify(modules, null, 2), 'utf8');
fs.writeFileSync(path.join(DATA_DIR, 'quizzes.json'), JSON.stringify(quizzes, null, 2), 'utf8');
fs.writeFileSync(path.join(DATA_DIR, 'blindCases.json'), JSON.stringify(blindCases, null, 2), 'utf8');

console.log(
  `Synced: ${modules.length} modules, ${quizzes.length} quizzes (${totalQuestions} questions, ${totalAnswers} answers), ${blindCases.length} blind cases, ${svgCount} SVGs.`
);
