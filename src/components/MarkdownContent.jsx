import StreamingMarkdown from './StreamingMarkdown';
import './MarkdownContent.css';

/**
 * Markdown 渲染入口（支持流式容错）。
 * @param {{
 *   source: string,
 *   streaming?: boolean,
 *   messageId?: string,
 *   className?: string,
 * }} props
 */
export default function MarkdownContent({
  source,
  streaming = false,
  messageId = 'default',
  className = '',
}) {
  return (
    <StreamingMarkdown
      source={source}
      streaming={streaming}
      messageId={messageId}
      className={className}
    />
  );
}
