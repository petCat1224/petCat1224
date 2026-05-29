import { Button, Tooltip } from 'antd';
import {
  LikeOutlined,
  DislikeOutlined,
  LikeFilled,
  DislikeFilled,
  ReloadOutlined,
  EditOutlined,
} from '@ant-design/icons';

import './QwenChat.css';

/**
 * @param {{
 *   feedback?: string | null,
 *   onRegenerate?: () => void,
 *   onLike?: () => void,
 *   onDislike?: () => void,
 *   onOpenFeedback?: () => void,
 * }} props
 */
export default function MessageActions({
  feedback,
  onRegenerate,
  onLike,
  onDislike,
  onOpenFeedback,
}) {
  return (
    <div className="chat-message-actions">
      <Tooltip title="重新生成">
        <Button type="text" size="small" icon={<ReloadOutlined />} onClick={onRegenerate}>
          重新生成
        </Button>
      </Tooltip>
      <Tooltip title="有帮助">
        <Button
          type="text"
          size="small"
          icon={feedback === 'like' ? <LikeFilled style={{ color: '#1677ff' }} /> : <LikeOutlined />}
          onClick={onLike}
        />
      </Tooltip>
      <Tooltip title="没帮助">
        <Button
          type="text"
          size="small"
          icon={feedback === 'dislike' ? <DislikeFilled style={{ color: '#ff4d4f' }} /> : <DislikeOutlined />}
          onClick={onDislike}
        />
      </Tooltip>
      <Tooltip title="反馈并补充资料">
        <Button type="text" size="small" icon={<EditOutlined />} onClick={onOpenFeedback}>
          反馈
        </Button>
      </Tooltip>
    </div>
  );
}
