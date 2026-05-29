const CHUNK_SIZE = 256 * 1024;

/**
 * 分片上传文件。
 * @param {File} file
 * @param {(percent: number) => void} [onProgress]
 * @returns {Promise<{ id: string, name: string, url: string, mimeType: string }>}
 */
export async function uploadFileInChunks(file, onProgress) {
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

  const initRes = await fetch('/api/upload/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      totalChunks,
    }),
  });

  if (!initRes.ok) throw new Error('初始化上传失败');
  const { uploadId } = await initRes.json();

  for (let i = 0; i < totalChunks; i += 1) {
    const start = i * CHUNK_SIZE;
    const chunk = file.slice(start, start + CHUNK_SIZE);
    const form = new FormData();
    form.append('uploadId', uploadId);
    form.append('chunkIndex', String(i));
    form.append('chunk', chunk, `${file.name}.part${i}`);

    const chunkRes = await fetch('/api/upload/chunk', { method: 'POST', body: form });
    if (!chunkRes.ok) throw new Error(`分片 ${i + 1} 上传失败`);
    onProgress?.(Math.round(((i + 1) / totalChunks) * 100));
  }

  const completeRes = await fetch('/api/upload/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uploadId }),
  });

  if (!completeRes.ok) throw new Error('合并文件失败');
  const { file: uploaded } = await completeRes.json();
  return uploaded;
}

/**
 * 判断是否可在线预览。
 * @param {string} mimeType
 */
export function isPreviewable(mimeType) {
  return (
    mimeType.startsWith('image/') ||
    mimeType === 'application/pdf' ||
    mimeType.startsWith('text/')
  );
}
