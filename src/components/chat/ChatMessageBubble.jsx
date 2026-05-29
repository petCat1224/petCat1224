import { Avatar, Spin } from 'antd';
import { RobotOutlined, UserOutlined } from '@ant-design/icons';

import MarkdownContent from '../MarkdownContent';
import MessageActions from './MessageActions';
import './QwenChat.css';

/**
 * @param {{
 *   message: { id: string, role: string, content: string, feedback?: string | null, stopped?: boolean },
 *   isStreaming?: boolean,
 *   showActions?: boolean,
 *   onRegenerate?: () => void,
 *   onFeedback?: (rating: 'like' | 'dislike') => void,
 *   onOpenFeedback?: () => void,
 * }} props
 */
export default function ChatMessageBubble({
  message,
  isStreaming = false,
  showActions = false,
  onRegenerate,
  onFeedback,
  onOpenFeedback,
}) {
  const isUser = message.role === 'user';

  const renderContent = () => {
    if (!message.content) {
      return isStreaming ? <Spin size="small" /> : null;
    }
    if (isUser) {
      return (
        <span style={{ whiteSpace: 'pre-wrap' }}>{message.content}</span>
      );
    }
    return (
      <MarkdownContent
        source={message.content}
        streaming={isStreaming}
        messageId={message.id}
      />
    );
  };

  return (
    <div className={`chat-bubble-wrap chat-bubble-wrap--${isUser ? 'user' : 'assistant'}`}>
      <div className="chat-bubble-avatar">
        <Avatar
          size={28}
          icon={isUser ? <UserOutlined /> : <RobotOutlined />}
          style={{ backgroundColor: isUser ? '#1677ff' : '#722ed1' }}
        />
        <span>{isUser ? '我' : '通义千问'}</span>
        {message.stopped && <span style={{ color: '#faad14' }}>· 已停止</span>}
      </div>

      <div className="chat-bubble-body">
        {renderContent()}
      </div>

      {showActions && !isUser && (
        <MessageActions
          feedback={message.feedback}
          onRegenerate={onRegenerate}
          onLike={() => onFeedback?.('like')}
          onDislike={() => onFeedback?.('dislike')}
          onOpenFeedback={onOpenFeedback}
        />
      )}
    </div>
  );
}
