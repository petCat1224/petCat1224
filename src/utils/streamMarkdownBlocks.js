import {
  deduplicateImages,
  extractCompleteImageSrcs,
  repairStreamingMarkdown,
} from './streamMarkdownRepair.js';

const FENCE_RE = /^\s*(```|~~~)/;

/**
 * @typedef {Object} StreamMarkdownSplit
 * @property {string[]} stableBlocks - 已稳定的完整块（流式过程中不再重绘）
 * @property {string} tail - 正在输出的尾部（每帧可更新）
 * @property {Set<string>} stableImageSrcs - 稳定区已渲染图片 src
 */

/**
 * 在代码围栏外查找最后一个「块级边界」（连续空行）。
 * @param {string} text
 * @returns {number} 尾部起始索引，-1 表示尚无稳定边界
 */
function findLastStableBoundary(text) {
  const lines = text.split('\n');
  let inFence = false;
  let charPos = 0;
  let lastBoundary = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (FENCE_RE.test(line)) {
      inFence = !inFence;
    }

    if (!inFence && line === '' && i > 0 && lines[i - 1].trim() !== '') {
      lastBoundary = charPos + 1;
    }

    charPos += line.length + 1;
  }

  return lastBoundary;
}

/**
 * 将流式 Markdown 拆分为稳定块 + 尾部，减少 DOM 抖动。
 * @param {string} source
 * @param {boolean} streaming
 * @returns {StreamMarkdownSplit}
 */
export function splitMarkdownStream(source, streaming) {
  if (!source?.trim()) {
    return { stableBlocks: [], tail: '', stableImageSrcs: new Set() };
  }

  if (!streaming) {
    return {
      stableBlocks: [source],
      tail: '',
      stableImageSrcs: extractCompleteImageSrcs(source),
    };
  }

  const boundary = findLastStableBoundary(source);
  if (boundary <= 0) {
    return {
      stableBlocks: [],
      tail: source,
      stableImageSrcs: new Set(),
    };
  }

  const stablePart = source.slice(0, boundary).trimEnd();
  const tail = source.slice(boundary).trimStart();
  const stableBlocks = stablePart ? stablePart.split(/\n{2,}/).filter((b) => b.trim()) : [];
  const stableImageSrcs = extractCompleteImageSrcs(stablePart);

  return { stableBlocks, tail, stableImageSrcs };
}

/**
 * 准备流式尾部渲染文本：去重图片 + 容错修复。
 * @param {string} tail
 * @param {Set<string>} renderedImageSrcs - 会被原地修改
 * @returns {string}
 */
export function prepareStreamingTail(tail, renderedImageSrcs) {
  if (!tail) return '';
  const deduped = deduplicateImages(tail, renderedImageSrcs);
  return repairStreamingMarkdown(deduped);
}
