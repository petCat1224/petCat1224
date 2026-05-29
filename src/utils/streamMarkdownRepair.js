/**
 * @typedef {Object} MarkdownValidationResult
 * @property {boolean} valid
 * @property {string[]} errors
 * @property {string} repaired
 */

const FENCE_RE = /^\s*(```+|~~~+)/;

/**
 * 校验图片 URL 是否完整（流式阶段拒绝半截 URL）。
 * @param {string} url
 * @returns {boolean}
 */
export function isCompleteImageUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || /[[\]()<>]/.test(trimmed)) return false;
  return (
    /^(https?:\/\/|\/|\.\/|\.\.\/|data:image\/)/i.test(trimmed) ||
    /\.(png|jpe?g|gif|webp|svg|bmp|ico)(\?[^\s)]*)?$/i.test(trimmed)
  );
}

/**
 * 严格校验 Markdown 源数据结构。
 * @param {unknown} source
 * @returns {MarkdownValidationResult}
 */
export function validateMarkdownStructure(source) {
  const errors = [];

  if (typeof source !== 'string') {
    return { valid: false, errors: ['source 必须是字符串'], repaired: '' };
  }

  if (source.length > 500_000) {
    errors.push('内容超出最大长度限制');
  }

  return {
    valid: errors.length === 0,
    errors,
    repaired: source,
  };
}

/**
 * 剥离末尾未闭合的图片 / 链接语法，避免半截 URL 进入 DOM。
 * @param {string} text
 * @returns {string}
 */
function stripIncompleteTrailingMedia(text) {
  let result = text;

  // 未闭合图片：![alt](url 或 ![alt 或 ![
  result = result.replace(/!\[[^\]]*\]\([^)]*$/s, '');
  result = result.replace(/!\[[^\]]*$/s, '');
  result = result.replace(/!\[[^\]]*\]$/s, '');
  result = result.replace(/!$/s, '');

  // 未闭合链接（排除图片）：[text](url 或 [text
  result = result.replace(/(^|[^!])\[[^\]]*\]\([^)]*$/s, '$1');
  result = result.replace(/(^|[^!])\[[^\]]*$/s, '$1');

  return result;
}

/**
 * 补齐未闭合的代码围栏。
 * @param {string} text
 * @returns {string}
 */
function repairCodeFences(text) {
  const lines = text.split('\n');
  let fenceCount = 0;

  for (const line of lines) {
    if (FENCE_RE.test(line)) fenceCount += 1;
  }

  if (fenceCount % 2 === 1) {
    return `${text}\n\`\`\``;
  }
  return text;
}

/**
 * 在非围栏区域补齐未闭合的行内代码。
 * @param {string} text
 * @returns {string}
 */
function repairInlineCode(text) {
  const segments = text.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g);
  return segments
    .map((segment, index) => {
      if (index % 2 === 1) return segment;
      const ticks = (segment.match(/`/g) || []).length;
      return ticks % 2 === 1 ? `${segment}\`` : segment;
    })
    .join('');
}

/**
 * 在非围栏、非行内代码区域补齐强调标记。
 * @param {string} text
 * @param {string} marker
 * @returns {string}
 */
function repairMarkerOutsideCode(text, marker) {
  const parts = text.split(/(`+[^`]*`+|```[\s\S]*?```)/g);
  return parts
    .map((part) => {
      if (part.startsWith('`')) return part;
      const count = (part.split(marker).length - 1);
      return count % 2 === 1 ? `${part}${marker}` : part;
    })
    .join('');
}

/**
 * 补齐未闭合的强调 / 删除线标记。
 * @param {string} text
 * @returns {string}
 */
function repairEmphasis(text) {
  let result = repairMarkerOutsideCode(text, '**');
  result = repairMarkerOutsideCode(result, '~~');
  result = repairMarkerOutsideCode(result, '*');
  return result;
}

/**
 * 补齐未闭合的 HTML 标签（markdown-it 禁用了 html，但流式文本可能夹带）。
 * @param {string} text
 * @returns {string}
 */
function repairUnclosedHtmlTags(text) {
  const tagStack = [];
  const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  const selfClosing = new Set(['br', 'hr', 'img', 'input', 'meta', 'link']);

  let match;
  while ((match = tagRe.exec(text)) !== null) {
    const full = match[0];
    const name = match[1].toLowerCase();
    if (selfClosing.has(name) || full.endsWith('/>')) continue;
    if (full.startsWith('</')) {
      tagStack.pop();
    } else {
      tagStack.push(name);
    }
  }

  if (tagStack.length === 0) return text;
  return `${text}${tagStack.reverse().map((tag) => `</${tag}>`).join('')}`;
}

/**
 * 流式 Markdown 容错修复：自动闭合未完成的语法，剥离危险尾部片段。
 * @param {string} source
 * @returns {string}
 */
export function repairStreamingMarkdown(source) {
  const { valid, repaired } = validateMarkdownStructure(source);
  if (!valid) return '';

  let text = repaired;
  text = stripIncompleteTrailingMedia(text);
  text = repairCodeFences(text);
  text = repairInlineCode(text);
  text = repairEmphasis(text);
  text = repairUnclosedHtmlTags(text);

  return text;
}

/**
 * 从 Markdown 文本中提取已完整的图片 src。
 * @param {string} markdown
 * @returns {Set<string>}
 */
export function extractCompleteImageSrcs(markdown) {
  const srcs = new Set();
  if (!markdown) return srcs;

  const re = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match;
  while ((match = re.exec(markdown)) !== null) {
    if (isCompleteImageUrl(match[2])) {
      srcs.add(match[2]);
    }
  }
  return srcs;
}

/**
 * 从尾部 Markdown 中移除已在稳定区渲染过的图片，防止重复加载。
 * @param {string} markdown
 * @param {Set<string>} renderedSrcs
 * @returns {string}
 */
export function deduplicateImages(markdown, renderedSrcs) {
  if (!markdown) return '';

  return markdown.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
    (full, alt, src) => {
      if (!isCompleteImageUrl(src)) return '';
      if (renderedSrcs.has(src)) return '';
      renderedSrcs.add(src);
      return full;
    },
  );
}
