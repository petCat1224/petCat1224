import { Router } from 'express';

import { addUgcRecord, getPoints, listAnswers } from '../services/ugcStore.js';

const router = Router();

/** POST /api/ugc/feedback — 提交答案反馈 / UGC 沉淀 */
router.post('/feedback', async (req, res) => {
  const { messageId, question, answer, rating, comment, attachments = [] } = req.body ?? {};

  if (!messageId || !answer) {
    res.status(400).json({ message: 'messageId 与 answer 必填' });
    return;
  }

  const record = await addUgcRecord({
    messageId,
    question: question || '',
    answer,
    rating: rating || null,
    comment: comment || '',
    attachments,
  });

  res.json({ record, pointsEarned: record.points });
});

/** GET /api/ugc/answers */
router.get('/answers', async (req, res) => {
  const page = Number(req.query.page) || 1;
  const pageSize = Number(req.query.pageSize) || 20;
  const result = await listAnswers({ page, pageSize });
  res.json(result);
});

/** GET /api/ugc/points */
router.get('/points', async (_req, res) => {
  const points = await getPoints();
  res.json(points);
});

export default router;
