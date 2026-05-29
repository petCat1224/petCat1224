import { useEffect, useState } from 'react';
import {
  Card,
  Statistic,
  Table,
  Typography,
  Tag,
  Spin,
  message,
} from 'antd';
import { TrophyOutlined, RiseOutlined } from '@ant-design/icons';

import { fetchPoints } from '../services/feedbackApi';

const { Title, Text } = Typography;

export default function PointsCenter() {
  const [loading, setLoading] = useState(true);
  const [points, setPoints] = useState(/** @type {{ total: number, history: Array<object> }} */ ({ total: 0, history: [] }));

  useEffect(() => {
    fetchPoints()
      .then(setPoints)
      .catch((err) => message.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spin style={{ display: 'block', margin: '80px auto' }} />;

  return (
    <div>
      <Title level={4}>积分中心</Title>
      <Text type="secondary">参与答案反馈、补充 UGC 资料可获得积分奖励</Text>

      <Card style={{ marginTop: 16, maxWidth: 320 }}>
        <Statistic
          title="当前积分"
          value={points.total}
          prefix={<TrophyOutlined style={{ color: '#faad14' }} />}
          suffix="分"
        />
      </Card>

      <Card title="积分规则" style={{ marginTop: 16 }} size="small">
        <ul style={{ paddingLeft: 20, margin: 0, lineHeight: 2 }}>
          <li>点赞有帮助的答案：<Tag color="blue">+2</Tag></li>
          <li>点踩并补充说明：<Tag color="blue">+3</Tag></li>
          <li>上传补充资料（每个文件）：<Tag color="green">+5</Tag></li>
        </ul>
      </Card>

      <Card title="积分明细" style={{ marginTop: 16 }}>
        <Table
          rowKey={(r, i) => `${r.at}-${i}`}
          dataSource={points.history}
          pagination={{ pageSize: 10 }}
          columns={[
            {
              title: '行为',
              dataIndex: 'action',
              render: (v) => (
                <span>
                  <RiseOutlined style={{ color: '#52c41a', marginRight: 6 }} />
                  {v}
                </span>
              ),
            },
            {
              title: '积分',
              dataIndex: 'points',
              width: 100,
              render: (v) => <Tag color="green">+{v}</Tag>,
            },
            {
              title: '时间',
              dataIndex: 'at',
              width: 200,
              render: (v) => new Date(v).toLocaleString(),
            },
          ]}
        />
      </Card>
    </div>
  );
}
