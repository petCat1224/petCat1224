import { memo, useMemo, useRef } from 'react';

import { renderMarkdown } from '../utils/markdown';
import {
  prepareStreamingTail,
  splitMarkdownStream,
} from '../utils/streamMarkdownBlocks';
import { extractCompleteImageSrcs } from '../utils/streamMarkdownRepair';

/**
 * 稳定块：内容一旦进入稳定区，HTML 缓存后不再重绘，避免 DOM 抖动。
 */
const StableMarkdownBlock = memo(function StableMarkdownBlock({ source, imageRegistry }) {
  const html = useMemo(() => {
    const env = { renderedImages: imageRegistry };
    extractCompleteImageSrcs(source).forEach((src) => imageRegistry.add(src));
    return renderMarkdown(source, env);
  }, [source, imageRegistry]);

  if (!html) return null;

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
});

/**
 * 流式尾部：每帧容错修复后渲染，图片经过去重与 URL 校验。
 */
const StreamingTailBlock = memo(function StreamingTailBlock({ source, imageRegistry }) {
  const html = useMemo(() => {
    if (!source) return '';
    return renderMarkdown(source, { renderedImages: imageRegistry });
  }, [source, imageRegistry]);

  if (!html) return null;

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
});

/**
 * 流式 Markdown 渲染器：稳定块 + 尾部双区策略，抑制 DOM 抖动与图片重复加载。
 * @param {{ source: string, streaming?: boolean, messageId: string, className?: string }} props
 */
export default function StreamingMarkdown({
  source,
  streaming = false,
  messageId,
  className = '',
}) {
  const imageRegistryRef = useRef(/** @type {Set<string>} */ (new Set()));

  const { stableBlocks, preparedTail, isStreamingMode } = useMemo(() => {
    const registry = imageRegistryRef.current;

    if (!streaming) {
      registry.clear();
      return {
        stableBlocks: [],
        preparedTail: source,
        isStreamingMode: false,
      };
    }

    const split = splitMarkdownStream(source, true);

    split.stableImageSrcs.forEach((src) => registry.add(src));

    const tail = prepareStreamingTail(split.tail, registry);

    return {
      stableBlocks: split.stableBlocks,
      preparedTail: tail,
      isStreamingMode: true,
    };
  }, [source, streaming]);

  const completeHtml = useMemo(() => {
    if (isStreamingMode) return '';
    const registry = imageRegistryRef.current;
    registry.clear();
    return renderMarkdown(source, { renderedImages: registry });
  }, [source, isStreamingMode]);

  if (!source?.trim()) return null;

  if (!isStreamingMode) {
    if (!completeHtml) return null;
    return (
      <div
        className={`chat-markdown ${className}`}
        data-message-id={messageId}
        dangerouslySetInnerHTML={{ __html: completeHtml }}
      />
    );
  }

  return (
    <div className={`chat-markdown ${className}`} data-message-id={messageId}>
      {stableBlocks.map((block, index) => (
        <StableMarkdownBlock
          key={`${messageId}-block-${index}`}
          source={block}
          imageRegistry={imageRegistryRef.current}
        />
      ))}
      <StreamingTailBlock
        source={preparedTail}
        imageRegistry={imageRegistryRef.current}
      />
    </div>
  );
};
