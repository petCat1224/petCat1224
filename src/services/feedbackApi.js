/**
 * 提交答案反馈（UGC 沉淀）。
 * @param {object} payload
 */
export async function submitFeedback(payload) {
  const res = await fetch('/api/ugc/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || '反馈提交失败');
  }
  return res.json();
}

/**
 * 获取答案列表。
 */
export async function fetchAnswers(page = 1, pageSize = 20) {
  const res = await fetch(`/api/ugc/answers?page=${page}&pageSize=${pageSize}`);
  if (!res.ok) throw new Error('获取答案列表失败');
  return res.json();
}

/**
 * 获取积分信息。
 */
export async function fetchPoints() {
  const res = await fetch('/api/ugc/points');
  if (!res.ok) throw new Error('获取积分失败');
  return res.json();
}
