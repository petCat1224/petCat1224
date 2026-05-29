import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, '../uploads');
const CHUNK_DIR = path.join(UPLOAD_DIR, 'chunks');

/** @type {Map<string, { fileName: string, mimeType: string, totalChunks: number, received: Set<number> }>} */
const sessions = new Map();

export async function initUpload({ fileName, mimeType, totalChunks }) {
  await fs.mkdir(CHUNK_DIR, { recursive: true });
  const uploadId = randomUUID();
  sessions.set(uploadId, {
    fileName,
    mimeType,
    totalChunks,
    received: new Set(),
  });
  return { uploadId };
}

export async function saveChunk(uploadId, chunkIndex, buffer) {
  const session = sessions.get(uploadId);
  if (!session) throw new Error('上传会话不存在');

  const chunkDir = path.join(CHUNK_DIR, uploadId);
  await fs.mkdir(chunkDir, { recursive: true });
  await fs.writeFile(path.join(chunkDir, `${chunkIndex}.part`), buffer);
  session.received.add(chunkIndex);

  return { received: session.received.size, total: session.totalChunks };
}

export async function completeUpload(uploadId) {
  const session = sessions.get(uploadId);
  if (!session) throw new Error('上传会话不存在');

  if (session.received.size !== session.totalChunks) {
    throw new Error(`分片未完整：${session.received.size}/${session.totalChunks}`);
  }

  const chunkDir = path.join(CHUNK_DIR, uploadId);
  await fs.mkdir(UPLOAD_DIR, { recursive: true });

  const fileId = randomUUID();
  const ext = path.extname(session.fileName);
  const storedName = `${fileId}${ext}`;
  const destPath = path.join(UPLOAD_DIR, storedName);

  const buffers = [];
  for (let i = 0; i < session.totalChunks; i += 1) {
    const part = await fs.readFile(path.join(chunkDir, `${i}.part`));
    buffers.push(part);
  }
  await fs.writeFile(destPath, Buffer.concat(buffers));
  await fs.rm(chunkDir, { recursive: true, force: true });
  sessions.delete(uploadId);

  return {
    id: fileId,
    name: session.fileName,
    url: `/api/upload/files/${storedName}`,
    mimeType: session.mimeType,
  };
}

export function getUploadFilePath(storedName) {
  return path.join(UPLOAD_DIR, storedName);
}
