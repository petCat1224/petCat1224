import config from '../config.js';

/**
 * @param {Record<string, string>} [extra]
 */
function authHeaders(extra = {}) {
  return {
    Authorization: `Bearer ${config.dashscopeApiKey}`,
    ...extra,
  };
}

/**
 * 调用通义千问流式对话。
 * @param {Array<{ role: string, content: string }>} messages
 * @param {(chunk: string) => void} onChunk
 * @returns {Promise<string>}
 */
export async function streamQwenChat(messages, onChunk) {
  const response = await fetch(`${config.dashscopeBase}/services/aigc/text-generation/generation`, {
    method: 'POST',
    headers: authHeaders({
      'Content-Type': 'application/json',
      'X-DashScope-SSE': 'enable',
    }),
    body: JSON.stringify({
      model: config.chatModel,
      input: { messages },
      parameters: {
        incremental_output: true,
        result_format: 'message',
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`千问请求失败: ${response.status} ${text}`);
  }

  if (!response.body) {
    throw new Error('千问响应体不可读');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n');
    buffer = parts.pop() ?? '';

    parts.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) return;

      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') return;

      try {
        const json = JSON.parse(payload);
        const chunk =
          json?.output?.choices?.[0]?.message?.content ??
          json?.output?.text ??
          '';
        if (chunk) {
          fullText += chunk;
          onChunk(chunk);
        }
      } catch {
        // 忽略非 JSON 行
      }
    });
  }

  return fullText;
}
