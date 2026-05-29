/**
 * 配置 SSE 响应头，建立长连接。
 * @param {import('express').Response} res
 */
export function setupSse(res) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
}

/**
 * 向 SSE 连接写入事件。
 * @param {import('express').Response} res
 * @param {string} event - 事件名（chunk / done / error）
 * @param {object} data - 事件数据
 */
export function writeSse(res, event, data) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}
