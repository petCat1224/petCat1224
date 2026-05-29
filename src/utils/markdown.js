import MarkdownIt from 'markdown-it';

import { isCompleteImageUrl } from './streamMarkdownRepair.js';

function escapeHtml(str) { // 将 HTML 的特殊字符（&, <, >, "）转义为对应的实体字符。这是为了防止 XSS 攻击，确保输出的 HTML 属性是安全的
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const md = new MarkdownIt({
  html: false, // 禁用 HTML 标签，防止用户直接输入 <script> 等恶意代码
  linkify: true,// 自动将纯文本的 URL 转换为可点击的链接
  breaks: true,// 将换行符转换为 <br> 标签，使 Markdown 文本更符合 HTML 标准
});

const defaultImageRule = md.renderer.rules.image;

/**
 * 自定义图片渲染：仅输出完整 URL，流式阶段用占位符代替半截图片。
 */
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const src = token.attrGet('src') || '';
  const alt = token.content || '';

  if (!isCompleteImageUrl(src)) {
    return '<span class="chat-markdown-img-placeholder" aria-hidden="true"></span>';
  }

  if (env?.renderedImages instanceof Set) { // 避免重复渲染相同的图片，提高性能
    if (env.renderedImages.has(src)) {
      return '';
    }
    env.renderedImages.add(src);
  }

  if (defaultImageRule) {
    const html = defaultImageRule(tokens, idx, options, env, self);
    return html.replace(
      '<img ',
      `<img loading="lazy" decoding="async" class="chat-markdown-img" data-md-img="${escapeHtml(src)}" `,
    );
  }

  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" class="chat-markdown-img" data-md-img="${escapeHtml(src)}" />`;
};

/**
 * 将 Markdown 渲染为 HTML。
 * @param {string} source
 * @param {{ renderedImages?: Set<string> }} [env]
 * @returns {string}
 */
export function renderMarkdown(source, env = {}) {
  if (!source?.trim()) return '';
  return md.render(source, env);
}
