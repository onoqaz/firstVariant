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
  const level3 = new Set(['25', '26', '27', '28', '29', '30', '31', '32', '33', '34']);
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

const moduleImagesById = new Map(modules.map((m) => [m.id, m.images]));

const IMAGE_KEYWORD_HINTS = [
  { re: /(ом|закон ома|мощност|ватт|сечени|сопротивлен|токоогранич|резистор)/i, fileRe: /ohm|power/i },
  { re: /(voltage drop|падени|масс|стартер|лонджерон|фары|плюсов)/i, fileRe: /voltage_drop|ground|starter/i },
  { re: /(pull-up|подтяжк|делител|дтож|термистор|опорн|5\.00?\s*в|5\s*в)/i, fileRe: /divider|pullup/i },
  { re: /(low-side|high-side|h-мост|h-bridge|форсунк|дроссел|транзистор|эдс|самоиндукц)/i, fileRe: /high_low|hbridge|etc_hbridge/i },
  { re: /(шим|pwm|скважност|duty|осциллограф|аналогов|ацп|цифров)/i, fileRe: /pwm|duty|scope|waveform/i },
  { re: /(реле|предохранител|жучок|85|86|30|87|диод|скрут|термоусад|обжим)/i, fileRe: /relay|fuse|oversized/i },
  { re: /(нрц|ocv|soc|нагрузочн|ареометр|сульфат|agm|efb)/i, fileRe: /ocv|soc|load_test/i },
  { re: /(генератор|диодн|мост|пульсац|регулятор|возбужден|14\.2|14\.4)/i, fileRe: /alternator|ripple/i },
  { re: /(24\s*в|камаз|груз|перемычк|баланс|плеч)/i, fileRe: /24v|truck/i },
  { re: /(утечк|милливольт|мв|сон|спящ|паразитн)/i, fileRe: /leak|parasitic/i },
  { re: /(dis|cop|катуш|свеч|зазор|искр|пробо|горен|затухан|накоплен|dwell|детонац|уоз)/i, fileRe: /dis|cop|ignition|timing_advance/i },
  { re: /(mpi|gdi|fsi|tsi|нагар|впускн.*клапан)/i, fileRe: /mpi_vs_gdi/i },
  { re: /(stft|ltft|коррекц|p0171|p0172|подсос|стехиометр|open loop|closed loop)/i, fileRe: /fuel_trim/i },
  { re: /(evap|адсорбер|азс|пары|продувк|purge)/i, fileRe: /evap/i },
  { re: /(common rail|тнвд|zme|imv|frp|бар|обратк|шприц|пьезо|мегаомметр|ima|c2i)/i, fileRe: /common_rail|leakback|piezo/i },
  { re: /(pcv|вкг|egr|егр|мембран|картерн)/i, fileRe: /pcv|egr/i },
  { re: /(дпкв|дпрв|ckp|cmp|синхронизац|индуктив|холл)/i, fileRe: /ckp_cmp|sync/i },
  { re: /(maf|map|дмрв|дад|tps|дпдз)/i, fileRe: /maf_map_tps/i },
  { re: /(лямбд|кислород|широкополос|afr|уоз|катализат|p0420)/i, fileRe: /lambda/i },
  { re: /(can|терминатор|60\s*ом|120\s*ом|recessive|dominant|lin)/i, fileRe: /can|lin/i },
  { re: /(obd|dlc|распиновк|k-line|pin\s*16)/i, fileRe: /obd/i },
  { re: /(компресс|relative compression|прокрут)/i, fileRe: /compression/i },
  { re: /(шестишаг|6 шагов|половин|half-split|плавающ|алгоритм)/i, fileRe: /six_step|algo|intermittent|rule_of_three/i },
  { re: /(пин|разъём|болт массы|под краск|волосок|перепут)/i, fileRe: /pushed_out|painted_ground|rotten_wire|can_swap/i },
  { re: /(пульсац.*ток|current ripple|расчёск|ламел.*провал|8-й|обрыв.*секц)/i, fileRe: /current_ripple/i },
  { re: /(bldc|бесщёточ|3-фаз|u–v–w|шагов|рхх|биполярн|катушк.*a|изоляц.*корпус)/i, fileRe: /bldc_and_stepper/i },
  { re: /(медно-графит|болгарк|продорож|термопредохранител|ёжик|mosfet|втулк.*wd-40|608-2rs|браковк)/i, fileRe: /brush_commutator/i },
  { re: /(щётк|коллектор|якор|магнит|втулк|червяч|редуктор|3-щёточ)/i, fileRe: /pmdc_cutaway|brush_commutator/i },
  { re: /(противо-эдс|back-emf|классифик|lin-заслонк|карта электродвигател)/i, fileRe: /car_motors_map|motor_diag_flowchart/i },
];

function matchBestModuleImage(moduleId, question, answer, explicitImagePath) {
  const imgs = moduleImagesById.get(moduleId) || [];
  if (explicitImagePath) {
    const cleanRel = explicitImagePath.replace(/^`+|`+$/g, '').trim();
    const expectedSrc = cleanRel.startsWith('/course-images/')
      ? cleanRel
      : `/${cleanRel.replace(/^images\//, 'course-images/')}`;
    const found = imgs.find((im) => im.src === expectedSrc);
    if (found) return found;
    return { alt: `Схема к модулю ${moduleId}`, src: expectedSrc };
  }
  if (imgs.length === 0) return undefined;

  const haystack = `${question} ${answer}`.toLowerCase();
  let bestImg = imgs[0];
  let bestScore = -1;

  for (const img of imgs) {
    let score = 0;
    const altTokens = img.alt
      .toLowerCase()
      .split(/[^a-zа-яё0-9-]+/i)
      .filter((t) => t.length >= 3);
    for (const tok of altTokens) {
      if (haystack.includes(tok)) score += 2;
    }
    const fileTokens = img.src
      .toLowerCase()
      .replace(/^.*\//, '')
      .replace(/\.svg$/, '')
      .split(/[_-]+/)
      .filter((t) => t.length >= 3 && !/^fig\d*$/.test(t));
    for (const tok of fileTokens) {
      if (haystack.includes(tok)) score += 2;
    }
    for (const rule of IMAGE_KEYWORD_HINTS) {
      if (rule.re.test(haystack) && rule.fileRe.test(img.src)) {
        score += 5;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestImg = img;
    }
  }

  return bestScore > 0 ? bestImg : undefined;
}

function extractNormsFromText(text) {
  if (!text) return [];
  const matches = new Set();
  const patterns = [
    /[<>≤≥±~]?\s*\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?\s*(?:мВ|мА|мкс|мс|кГц|Гц|кОм|МОм|Ом|бар|кПа|мм²|Вт|А|В|°C|%|об\/мин)/g,
    /\b[PCBU][0123]\d{3}\b/g,
  ];
  for (const re of patterns) {
    const found = text.match(re) || [];
    for (const item of found) {
      const cleaned = item.replace(/\s+/g, ' ').trim();
      if (cleaned.length >= 2 && cleaned.length <= 24) {
        matches.add(cleaned);
      }
      if (matches.size >= 5) break;
    }
    if (matches.size >= 5) break;
  }
  return [...matches];
}

function buildFallbackHint(question, image) {
  const q = question.toLowerCase();
  if (/voltage drop|падени|масс|стартер|фара|окисл/.test(q)) {
    return 'Подсказка: по закону Ома U = I × R потеря напряжения видна только при включённой нагрузке (когда течёт рабочий ток). Проверь, где именно теряются вольты — на плюсе или на массе.';
  }
  if (/stft|ltft|p0171|p0172|подсос|смесь/.test(q)) {
    return 'Подсказка: сравни коррекции на холостом ходу (максимальное разрежение) и на 3000 об/мин под расходом воздуха — поведение на оборотах сразу отсекает подсос от топливоподачи.';
  }
  if (/can|lin|шина|терминатор|60\s*ом|120\s*ом/.test(q)) {
    return 'Подсказка: вспомни симметрию CAN-H / CAN-L относительно опорных 2.5 В и правило двух параллельных терминаторов по 120 Ом на обесточенной шине.';
  }
  if (/common rail|форсун|давлен|тнвд|дозатор|обратк/.test(q)) {
    return 'Подсказка: при прокрутке ЭБУ ждёт минимальный порог давления в рампе (200–250 бар), а любая утечка в обратку или открытый слив валит всю рампу.';
  }
  if (/pull-up|опорн|делител|дтож|датчик/.test(q)) {
    return 'Подсказка: мысленно отключи фишку датчика — на проводе должно остаться опорное напряжение подтяжки от ЭБУ, если провод не замкнут на массу и не оборван.';
  }
  if (/реле|предохранител|диод|85|86|30|87|h-мост|low-side/.test(q)) {
    return 'Подсказка: отдели силовую цепь (30–87) от управляющей (85–86) и проверь, с какой стороны нагрузка подключается к плюсу или к массе.';
  }
  if (image) {
    return `Подсказка: открой схему-подсказку «${image.alt}» и проследи цепочку от источника до потребителя / ЭБУ.`;
  }
  return 'Подсказка: назови ключевой замер (напряжение под нагрузкой, ток или осциллограмму) и допустимый порог нормы для этого узла.';
}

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
let withSvgQuestions = 0;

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
  let currentAnswerNum = null;
  for (const line of answersPart.split('\n')) {
    const aMatch = line.match(/^-\s+\*\*Вопрос\s+(\d+):\*\*\s*(.+)$/);
    if (aMatch) {
      currentAnswerNum = Number(aMatch[1]);
      answers[currentAnswerNum] = {
        text: aMatch[2].trim(),
        hint: undefined,
        norms: undefined,
        mnemonic: undefined,
        trap: undefined,
        contrast: undefined,
        imagePath: undefined,
      };
      continue;
    }

    if (currentAnswerNum !== null) {
      const subMatch = line.match(/^\s{2,}-\s+(.+)$/);
      if (subMatch) {
        const subText = subMatch[1].trim();
        const entry = answers[currentAnswerNum];
        const hintM = subText.match(/^💡\s*\*\*Подсказка:\*\*\s*(.+)$/i);
        const normsM = subText.match(/^📏\s*\*\*(?:Цифра-эталон|Цифры):\*\*\s*(.+)$/i);
        const memM = subText.match(/^🧠\s*\*\*(?:Якорь памяти|Якорь):\*\*\s*(.+)$/i);
        const trapM = subText.match(/^⚠️?\s*\*\*(?:Ловушка новичка|Ловушка):\*\*\s*(.+)$/i);
        const contrastM = subText.match(/^⚖️?\s*\*\*Контраст:\*\*\s*(.+)$/i);
        const imgM = subText.match(/^🖼️?\s*\*\*Схема:\*\*\s*(.+)$/i);

        if (hintM) entry.hint = hintM[1].trim();
        else if (normsM) entry.norms = normsM[1].trim();
        else if (memM) entry.mnemonic = memM[1].trim();
        else if (trapM) entry.trap = trapM[1].trim();
        else if (contrastM) {
          const parts = contrastM[1].split('|').map((s) => s.trim());
          if (parts.length >= 2) {
            entry.contrast = { left: parts[0], right: parts.slice(1).join(' | ') };
          }
        } else if (imgM) {
          entry.imagePath = imgM[1].trim();
        }
      }
    }
  }

  const modImgs = moduleImagesById.get(id) || [];

  const items = questions.map((q) => {
    const ansObj = answers[q.number];
    const answerText = ansObj?.text || 'Ответ в процессе уточнения.';
    let matchedImage = matchBestModuleImage(id, q.text, answerText, ansObj?.imagePath);
    if (!matchedImage && modImgs.length > 0) {
      matchedImage = modImgs[(q.number - 1) % modImgs.length];
    }
    const extractedNorms = extractNormsFromText(ansObj?.norms || answerText);
    const hasRichAnchors = Boolean(ansObj?.norms || ansObj?.mnemonic || ansObj?.trap || ansObj?.contrast);
    const hint = ansObj?.hint || buildFallbackHint(q.text, matchedImage);
    const formatTag = detectFormatTag(q.text, q.isPractical, Boolean(ansObj?.contrast));

    if (hasRichAnchors) richAnchorQuestions++;
    if (matchedImage) withSvgQuestions++;

    return {
      id: `${id}-q${q.number}`,
      number: q.number,
      question: q.text,
      answer: answerText,
      isPractical: q.isPractical,
      formatTag,
      hint,
      ...(ansObj?.norms ? { norms: ansObj.norms } : {}),
      ...(ansObj?.mnemonic ? { mnemonic: ansObj.mnemonic } : {}),
      ...(ansObj?.trap ? { trap: ansObj.trap } : {}),
      ...(ansObj?.contrast ? { contrast: ansObj.contrast } : {}),
      extractedNorms,
      ...(matchedImage ? { image: matchedImage } : {}),
      hasRichAnchors,
    };
  });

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
  `Synced: ${modules.length} modules, ${quizzes.length} quizzes (${totalQuestions} questions, ${totalAnswers} answers, rich anchors: ${richAnchorQuestions}, with SVG: ${withSvgQuestions}), ${blindCases.length} blind cases, ${svgCount} SVGs.`
);
