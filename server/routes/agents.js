import { Router } from 'express';

import { agents } from '../data/agents.js';
import { streamQwenChat } from '../services/dashscopeClient.js';
import { setupSse, writeSse } from '../utils/stream.js';

const router = Router();

/** GET /api/agents — 获取 Agent 列表 */
router.get('/', (_req, res) => {
  res.json({ agents });
});

/**
 * POST /api/agents/qwen/chat/stream
 * 通义千问流式问答（SSE 长连接）
 *
 * Body: { messages: Array<{ role: 'user' | 'assistant' | 'system', content: string }> }
 */
router.post('/qwen/chat/stream', async (req, res) => {
  const { messages = [] } = req.body ?? {};

  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUser?.content?.trim()) {
    res.status(400).json({ message: 'messages 中需包含有效的 user 消息' });
    return;
  }

  const systemPrompt = {
    role: 'system',
    content:
      '你是通义千问 AI 助手，嵌入在销售百科后台系统中。请用简洁、专业的中文回答用户问题，必要时使用 Markdown 格式。',
  };

  const chatMessages = [
    systemPrompt,
    ...messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role, content: m.content })),
  ];

  setupSse(res);

  try {
    await streamQwenChat(chatMessages, (chunk) => {
      writeSse(res, 'chunk', { content: chunk });
    });
    writeSse(res, 'done', {});
    res.end();
  } catch (error) {
    const message = error instanceof Error ? error.message : '问答失败';
    writeSse(res, 'error', { message });
    res.end();
  }
});

export default router;
