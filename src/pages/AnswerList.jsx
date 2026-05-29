import { useEffect, useState } from 'react';
import {
  Table,
  Typography,
  Tag,
  Button,
  Space,
  message,
  Image,
} from 'antd';
import { LikeOutlined, DislikeOutlined, PaperClipOutlined } from '@ant-design/icons';

import { fetchAnswers } from '../services/feedbackApi';

const { Title, Text } = Typography;

export default function AnswerList() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ total: 0, list: [] });
  const [page, setPage] = useState(1);

  const load = (p = page) => {
    setLoading(true);
    fetchAnswers(p)
      .then(setData)
      .catch((err) => message.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(page);
  }, [page]);

  return (
    <div>
      <Title level={4}>答案列表</Title>
      <Text type="secondary">UGC 知识沉淀库，汇集用户反馈与补充资料</Text>

      <Table
        style={{ marginTop: 16 }}
        rowKey="id"
        loading={loading}
        dataSource={data.list}
        pagination={{
          current: page,
          total: data.total,
          pageSize: 10,
          onChange: setPage,
        }}
        expandable={{
          expandedRowRender: (record) => (
            <div style={{ padding: '8px 0' }}>
              <Text strong>问题：</Text>
              <div style={{ marginBottom: 8 }}>{record.question || '—'}</div>
              <Text strong>答案：</Text>
              <div style={{ whiteSpace: 'pre-wrap', marginBottom: 8 }}>{record.answer}</div>
              {record.comment && (
                <>
                  <Text strong>反馈：</Text>
                  <div style={{ marginBottom: 8 }}>{record.comment}</div>
                </>
              )}
              {record.attachments?.length > 0 && (
                <Space wrap>
                  {record.attachments.map((f) => (
                    f.mimeType?.startsWith('image/') ? (
                      <Image key={f.id} src={f.url} width={80} alt={f.name} />
                    ) : (
                      <Button key={f.id} type="link" href={f.url} target="_blank" icon={<PaperClipOutlined />}>
                        {f.name}
                      </Button>
                    )
                  ))}
                </Space>
              )}
            </div>
          ),
        }}
        columns={[
          {
            title: '评价',
            dataIndex: 'rating',
            width: 80,
            render: (v) => {
              if (v === 'like') return <LikeOutlined style={{ color: '#1677ff' }} />;
              if (v === 'dislike') return <DislikeOutlined style={{ color: '#ff4d4f' }} />;
              return <Tag>反馈</Tag>;
            },
          },
          {
            title: '问题摘要',
            dataIndex: 'question',
            ellipsis: true,
            render: (v) => v || '—',
          },
          {
            title: '资料',
            dataIndex: 'attachments',
            width: 80,
            render: (arr) => (arr?.length ? <Tag icon={<PaperClipOutlined />}>{arr.length}</Tag> : '—'),
          },
          {
            title: '积分',
            dataIndex: 'points',
            width: 80,
            render: (v) => <Tag color="green">+{v}</Tag>,
          },
          {
            title: '时间',
            dataIndex: 'createdAt',
            width: 180,
            render: (v) => new Date(v).toLocaleString(),
          },
        ]}
      />
    </div>
  );
}
