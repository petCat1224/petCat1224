/** 服务端 Agent 注册表（与前端 agents/config.js 保持同步） */
export const agents = [
  {
    id: 'qwen',
    name: '通义千问',
    description: '阿里通义千问大模型，支持多轮对话与知识问答',
    status: 'active',
    model: 'qwen-plus',
  },
  {
    id: 'sales-assistant',
    name: '销售助手',
    description: '基于销售百科知识库的智能问答（即将上线）',
    status: 'active',
  },
  {
    id: 'report-generator',
    name: '报表生成',
    description: '自动生成销售数据报表与分析摘要（即将上线）',
    status: 'active',
  },
];
