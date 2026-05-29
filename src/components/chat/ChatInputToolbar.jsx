import { Button, Tooltip } from 'antd';
import {
  AppstoreOutlined,
  CustomerServiceOutlined,
  PaperClipOutlined,
  ClearOutlined,
} from '@ant-design/icons';

import './QwenChat.css';

/**
 * @param {{
 *   onSkillCenter?: () => void,
 *   onTransferHuman?: () => void,
 *   onAttach?: () => void,
 *   onClear?: () => void,
 *   disabled?: boolean,
 * }} props
 */
export default function ChatInputToolbar({
  onSkillCenter,
  onTransferHuman,
  onAttach,
  onClear,
  disabled,
}) {
  return (
    <div className="chat-input-toolbar">
      <Tooltip title="技能中心">
        <Button
          type="text"
          size="small"
          icon={<AppstoreOutlined />}
          onClick={onSkillCenter}
          disabled={disabled}
        >
          技能中心
        </Button>
      </Tooltip>
      <Tooltip title="转人工客服">
        <Button
          type="text"
          size="small"
          icon={<CustomerServiceOutlined />}
          onClick={onTransferHuman}
          disabled={disabled}
        >
          转人工
        </Button>
      </Tooltip>
      <Tooltip title="上传附件">
        <Button
          type="text"
          size="small"
          icon={<PaperClipOutlined />}
          onClick={onAttach}
          disabled={disabled}
        >
          附件
        </Button>
      </Tooltip>
      <Tooltip title="清空对话">
        <Button
          type="text"
          size="small"
          icon={<ClearOutlined />}
          onClick={onClear}
          disabled={disabled}
        >
          清空
        </Button>
      </Tooltip>
    </div>
  );
}
