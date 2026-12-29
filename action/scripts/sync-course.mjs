import fs from 'node:fs';
import { EDITORIAL_DISTRACTORS } from './editorialDistractors.mjs';
import { PRIMARY_REVIEWED_MODULE_IDS } from './courseEditorialStatus.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONNECTIONS_BY_MODULE,
  CURATED_NUMERIC_CHECKS,
  CURATED_ORDER_CHECKS,
  DEEP_DIVES_BY_MODULE,
  VISUAL_CHALLENGE_MAP,
  WORK_ORDERS_BY_MODULE,
} from './courseEnrichmentBank.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ACTION_DIR = path.resolve(__dirname, '..');
const COURSE_DIR = path.resolve(ACTION_DIR, '..', 'курс по автоэлектрике');
const DATA_DIR = path.join(ACTION_DIR, 'src', 'data');
const PUBLIC_DATA_DIR = path.join(ACTION_DIR, 'public', 'data');
const PUBLIC_MODULES_DIR = path.join(PUBLIC_DATA_DIR, 'modules');
const PUBLIC_QUIZZES_DIR = path.join(PUBLIC_DATA_DIR, 'quizzes');
const PUBLIC_IMAGES_DIR = path.join(ACTION_DIR, 'public', 'course-images');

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

const CURRICULUM_PLAN = [
  // Уровень 1 — Водитель (9 модулей)
  { id: '01', level: 1, track: 'База и безопасность' },
  { id: '02', level: 1, track: 'База и безопасность' },
  { id: '04', level: 1, track: 'База и безопасность' },
  { id: '05', level: 1, track: 'Эксплуатация авто' },
  { id: '06', level: 1, track: 'Эксплуатация авто' },
  { id: '07', level: 1, track: 'Эксплуатация авто' },
  { id: '14', level: 1, track: 'Покупка и профилактика' },
  { id: '15', level: 1, track: 'Покупка и профилактика' },
  { id: '37', level: 1, track: 'Покупка и профилактика' },

  // Уровень 2 — Диагност (11 модулей)
  { id: '25', level: 2, track: 'Инструменты и методика' },
  { id: '16', level: 2, track: 'Инструменты и методика' },
  { id: '21', level: 2, track: 'Электроника ДВС' },
  { id: '22', level: 2, track: 'Электроника ДВС' },
  { id: '23', level: 2, track: 'Электроника ДВС' },
  { id: '24', level: 2, track: 'Электроника ДВС' },
  { id: '26', level: 2, track: 'Диагностика и адаптации' },
  { id: '27', level: 2, track: 'Диагностика и адаптации' },
  { id: '28', level: 2, track: 'Глубокая диагностика ДВС' },
  { id: '29', level: 2, track: 'Глубокая диагностика ДВС' },
  { id: '30', level: 2, track: 'Глубокая диагностика ДВС' },

  // Уровень 3 — Автоэлектрик (11 модулей)
  { id: '03', level: 3, track: 'Ремонт и схемы' },
  { id: '10', level: 3, track: 'Ремонт и схемы' },
  { id: '11', level: 3, track: 'Школы схем' },
  { id: '12', level: 3, track: 'Школы схем' },
  { id: '13', level: 3, track: 'Школы схем' },
  { id: '08', level: 3, track: 'Агрегаты и климат' },
  { id: '09', level: 3, track: 'Агрегаты и климат' },
  { id: '17', level: 3, track: 'Дооснащение и охрана' },
  { id: '18', level: 3, track: 'Дооснащение и охрана' },
  { id: '19', level: 3, track: 'Дооснащение и охрана' },
  { id: '20', level: 3, track: 'Дооснащение и охрана' },

  // Уровень 4 — Мастер-эксперт (21 модуль; расширения М43–52 в конце сохраняют старый порядок)
  { id: '31', level: 4, track: 'Сложные системы' },
  { id: '32', level: 4, track: 'Сложные системы' },
  { id: '33', level: 4, track: 'Специализации' },
  { id: '34', level: 4, track: 'Специализации' },
  { id: '35', level: 4, track: 'Высшая лига' },
  { id: '36', level: 4, track: 'Высшая лига' },
  { id: '38', level: 4, track: 'Экспертиза и финал' },
  { id: '39', level: 4, track: 'Экспертиза и финал' },
  { id: '40', level: 4, track: 'Инженерная взаимозаменяемость' },
  { id: '41', level: 4, track: 'Инженерная взаимозаменяемость' },
  { id: '42', level: 4, track: 'Экспертиза подержанных авто' },
  { id: '43', level: 4, track: 'Углублённая диагностика ДВС' },
  { id: '44', level: 4, track: 'Углублённая диагностика ДВС' },
  { id: '45', level: 4, track: 'Углублённая диагностика ДВС' },
  { id: '46', level: 4, track: 'Углублённая диагностика ДВС' },
  { id: '47', level: 4, track: 'Углублённая диагностика ДВС' },
  { id: '48', level: 4, track: 'Углублённая диагностика ДВС' },
  { id: '49', level: 4, track: 'Углублённая диагностика ДВС' },
  { id: '50', level: 4, track: 'Углублённая диагностика ДВС' },
  { id: '51', level: 4, track: 'Углублённая диагностика ДВС' },
  { id: '52', level: 4, track: 'Углублённая диагностика ДВС' },
];

const CURRICULUM_META_BY_ID = new Map(
  CURRICULUM_PLAN.map((entry, idx) => [entry.id, { ...entry, order: idx + 1 }])
);

function getModuleMeta(id) {
  return (
    CURRICULUM_META_BY_ID.get(id) || {
      order: 999,
      level: 4,
      track: 'Экспертиза и финал',
    }
  );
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

// 1. Clean and copy SVGs so removed module folders (like old module_17b) do not linger
fs.rmSync(PUBLIC_IMAGES_DIR, { recursive: true, force: true });
fs.mkdirSync(PUBLIC_IMAGES_DIR, { recursive: true });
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
  const { order, level, track } = getModuleMeta(id);

  modules.push({
    id,
    order,
    file,
    fullTitle,
    shortTitle,
    summary,
    level,
    track,
    readingMinutes,
    images,
    content,
  });
}

modules.sort((a, b) => a.order - b.order || sortModuleId(a.id, b.id));

function detectFormatTag(question, isPractical, hasContrast) {
  const q = question.toLowerCase();
  if (/стажёр|механик решил|ошибся|неправ|грубая ошибка|по старинке|жучок|утверждает|говорит:/i.test(q)) {
    return 'error-hunt';
  }
  if (hasContrast || /\bvs\b|в чём разница|чем принципиально отлич|наоборот|нормально открыт.*нормально закрыт/i.test(q)) {
    return 'contrast';
  }
  if (isPractical) {
    return 'case';
  }
  return 'theory';
}

// 3. Parse quizzes
const questionFiles = allFiles.filter((f) => /^Module_\d+[a-z]?_.+_questions\.md$/i.test(f));
const quizzes = [];
let totalQuestions = 0;
let totalAnswers = 0;
let richAnchorQuestions = 0;

for (const file of questionFiles) {
  const matchId = file.match(/^Module_(\d+[a-z]?)_/i);
  if (!matchId) continue;
  const id = matchId[1];
  const raw = fs.readFileSync(path.join(COURSE_DIR, file), 'utf8').replace(/\r\n/g, '\n');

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
  let currentAnswerNum = null;
  for (const line of answersPart.split('\n')) {
    const aMatch = line.match(/^-\s+\*\*Вопрос\s+(\d+):\*\*\s*(.+)$/);
    if (aMatch) {
      currentAnswerNum = Number(aMatch[1]);
      answers[currentAnswerNum] = {
        text: aMatch[2].trim(),
        norms: undefined,
        mnemonic: undefined,
        trap: undefined,
        contrast: undefined,
      };
      continue;
    }

    if (currentAnswerNum !== null) {
      const subMatch = line.match(/^\s{2,}-\s+(.+)$/);
      if (subMatch) {
        const subText = subMatch[1].trim();
        const entry = answers[currentAnswerNum];
        const normsM = subText.match(/^(?:📏\s*)?\*\*(?:Цифра-эталон|Цифры):\*\*\s*(.+)$/i);
        const memM = subText.match(/^(?:🧠\s*)?\*\*(?:Якорь памяти|Якорь):\*\*\s*(.+)$/i);
        const trapM = subText.match(/^(?:⚠️?\s*)?\*\*(?:Ловушка новичка|Ловушка):\*\*\s*(.+)$/i);
        const contrastM = subText.match(/^(?:⚖️?\s*)?\*\*Контраст:\*\*\s*(.+)$/i);

        if (normsM) entry.norms = normsM[1].trim();
        else if (memM) entry.mnemonic = memM[1].trim();
        else if (trapM) entry.trap = trapM[1].trim();
        else if (contrastM) {
          const parts = contrastM[1].split('|').map((s) => s.trim());
          if (parts.length >= 2) {
            entry.contrast = { left: parts[0], right: parts.slice(1).join(' | ') };
          }
        }
      }
    }
  }

  const items = questions.map((q) => {
    const ansObj = answers[q.number];
    const answerText = ansObj?.text || 'Ответ в процессе уточнения.';
    const hasRichAnchors = Boolean(ansObj?.norms || ansObj?.mnemonic || ansObj?.trap || ansObj?.contrast);
    const formatTag = detectFormatTag(q.text, q.isPractical, Boolean(ansObj?.contrast));

    if (hasRichAnchors) richAnchorQuestions++;

    return {
      id: `${id}-q${q.number}`,
      number: q.number,
      question: q.text,
      answer: answerText,
      formatTag,
      ...(ansObj?.norms ? { norms: ansObj.norms } : {}),
      ...(ansObj?.mnemonic ? { mnemonic: ansObj.mnemonic } : {}),
      ...(ansObj?.trap ? { trap: ansObj.trap } : {}),
      ...(ansObj?.contrast ? { contrast: ansObj.contrast } : {}),
      hasRichAnchors,
    };
  });

  totalQuestions += items.length;
  totalAnswers += Object.keys(answers).length;

  quizzes.push({
    moduleId: id,
    items,
  });
}

quizzes.sort((a, b) => sortModuleId(a.moduleId, b.moduleId));

// 4. Parse 15 blind cases from Module 27 (Алгоритмы диагностики неисправностей)
const m27 = modules.find((m) => m.id === '27');
const blindCases = [];
if (m27) {
  const raw20 = fs.readFileSync(path.join(COURSE_DIR, m27.file), 'utf8').replace(/\r\n/g, '\n');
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

// 5. Split each module into 2-6 balanced subchapters with 2 MCQs each (3 options)
function cleanMarkdown(text) {
  return String(text || '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeText(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-zа-яё0-9]+/gi, ' ')
      .split(' ')
      .filter((w) => w.length >= 4)
  );
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle(arr, seedStr) {
  let seed = hashSeed(seedStr);
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function extractConciseAnswer(answer) {
  const clean = cleanMarkdown(answer);
  if (!clean) return 'Проверить цепь под нагрузкой по схеме.';
  // Split on sentence punctuation followed by whitespace and a word/uppercase/quote/digit, preserving decimals like 12.6 В
  const sents = clean
    .split(/(?<=[.!?])\s+(?=[А-ЯЁA-Z0-9«"(-])/)
    .map((s) => s.trim())
    .filter(Boolean);
  let out = sents[0] || clean;
  if (out.length < 75 && sents[1] && out.length + 1 + sents[1].length <= 260) {
    out = `${out} ${sents[1]}`;
  }
  if (out.length > 340) {
    const sliced = out.slice(0, 337);
    const lastSpace = sliced.lastIndexOf(' ');
    out = `${(lastSpace > 180 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
  }
  return out;
}

function buildNumericDistractors(correctText) {
  const regex = /(\d+(?:[.,]\d+)?)\s*(мА|мВ|МОм|кОм|Ом|кПа|бар|мс|Гц|°C|В|А|%)(?![А-Яа-яЁёA-Za-z])/g;
  const matches = [...correctText.matchAll(regex)];
  if (matches.length === 0) return [];
  const last = matches[matches.length - 1];
  const rawVal = last[1];
  const numVal = Number(rawVal.replace(',', '.'));
  const unit = last[2];
  if (!Number.isFinite(numVal)) return [];

  const variants = numVal === 0
    ? [1, 5]
    : numVal >= 10
      ? [Math.max(1, Math.round(numVal * 0.1)), Math.round(numVal * 2)]
      : [Number((numVal * 0.5).toFixed(1)), Number((numVal * 2.5).toFixed(1))];

  const out = [];
  for (const wrongVal of variants) {
    if (wrongVal === numVal) continue;
    const wrongStr = `${wrongVal} ${unit}`;
    const idx = last.index;
    const mutated = `${correctText.slice(0, idx)}${wrongStr}${correctText.slice(idx + last[0].length)}`;
    if (mutated !== correctText && !out.some((d) => d.text === mutated)) {
      out.push({
        text: mutated,
        feedback: `Ошибка в числе или пределе замера! Правильный ориентир здесь — ${last[0]}, а значение ${wrongStr} указывает на совсем другое состояние цепи.`,
      });
    }
  }
  return out;
}

function buildTrapDistractorText(item, correctText) {
  const numMatch = correctText.match(/(\d+(?:[.,]\d+)?)\s*(мА|мВ|МОм|кОм|Ом|кПа|бар|мс|Гц|°C|В|А|%)(?![А-Яа-яЁёA-Za-z])/);
  const questionAsksValue = /(какой ток|сколько|чему равн|какое напряжени|какое сопротивлени|какой порог|какая величина|какой предел)/i.test(
    String(item.question || '')
  );
  const trapReadsLikeWarning = /^(считать|путать|менять|игнорировать|подключать|думать|верить|использовать|ставить|снимать|проверять|измерять|забывать|пытаться|нельзя|ошибка)/i.test(
    cleanMarkdown(item.trap || '')
  );

  // For value questions or infinitive-style traps, numeric mutation matches the prompt grammatically
  if (numMatch && (questionAsksValue || trapReadsLikeWarning)) {
    const numDists = buildNumericDistractors(correctText);
    if (numDists.length > 0) return numDists[0];
  }

  if (item.trap && !trapReadsLikeWarning) {
    const cleanTrap = cleanMarkdown(item.trap)
      .replace(/\s*[—–-]\s*(?:из-за чего|что|риск|после чего|и сжечь|и спалить).*$/i, '.')
      .trim();
    const first = cleanTrap.split(/(?<=[.!?])\s+(?=[А-ЯЁA-Z0-9«"(-])/)[0] || cleanTrap;
    const candidate = first.length >= 20 ? first.replace(/[.!?]+$/, '') + '.' : cleanTrap;
    if (candidate && candidate !== correctText && candidate.length <= 240) {
      return {
        text: candidate,
        feedback: `Ловушка новичка! ${cleanMarkdown(item.trap)}`,
      };
    }
  }
  if (item.contrast && item.contrast.right) {
    const wrongSide = cleanMarkdown(item.contrast.right);
    if (wrongSide && wrongSide !== correctText && wrongSide.length >= 16) {
      return {
        text: wrongSide.length > 220 ? `${wrongSide.slice(0, 217).trim()}…` : wrongSide,
        feedback: `Ты перепутал стороны контраста: ${cleanMarkdown(item.contrast.left)} ↔ ${cleanMarkdown(item.contrast.right)}.`,
      };
    }
  }
  if (numMatch) {
    const numDists = buildNumericDistractors(correctText);
    if (numDists.length > 0) return numDists[0];
  }
  return null;
}

function buildSmartMcq(modId, chIdx, it, allQuizItems, conciseByQId, pickedIdSet) {
  const optionKeys = ['a', 'b', 'c'];
  const authored = EDITORIAL_DISTRACTORS[it.id];
  const correctText = authored ? cleanMarkdown(it.answer) : (conciseByQId.get(it.id) || extractConciseAnswer(it.answer));
  const fullExplanation = cleanMarkdown(it.answer);
  const anchors = {
    ...(it.norms ? { norms: cleanMarkdown(it.norms) } : {}),
    ...(it.mnemonic ? { mnemonic: cleanMarkdown(it.mnemonic) } : {}),
    ...(it.trap ? { trap: cleanMarkdown(it.trap) } : {}),
    ...(it.contrast
      ? {
          contrast: {
            left: cleanMarkdown(it.contrast.left),
            right: cleanMarkdown(it.contrast.right),
          },
        }
      : {}),
  };

  const distractors = authored ? authored.map(text => ({ text, feedback: 'Этот вывод не подтверждается условиями вопроса. Сверьте разбор и границы модели.' })) : [];
  const questionAsksValue = /(какой ток|сколько|чему равн|какое напряжени|какое сопротивлени|какой порог|какая величина|какой предел)/i.test(
    String(it.question || '')
  );

  if (questionAsksValue) {
    for (const nd of buildNumericDistractors(correctText)) {
      if (distractors.length < 2 && !distractors.some((d) => d.text === nd.text)) {
        distractors.push(nd);
      }
    }
  }

  if (distractors.length < 2) {
    const trapDist = buildTrapDistractorText(it, correctText);
    if (trapDist && !distractors.some((d) => d.text === trapDist.text)) {
      distractors.push(trapDist);
    }
  }

  const curTokens = tokenizeText(`${it.question} ${correctText}`);
  const correctStartsError = /^(стажёр ошибся|неверно|ошибка[:\s])/i.test(correctText);

  const otherItems = allQuizItems
    .filter((other) => !pickedIdSet.has(other.id))
    .map((other) => {
      const text = conciseByQId.get(other.id) || '';
      const otherTokens = tokenizeText(`${other.question} ${text}`);
      let overlap = 0;
      for (const w of otherTokens) if (curTokens.has(w)) overlap++;
      const startsError = /^(стажёр ошибся|неверно|ошибка[:\s])/i.test(text);
      const stylePenalty = startsError && !correctStartsError ? -10 : 0;
      const lenScore = -Math.abs(text.length - correctText.length) / 300;
      return {
        other,
        text,
        score: overlap * 2 + stylePenalty + lenScore,
      };
    })
    .filter((entry) => entry.text && entry.text !== correctText && !distractors.some((d) => d.text === entry.text))
    .sort((a, b) => b.score - a.score);

  const topPool = otherItems.slice(0, Math.min(5, otherItems.length));
  const shuffledOthers = deterministicShuffle(topPool, `${it.id}-dist`);

  for (const entry of shuffledOthers) {
    if (distractors.length >= 2) break;
    const topicHint = cleanMarkdown(entry.other.question)
      .replace(/^(Ошибка стажёра|Контраст A vs B|Задача):\s*/i, '')
      .slice(0, 72)
      .replace(/\s+\S*$/, '');
    distractors.push({
      text: entry.text,
      feedback: `Этот вариант описывает другую ситуацию из модуля («${topicHint}…»), а для текущего вопроса решающий фактор иной.`,
    });
  }

  const fallbacks = [
    {
      text: 'Одного сообщения об ошибке достаточно, чтобы исключить все прочие причины.',
      feedback: 'Код или один признак не исключает остальные гипотезы.',
    },
    {
      text: 'Проверка условия и применяемости не влияет на вывод.',
      feedback: 'Условия, применяемость и допустимый метод могут изменить вывод.',
    },
  ];
  for (const fb of fallbacks) {
    if (distractors.length >= 2) break;
    if (fb.text !== correctText && !distractors.some((d) => d.text === fb.text)) {
      distractors.push(fb);
    }
  }

  const rawOpts = [
    { text: correctText, feedback: `Верно! ${fullExplanation}`, isCorrect: true },
    ...distractors.slice(0, 2).map((d) => ({ text: d.text, feedback: d.feedback, isCorrect: false })),
  ];
  const shuffledOpts = deterministicShuffle(rawOpts, `${it.id}-opts`);
  const options = shuffledOpts.map((o, oi) => ({
    id: optionKeys[oi] || String(oi),
    text: o.text,
    feedback: o.feedback,
  }));
  const correctOptionId = options[shuffledOpts.findIndex((o) => o.isCorrect)]?.id || 'a';

  return {
    id: `${modId}-ch${chIdx + 1}-q${it.number}`,
    kind: 'mcq',
    prompt: cleanMarkdown(it.question),
    options,
    correctOptionId,
    explanation: fullExplanation,
    ...(Object.keys(anchors).length > 0 ? { anchors } : {}),
  };
}

function buildSubchapterRiddle(ch, quizItems, usedForCheckIds, chIdx) {
  const chTokens = tokenizeText(`${ch.title} ${ch.title} ${ch.body}`);
  const pool = quizItems
    .filter((it) => !usedForCheckIds.has(it.id))
    .map((it) => {
      const qTokens = tokenizeText(`${it.question} ${it.answer}`);
      let overlap = 0;
      for (const w of qTokens) if (chTokens.has(w)) overlap++;
      const practicalBonus = it.formatTag === 'error-hunt' || it.formatTag === 'case' ? 1.2 : 0;
      return { it, score: overlap / Math.sqrt(qTokens.size || 1) + practicalBonus };
    })
    .sort((a, b) => b.score - a.score);

  const chosen = pool[0]?.it || quizItems[chIdx % quizItems.length];
  if (!chosen) {
    return {
      symptom: `На пост зашла машина с жалобой по теме «${ch.title}».`,
      question: 'Какой первый замер отсечёт половину гипотез до разборки узла?',
      answer: 'Проверь питание, массу под нагрузкой и соответствие базовым нормам из этой подглавы.',
    };
  }
  const cleanQ = cleanMarkdown(chosen.question).replace(/^(Ошибка стажёра|Контраст A vs B|Задача):\s*/i, '');
  const sents = cleanQ.split(/(?<=[.!?])\s+(?=[А-ЯЁA-Z0-9«"(-])/);
  const symptom = sents.length > 1 ? sents.slice(0, -1).join(' ') : cleanQ;
  const question = sents.length > 1 ? sents[sents.length - 1] : 'В чём подвох и какой замер расставит всё по местам?';
  return {
    symptom,
    question,
    answer: cleanMarkdown(chosen.answer),
  };
}

function buildSubchapterDeepDives(modId, ch, chIdx, totalCh, quizItems) {
  const bank = DEEP_DIVES_BY_MODULE[modId] || [];
  const primaryDive = bank[chIdx % bank.length];
  const secondaryDive = bank[(chIdx + 1) % bank.length];
  const result = [];
  if (primaryDive) result.push(primaryDive);
  if (secondaryDive && secondaryDive.kind !== primaryDive?.kind && (totalCh <= 4 || chIdx === 0 || chIdx === totalCh - 1)) {
    result.push(secondaryDive);
  }
  const chTokens = tokenizeText(`${ch.title} ${ch.body}`);
  const anchorItem = quizItems
    .filter((it) => it.trap || it.norms || it.mnemonic)
    .map((it) => {
      const qTok = tokenizeText(`${it.question} ${it.answer}`);
      let hit = 0;
      for (const w of qTok) if (chTokens.has(w)) hit++;
      return { it, score: hit / Math.sqrt(qTok.size || 1) };
    })
    .sort((a, b) => b.score - a.score)[0]?.it;

  if (anchorItem) {
    const parts = [];
    if (anchorItem.norms) parts.push(`Эталон: ${cleanMarkdown(anchorItem.norms)}.`);
    if (anchorItem.trap) parts.push(`Типичная ошибка: ${cleanMarkdown(anchorItem.trap)}`);
    if (anchorItem.mnemonic) parts.push(`Мнемоника: ${cleanMarkdown(anchorItem.mnemonic)}.`);
    if (parts.length > 0 && !result.some((d) => d.kind === 'history')) {
      result.push({
        kind: 'history',
        title: 'Практический разбор: эталоны и ловушки по теме',
        content: parts.join(' '),
      });
    }
  }
  for (const d of bank) {
    if (result.length >= 2) break;
    if (!result.some((x) => x.title === d.title)) result.push(d);
  }
  return result.slice(0, 3);
}

function splitModuleIntoSubchapters(mod, quizItems) {
  const rawParts = mod.content.split(/\n(?=##\s+)/);
  const intro = rawParts[0] || '';
  const h2Parts = rawParts.slice(1).map((p) => {
    const firstLine = p.split('\n')[0] || '';
    const title = cleanMarkdown(firstLine.replace(/^##\s+/, ''));
    const words = (p.match(/\S+/g) || []).length;
    return { title, body: p, words };
  });

  const isWrapTitle = (t) =>
    /^(Практика|Главное за 30 секунд|Чеклист|Как думает мастер)/i.test(t.trim());

  let merged = [];
  if (h2Parts.length === 0) {
    merged = [{ title: mod.shortTitle, body: mod.content, words: mod.words }];
  } else {
    for (const s of h2Parts) {
      const prev = merged[merged.length - 1];
      if (prev && (s.words < 150 || (isWrapTitle(s.title) && isWrapTitle(prev.title)))) {
        prev.body = `${prev.body}\n\n${s.body}`;
        prev.words += s.words;
      } else {
        merged.push({ ...s });
      }
    }

    while (merged.length > 2 && isWrapTitle(merged[merged.length - 1].title)) {
      const tail = merged.pop();
      merged[merged.length - 1].body += `\n\n${tail.body}`;
      merged[merged.length - 1].words += tail.words;
    }

    while (merged.length > 6) {
      let minIdx = 0;
      for (let i = 1; i < merged.length - 1; i++) {
        if (merged[i].words < merged[minIdx].words) minIdx = i;
      }
      merged[minIdx].body = `${merged[minIdx].body}\n\n${merged[minIdx + 1].body}`;
      merged[minIdx].words += merged[minIdx + 1].words;
      merged.splice(minIdx + 1, 1);
    }

    if (intro.trim()) {
      merged[0].body = `${intro.trim()}\n\n${merged[0].body}`;
      merged[0].words += (intro.match(/\S+/g) || []).length;
    }
  }

  const usedQuizIds = new Set();
  const usedVisualIds = new Set();
  const usedNumericIds = new Set();
  const usedOrderIds = new Set();
  const conciseByQId = new Map(quizItems.map((it) => [it.id, extractConciseAnswer(it.answer)]));

  return merged.map((ch, idx) => {
    const chTokens = tokenizeText(`${ch.title} ${ch.title} ${ch.body}`);
    const chTitleAndStart = `${ch.title} ${ch.body.slice(0, 260)}`;
    const targetPos = merged.length > 1 ? idx / (merged.length - 1) : 0;

    const candidates = quizItems
      .filter((it) => !usedQuizIds.has(it.id))
      .map((it) => {
        const qTokens = tokenizeText(`${it.question} ${it.answer}`);
        let overlap = 0;
        for (const w of qTokens) if (chTokens.has(w)) overlap++;
        const qPos = quizItems.length > 1 ? (it.number - 1) / (quizItems.length - 1) : 0;
        const posBonus = Math.max(0, 1 - Math.abs(targetPos - qPos)) * 0.6;
        return { it, score: overlap / Math.sqrt(qTokens.size || 1) + posBonus };
      })
      .sort((a, b) => b.score - a.score);

    const firstPick = candidates[0]?.it;
    const secondPick = candidates[1]?.it;
    const pickedIds = new Set([firstPick?.id, secondPick?.id].filter(Boolean));
    pickedIds.forEach((qid) => usedQuizIds.add(qid));

    const questions = [];
    if (firstPick) {
      questions.push(buildSmartMcq(mod.id, idx, firstPick, quizItems, conciseByQId, pickedIds));
    }

    let specialQ = null;

    const matchedNum = CURATED_NUMERIC_CHECKS.find(
      (n) => n.moduleId === mod.id && !usedNumericIds.has(n.id) && n.matchRe.test(chTitleAndStart)
    );
    if (matchedNum) {
      usedNumericIds.add(matchedNum.id);
      specialQ = {
        id: `${mod.id}-ch${idx + 1}-${matchedNum.id}`,
        kind: 'numeric',
        prompt: matchedNum.prompt,
        numericAnswer: matchedNum.numericAnswer,
        numericTolerance: matchedNum.numericTolerance,
        numericUnit: matchedNum.numericUnit,
        formulaHint: matchedNum.formulaHint,
        explanation: matchedNum.explanation,
        anchors: matchedNum.anchors,
      };
    }

    if (!specialQ) {
      const matchedVis = VISUAL_CHALLENGE_MAP.find(
        (v) => v.modules.includes(mod.id) && !usedVisualIds.has(v.id) && v.matchRe.test(chTitleAndStart)
      );
      if (matchedVis) {
        usedVisualIds.add(matchedVis.id);
        specialQ = {
          id: `${mod.id}-ch${idx + 1}-${matchedVis.id}`,
          kind: 'visual',
          prompt: 'Разбери визуальную схему и кликни по точному диагнозу:',
          visualChallengeId: matchedVis.id,
          explanation: 'Сверь разбор ловушек прямо под каждым вариантом на схеме.',
        };
      }
    }

    if (!specialQ) {
      const matchedOrd = CURATED_ORDER_CHECKS.find(
        (o) => o.moduleId === mod.id && !usedOrderIds.has(o.id) && o.matchRe.test(chTitleAndStart)
      );
      if (matchedOrd) {
        usedOrderIds.add(matchedOrd.id);
        specialQ = {
          id: `${mod.id}-ch${idx + 1}-${matchedOrd.id}`,
          kind: 'order',
          prompt: matchedOrd.prompt,
          orderSteps: matchedOrd.steps,
          correctOrder: matchedOrd.correctOrder,
          explanation: matchedOrd.explanation,
        };
      }
    }

    if (specialQ) {
      questions.push(specialQ);
    } else if (secondPick) {
      questions.push(buildSmartMcq(mod.id, idx, secondPick, quizItems, conciseByQId, pickedIds));
    }

    return {
      id: `${mod.id}-ch-${idx + 1}`,
      index: idx + 1,
      title: ch.title,
      content: ch.body.trim(),
      readingMinutes: Math.max(1, Math.round(ch.words / 180)),
      riddle: buildSubchapterRiddle(ch, quizItems, usedQuizIds, idx),
      deepDives: buildSubchapterDeepDives(mod.id, ch, idx, merged.length, quizItems),
      questions,
    };
  });
}

const quizByModuleId = new Map(quizzes.map((q) => [q.moduleId, q.items]));
let totalSubchapters = 0;
let totalSubchapterQuestions = 0;
const formatStats = { mcq: 0, numeric: 0, visual: 0, order: 0 };

for (const mod of modules) {
  mod.workOrder = WORK_ORDERS_BY_MODULE[mod.id];
  const reviewedQuestions = quizByModuleId.get(mod.id) || [];
  mod.editorialReviewed = PRIMARY_REVIEWED_MODULE_IDS.has(mod.id) && reviewedQuestions.length > 0 && reviewedQuestions.every(q => Array.isArray(EDITORIAL_DISTRACTORS[q.id]) && EDITORIAL_DISTRACTORS[q.id].length === 2);
  mod.connections = CONNECTIONS_BY_MODULE[mod.id];
  const subs = splitModuleIntoSubchapters(mod, quizByModuleId.get(mod.id) || []);
  mod.subchapters = subs;
  totalSubchapters += subs.length;
  for (const s of subs) {
    totalSubchapterQuestions += s.questions.length;
    for (const q of s.questions) formatStats[q.kind] = (formatStats[q.kind] || 0) + 1;
  }
}

const clientModules = modules.map(({ file: _file, ...rest }) => rest);
const clientQuizzes = quizzes.map(({ moduleId, items }) => ({
  moduleId,
  items: items.map(({ id, question, answer, norms, mnemonic, trap, hasRichAnchors }) => ({
    id,
    question,
    answer,
    ...(norms ? { norms } : {}),
    ...(mnemonic ? { mnemonic } : {}),
    ...(trap ? { trap } : {}),
    hasRichAnchors,
  })),
}));

// Clean and recreate public/data output directories
fs.rmSync(PUBLIC_DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(PUBLIC_MODULES_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_QUIZZES_DIR, { recursive: true });

// Remove legacy monolithic JSONs from src/data if present
for (const legacyFile of ['courseData.json', 'quizzes.json', 'blindCases.json']) {
  const p = path.join(DATA_DIR, legacyFile);
  if (fs.existsSync(p)) fs.rmSync(p, { force: true });
}

const courseIndex = clientModules.map((m) => ({
  id: m.id,
  order: m.order,
  fullTitle: m.fullTitle,
  shortTitle: m.shortTitle,
  summary: m.summary,
  level: m.level,
  track: m.track,
  readingMinutes: m.readingMinutes,
  imageCount: m.images.length,
  subchapterCount: m.subchapters.length,
  editorialReviewed: m.editorialReviewed,
  subchapterTitles: m.subchapters.map((s) => s.title),
  ...(m.workOrder
    ? {
        workOrderSummary: {
          car: m.workOrder.car,
          rewardRub: m.workOrder.rewardRub,
          rootCause: m.workOrder.rootCause,
        },
      }
    : {}),
}));

const searchIndex = clientModules.map((m) => ({
  id: m.id,
  text: cleanMarkdown(m.content).toLowerCase(),
}));

fs.writeFileSync(
  path.join(PUBLIC_DATA_DIR, 'course-index.json'),
  JSON.stringify(courseIndex),
  'utf8'
);
fs.writeFileSync(
  path.join(PUBLIC_DATA_DIR, 'search-index.json'),
  JSON.stringify(searchIndex),
  'utf8'
);
fs.writeFileSync(
  path.join(PUBLIC_DATA_DIR, 'blind-cases.json'),
  JSON.stringify(blindCases),
  'utf8'
);

for (const m of clientModules) {
  fs.writeFileSync(path.join(PUBLIC_MODULES_DIR, `${m.id}.json`), JSON.stringify(m), 'utf8');
}
for (const q of clientQuizzes) {
  fs.writeFileSync(path.join(PUBLIC_QUIZZES_DIR, `${q.moduleId}.json`), JSON.stringify(q), 'utf8');
}

const indexKb = (fs.statSync(path.join(PUBLIC_DATA_DIR, 'course-index.json')).size / 1024).toFixed(1);
console.log(
  `Synced to public/data: ${modules.length} modules (index=${indexKb} KB, ${totalSubchapters} subchapters, ${totalSubchapterQuestions} checks: mcq=${formatStats.mcq}, numeric=${formatStats.numeric}, visual=${formatStats.visual}, order=${formatStats.order}), ${quizzes.length} quizzes (${totalQuestions} questions, ${totalAnswers} answers, rich anchors: ${richAnchorQuestions}), ${blindCases.length} blind cases, ${svgCount} SVGs.`
);
