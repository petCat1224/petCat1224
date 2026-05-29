import { Router } from 'express';
import multer from 'multer';

import {
  completeUpload,
  getUploadFilePath,
  initUpload,
  saveChunk,
} from '../services/uploadStore.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

/** POST /api/upload/init */
router.post('/init', async (req, res) => {
  const { fileName, mimeType, totalChunks } = req.body ?? {};
  if (!fileName || !totalChunks) {
    res.status(400).json({ message: 'fileName 与 totalChunks 必填' });
    return;
  }
  const result = await initUpload({ fileName, mimeType: mimeType || 'application/octet-stream', totalChunks });
  res.json(result);
});

/** POST /api/upload/chunk */
router.post('/chunk', upload.single('chunk'), async (req, res) => {
  const { uploadId, chunkIndex } = req.body ?? {};
  if (!uploadId || chunkIndex === undefined || !req.file) {
    res.status(400).json({ message: 'uploadId、chunkIndex、chunk 文件必填' });
    return;
  }
  const progress = await saveChunk(uploadId, Number(chunkIndex), req.file.buffer);
  res.json(progress);
});

/** POST /api/upload/complete */
router.post('/complete', async (req, res) => {
  const { uploadId } = req.body ?? {};
  if (!uploadId) {
    res.status(400).json({ message: 'uploadId 必填' });
    return;
  }
  const file = await completeUpload(uploadId);
  res.json({ file });
});

/** GET /api/upload/files/:name */
router.get('/files/:name', async (req, res) => {
  try {
    const filePath = getUploadFilePath(req.params.name);
    res.sendFile(filePath);
  } catch {
    res.status(404).json({ message: '文件不存在' });
  }
});

export default router;
