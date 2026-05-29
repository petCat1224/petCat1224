import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../data');
const UGC_FILE = path.join(DATA_DIR, 'ugc.json');

/** @typedef {{ id: string, messageId: string, question: string, answer: string, rating: 'like' | 'dislike' | null, comment: string, attachments: Array<{ id: string, name: string, url: string, mimeType: string }>, points: number, createdAt: string }} UgcRecord */

/** @typedef {{ total: number, history: Array<{ action: string, points: number, at: string }> }} PointsData */

const defaultData = {
  answers: [],
  points: { total: 120, history: [{ action: '注册奖励', points: 120, at: new Date().toISOString() }] },
};

async function ensureDataFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(UGC_FILE);
  } catch {
    await fs.writeFile(UGC_FILE, JSON.stringify(defaultData, null, 2), 'utf8');
  }
}

async function readData() {
  await ensureDataFile();
  const raw = await fs.readFile(UGC_FILE, 'utf8');
  return JSON.parse(raw);
}

async function writeData(data) {
  await fs.writeFile(UGC_FILE, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * @param {Omit<UgcRecord, 'id' | 'createdAt' | 'points'> & { points?: number }} record
 */
export async function addUgcRecord(record) {
  const data = await readData();
  const points = record.points ?? calcFeedbackPoints(record);
  const entry = {
    id: `ugc-${Date.now()}`,
    ...record,
    points,
    createdAt: new Date().toISOString(),
  };
  data.answers.unshift(entry);
  data.points.total += points;
  data.points.history.unshift({
    action: record.rating === 'like' ? '答案点赞' : record.comment ? '补充资料反馈' : '答案点踩',
    points,
    at: entry.createdAt,
  });
  await writeData(data);
  return entry;
}

/**
 * @param {Partial<UgcRecord>} record
 */
function calcFeedbackPoints(record) {
  let pts = 0;
  if (record.rating === 'like') pts += 2;
  if (record.rating === 'dislike' && record.comment) pts += 3;
  if (record.attachments?.length) pts += 5 * record.attachments.length;
  if (record.comment && !record.rating) pts += 3;
  return pts;
}

export async function listAnswers({ page = 1, pageSize = 20 } = {}) {
  const data = await readData();
  const start = (page - 1) * pageSize;
  return {
    total: data.answers.length,
    list: data.answers.slice(start, start + pageSize),
  };
}

export async function getPoints() {
  const data = await readData();
  return data.points;
}
