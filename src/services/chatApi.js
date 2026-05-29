/**
 * 解析 SSE 事件块。
 * @param {string} block - 单个 SSE 事件文本（event + data 行）
 * @returns {{ event: string, data: string } | null}
 */
function parseSseBlock(block) {
  const lines = block.split('\n');
  let event = 'message';
  let data = '';

  for (const line of lines) {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      data = line.slice(5).trim();
    }
  }

  if (!data) return null;
  return { event, data };
}

/**
 * 消费 SSE 长连接流。
 * @param {ReadableStream<Uint8Array>} body
 * @param {{ onChunk: (text: string) => void, onDone?: () => void }} handlers
 * @param {AbortSignal} [signal]
 */
async function consumeSseStream(body, { onChunk, onDone }, signal) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    if (signal?.aborted) {
      reader.cancel();
      return;
    }

    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() ?? '';

    for (const block of blocks) {
      const trimmed = block.trim();
      if (!trimmed || trimmed.startsWith(':')) continue;

      const parsed = parseSseBlock(trimmed);
      if (!parsed) continue;

      const payload = JSON.parse(parsed.data);

      if (parsed.event === 'chunk' && payload.content) {
        onChunk(payload.content);
      }
      if (parsed.event === 'error') {
        throw new Error(payload.message || '问答失败');
      }
      if (parsed.event === 'done') {
        onDone?.();
      }
    }
  }
}

/**
 * 调用 Node 中间层通义千问 SSE 流式问答。
 * @param {Array<{ role: string, content: string }>} messages
 * @param {(text: string) => void} onChunk
 * @param {AbortSignal} [signal]
 */
export async function streamQwenChat(messages, onChunk, signal) {
  const response = await fetch('/api/agents/qwen/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({ messages }),
    signal,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `问答请求失败: ${response.status}`);
  }

  if (!response.body) {
    throw new Error('SSE 响应体不可读');
  }

  await consumeSseStream(response.body, { onChunk }, signal);
}

/**
 * 获取 Agent 列表。
 * @returns {Promise<Array<object>>}
 */
export async function fetchAgents() {
  const response = await fetch('/api/agents');
  if (!response.ok) {
    throw new Error(`获取 Agent 列表失败: ${response.status}`);
  }
  const json = await response.json();
  return json.agents ?? [];
}
