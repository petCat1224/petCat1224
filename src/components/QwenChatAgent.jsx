import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Button,
  Empty,
  Flex,
  Input,
  Typography,
  message,
  Modal,
} from 'antd';
import {
  SendOutlined,
  StopOutlined,
  CustomerServiceOutlined,
} from '@ant-design/icons';

import { streamQwenChat } from '../services/chatApi';
import { submitFeedback } from '../services/feedbackApi';
import ChatMessageBubble from './chat/ChatMessageBubble';
import ChatInputToolbar from './chat/ChatInputToolbar';
import FeedbackModal from './chat/FeedbackModal';
import './chat/QwenChat.css';

const { Text } = Typography;
const { TextArea } = Input;

const SCROLL_THRESHOLD = 100;

/**
 * @typedef {{ id: string, role: 'user' | 'assistant', content: string, feedback?: 'like' | 'dislike' | null, stopped?: boolean }} ChatMessage
 */

function createId() {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function QwenChatAgent() {
  const [messages, setMessages] = useState(/** @type {ChatMessage[]} */ ([]));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState(/** @type {string | null} */ (null));
  const [feedbackTarget, setFeedbackTarget] = useState(/** @type {ChatMessage | null} */ (null));

  const listRef = useRef(null);
  const contentRef = useRef(null);
  const abortRef = useRef(/** @type {AbortController | null} */ (null));
  const isUserScrolledUpRef = useRef(false);

  useEffect(() => {
    const el = listRef.current;
    if (!el || isUserScrolledUpRef.current) return;
    el.scrollTo({ top: el.scrollHeight, behavior: streamingMessageId ? 'instant' : 'smooth' });
  }, [messages, loading, streamingMessageId]);

  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isUserScrolledUpRef.current = distanceFromBottom > SCROLL_THRESHOLD;
  }, []);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    let prevHeight = el.scrollHeight;
    const observer = new ResizeObserver(() => {
      const newHeight = el.scrollHeight;
      const delta = newHeight - prevHeight;
      if (delta > 50 && !isUserScrolledUpRef.current && listRef.current) {
        listRef.current.scrollTop += delta;
      }
      prevHeight = newHeight;
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, [streamingMessageId]);

  const runStream = useCallback(async (history, assistantId) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setStreamingMessageId(assistantId);

    try {
      await streamQwenChat(
        history.map((m) => ({ role: m.role, content: m.content })),
        (chunk) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + chunk } : m,
            ),
          );
        },
        controller.signal,
      );
    } catch (err) {
      if (controller.signal.aborted) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, stopped: true } : m,
          ),
        );
        return;
      }
      const errMsg = err instanceof Error ? err.message : '发送失败';
      message.error(errMsg);
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setLoading(false);
      setStreamingMessageId(null);
      abortRef.current = null;
    }
  }, []);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleClear = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setInput('');
    setLoading(false);
    setStreamingMessageId(null);
  }, []);

  const handleSend = useCallback(async () => {
    const question = input.trim();
    if (!question || loading) return;

    isUserScrolledUpRef.current = false;
    const userMsg = { id: createId(), role: 'user', content: question };
    const assistantId = createId();
    const history = [...messages, userMsg];

    setMessages([...history, { id: assistantId, role: 'assistant', content: '' }]);
    setInput('');
    await runStream(history, assistantId);
  }, [input, loading, messages, runStream]);

  const findQuestionFor = useCallback((assistantMsgId) => {
    const idx = messages.findIndex((m) => m.id === assistantMsgId);
    for (let i = idx - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') return messages[i].content;
    }
    return '';
  }, [messages]);

  const handleRegenerate = useCallback(async (assistantMsgId) => {
    if (loading) return;
    const idx = messages.findIndex((m) => m.id === assistantMsgId);
    if (idx < 0) return;

    let userIdx = -1;
    for (let i = idx - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') {
        userIdx = i;
        break;
      }
    }
    if (userIdx < 0) return;

    const history = messages.slice(0, userIdx + 1);
    const newAssistantId = createId();

    setMessages([...history, { id: newAssistantId, role: 'assistant', content: '' }]);
    isUserScrolledUpRef.current = false;
    await runStream(history, newAssistantId);
  }, [loading, messages, runStream]);

  const handleRating = useCallback(async (assistantMsgId, rating) => {
    const msg = messages.find((m) => m.id === assistantMsgId);
    if (!msg) return;

    try {
      const result = await submitFeedback({
        messageId: assistantMsgId,
        question: findQuestionFor(assistantMsgId),
        answer: msg.content,
        rating,
        comment: '',
        attachments: [],
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantMsgId ? { ...m, feedback: rating } : m)),
      );
      message.success(`感谢反馈，获得 ${result.pointsEarned} 积分`);
    } catch (err) {
      message.error(err instanceof Error ? err.message : '反馈失败');
    }
  }, [messages, findQuestionFor]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSkillCenter = () => {
    Modal.info({
      title: '技能中心',
      content: '即将开放：销售话术、竞品分析、报价计算等技能插件，敬请期待。',
    });
  };

  const handleTransferHuman = () => {
    Modal.confirm({
      title: '转人工客服',
      icon: <CustomerServiceOutlined />,
      content: '确认转接人工客服？当前对话记录将同步给客服专员。',
      okText: '确认转接',
      onOk: () => message.success('已为您排队，客服将在 2 分钟内接入'),
    });
  };

  return (
    <Flex vertical style={{ height: '100%' }}>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <div>
          <Text strong style={{ fontSize: 16 }}>通义千问</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 13 }}>
            基于阿里通义千问大模型，支持多轮对话
          </Text>
        </div>
      </Flex>

      <div
        ref={listRef}
        onScroll={handleScroll}
        style={{
          flex: 1,
          overflow: 'auto',
          padding: '16px 0',
          borderTop: '1px solid #f0f0f0',
        }}
      >
        <div ref={contentRef}>
          {messages.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="向通义千问提问，开始对话"
              style={{ marginTop: 80 }}
            />
          ) : (
            <div className="chat-messages-list">
              {messages.map((msg) => (
                <ChatMessageBubble
                  key={msg.id}
                  message={msg}
                  isStreaming={streamingMessageId === msg.id}
                  showActions={
                    msg.role === 'assistant' &&
                    !!msg.content &&
                    streamingMessageId !== msg.id
                  }
                  onRegenerate={() => handleRegenerate(msg.id)}
                  onFeedback={(rating) => handleRating(msg.id, rating)}
                  onOpenFeedback={() => setFeedbackTarget(msg)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {loading && (
        <Button
          className="chat-stop-btn"
          danger
          icon={<StopOutlined />}
          onClick={handleStop}
          style={{ margin: '8px 0' }}
        >
          停止生成
        </Button>
      )}

      <div className="chat-input-area" style={{ marginTop: 8 }}>
        <TextArea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入问题，Enter 发送，Shift+Enter 换行"
          autoSize={{ minRows: 2, maxRows: 6 }}
          disabled={loading}
          variant="borderless"
          style={{ padding: 0 }}
        />
        <ChatInputToolbar
          onSkillCenter={handleSkillCenter}
          onTransferHuman={handleTransferHuman}
          onAttach={() => message.info('请通过答案「反馈」按钮上传补充资料')}
          onClear={handleClear}
          disabled={loading}
        />
      </div>

      <Flex justify="flex-end" style={{ marginTop: 8 }}>
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={handleSend}
          loading={loading}
          disabled={!input.trim()}
        >
          发送
        </Button>
      </Flex>

      {feedbackTarget && (
        <FeedbackModal
          open
          messageId={feedbackTarget.id}
          question={findQuestionFor(feedbackTarget.id)}
          answer={feedbackTarget.content}
          onClose={() => setFeedbackTarget(null)}
          onSubmitted={() => {
            setFeedbackTarget(null);
          }}
        />
      )}
    </Flex>
  );
}
