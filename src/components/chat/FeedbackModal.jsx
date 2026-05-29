import { useState } from 'react';
import {
  Modal,
  Input,
  Upload,
  Button,
  List,
  Progress,
  Image,
  Typography,
  message,
} from 'antd';
import { UploadOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';

import { uploadFileInChunks, isPreviewable } from '../../services/uploadApi';
import { submitFeedback } from '../../services/feedbackApi';
import './QwenChat.css';

const { TextArea } = Input;
const { Text } = Typography;

/**
 * @param {{
 *   open: boolean,
 *   onClose: () => void,
 *   messageId: string,
 *   question: string,
 *   answer: string,
 *   onSubmitted?: (rating: string | null) => void,
 * }} props
 */
export default function FeedbackModal({
  open,
  onClose,
  messageId,
  question,
  answer,
  onSubmitted,
}) {
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState(/** @type {Array<{ file: File, preview?: string, uploaded?: object, progress?: number }>} */ ([]));
  const [submitting, setSubmitting] = useState(false);
  const [previewFile, setPreviewFile] = useState(/** @type {{ name: string, url: string, mimeType: string } | null} */ (null));

  const handleFileSelect = ({ fileList }) => {
    const newFiles = fileList
      .filter((f) => f.originFileObj)
      .map((f) => {
        const file = f.originFileObj;
        const preview = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
        return { file, preview, progress: 0 };
      });
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const removeFile = (index) => {
    setFiles((prev) => {
      const item = prev[index];
      if (item.preview) URL.revokeObjectURL(item.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async () => {
    if (!comment.trim() && files.length === 0) {
      message.warning('请填写反馈内容或上传补充资料');
      return;
    }

    setSubmitting(true);
    try {
      const attachments = [];
      for (let i = 0; i < files.length; i += 1) {
        const item = files[i];
        const uploaded = await uploadFileInChunks(item.file, (pct) => {
          setFiles((prev) => prev.map((f, idx) => (idx === i ? { ...f, progress: pct } : f)));
        });
        attachments.push(uploaded);
      }

      const result = await submitFeedback({
        messageId,
        question,
        answer,
        rating: null,
        comment,
        attachments,
      });

      message.success(`反馈已提交，获得 ${result.pointsEarned} 积分`);
      onSubmitted?.(null);
      setComment('');
      setFiles([]);
      onClose();
    } catch (err) {
      message.error(err instanceof Error ? err.message : '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        title="反馈并补充资料"
        open={open}
        onCancel={onClose}
        onOk={handleSubmit}
        confirmLoading={submitting}
        okText="提交沉淀"
        width={560}
        destroyOnHidden
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          您的反馈将沉淀为 UGC 知识，帮助优化后续回答，上传资料可获得额外积分。
        </Text>

        <TextArea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="描述答案的问题或补充专业知识..."
          rows={4}
          style={{ marginBottom: 12 }}
        />

        <Upload
          multiple
          beforeUpload={() => false}
          onChange={handleFileSelect}
          showUploadList={false}
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.md,.ppt,.pptx"
        >
          <Button icon={<UploadOutlined />}>上传补充资料（支持分片）</Button>
        </Upload>

        {files.length > 0 && (
          <List
            size="small"
            style={{ marginTop: 12 }}
            dataSource={files}
            renderItem={(item, index) => (
              <List.Item
                actions={[
                  isPreviewable(item.file.type) && (
                    <Button
                      key="preview"
                      type="link"
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => setPreviewFile({
                        name: item.file.name,
                        url: item.preview || URL.createObjectURL(item.file),
                        mimeType: item.file.type,
                      })}
                    >
                      预览
                    </Button>
                  ),
                  <Button
                    key="del"
                    type="link"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => removeFile(index)}
                  />,
                ].filter(Boolean)}
              >
                <List.Item.Meta
                  title={item.file.name}
                  description={
                    item.progress !== undefined && item.progress < 100
                      ? <Progress percent={item.progress} size="small" />
                      : `${(item.file.size / 1024).toFixed(1)} KB`
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Modal>

      <Modal
        title={previewFile?.name}
        open={!!previewFile}
        onCancel={() => setPreviewFile(null)}
        footer={null}
        width={640}
      >
        {previewFile && (
          <div className="feedback-file-preview">
            {previewFile.mimeType.startsWith('image/') ? (
              <Image src={previewFile.url} alt={previewFile.name} />
            ) : previewFile.mimeType === 'application/pdf' ? (
              <iframe src={previewFile.url} title={previewFile.name} />
            ) : (
              <Text type="secondary">该格式暂不支持在线预览，提交后可下载查看</Text>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
