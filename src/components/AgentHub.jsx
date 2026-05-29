import { useState } from 'react';
import { Layout, Menu, Tag, Typography, Card, Empty } from 'antd';
import { AppstoreOutlined, RobotOutlined } from '@ant-design/icons';

import { AGENTS } from '../agents/config.jsx';
import QwenChatAgent from './QwenChatAgent.jsx';
import PointsCenter from '../pages/PointsCenter.jsx';
import AnswerList from '../pages/AnswerList.jsx';

const { Sider, Content, Header } = Layout;
const { Title, Text } = Typography;

/** @type {Record<string, React.ComponentType>} */
const VIEWS = {
  qwen: QwenChatAgent,
  'points-center': PointsCenter,
  'answer-list': AnswerList,
};

export default function AgentHub() {
  const [activeId, setActiveId] = useState('qwen');
  const activeItem = AGENTS.find((a) => a.id === activeId);
  const ActiveView = VIEWS[activeId];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '0 24px',
          background: '#001529',
        }}
      >
        <AppstoreOutlined style={{ fontSize: 22, color: '#fff', marginRight: 12 }} />
        <Title level={4} style={{ color: '#fff', margin: 0 }}>
          销售百科 · AI Agent 中心
        </Title>
      </Header>

      <Layout>
        <Sider width={260} theme="light" style={{ borderRight: '1px solid #f0f0f0' }}>
          <div style={{ padding: '16px 16px 8px' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Agent / 功能</Text>
          </div>
          <Menu
            mode="inline"
            selectedKeys={[activeId]}
            onClick={({ key }) => setActiveId(key)}
            items={AGENTS.map((agent) => ({
              key: agent.id,
              icon: agent.icon ?? <RobotOutlined />,
              label: (
                <span>
                  {agent.name}
                  {agent.status === 'coming_soon' && (
                    <Tag color="default" style={{ marginLeft: 8, fontSize: 11 }}>即将上线</Tag>
                  )}
                  {agent.kind === 'page' && (
                    <Tag color="processing" style={{ marginLeft: 8, fontSize: 11 }}>页面</Tag>
                  )}
                </span>
              ),
              disabled: agent.status !== 'active',
            }))}
          />
        </Sider>

        <Content style={{ padding: 24, background: '#f5f5f5' }}>
          <Card
            style={{ height: 'calc(100vh - 112px)', display: 'flex', flexDirection: 'column' }}
            styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' } }}
          >
            {ActiveView ? (
              <ActiveView />
            ) : (
              <Empty
                description={
                  <span>
                    <Text strong>{activeItem?.name}</Text>
                    <br />
                    <Text type="secondary">{activeItem?.description}</Text>
                  </span>
                }
                style={{ marginTop: 120 }}
              />
            )}
          </Card>
        </Content>
      </Layout>
    </Layout>
  );
}
