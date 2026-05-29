import {
  RobotOutlined,
  BarChartOutlined,
  ShoppingOutlined,
  TrophyOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';

/** @typedef {'active' | 'coming_soon'} AgentStatus */
/** @typedef {'agent' | 'page'} AgentKind */

/**
 * @typedef {Object} AgentDefinition
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {AgentStatus} status
 * @property {AgentKind} kind
 * @property {import('react').ReactNode} [icon]
 */

/** @type {AgentDefinition[]} */
export const AGENTS = [
  {
    id: 'qwen',
    name: '通义千问',
    description: '阿里通义千问大模型，支持多轮对话与知识问答',
    status: 'active',
    kind: 'agent',
    icon: <RobotOutlined />,
  },
  {
    id: 'sales-assistant',
    name: '销售助手',
    description: '基于销售百科知识库的智能问答',
    status: 'coming_soon',
    kind: 'agent',
    icon: <ShoppingOutlined />,
  },
  {
    id: 'report-generator',
    name: '报表生成',
    description: '自动生成销售数据报表与分析摘要',
    status: 'coming_soon',
    kind: 'agent',
    icon: <BarChartOutlined />,
  },
  {
    id: 'points-center',
    name: '积分中心',
    description: '查看积分余额与获取明细',
    status: 'active',
    kind: 'page',
    icon: <TrophyOutlined />,
  },
  {
    id: 'answer-list',
    name: '答案列表',
    description: 'UGC 知识沉淀与反馈资料库',
    status: 'active',
    kind: 'page',
    icon: <UnorderedListOutlined />,
  },
];

/**
 * @param {string} id
 * @returns {AgentDefinition | undefined}
 */
export function getAgentById(id) {
  return AGENTS.find((agent) => agent.id === id);
}
