import dotenv from 'dotenv';

dotenv.config();

/**
 * @param {string} key
 * @returns {string}
 */
function required(key) {
  const value = process.env[key]?.trim();
  if (!value) {
    throw new Error(`缺少环境变量: ${key}，请复制 server/.env.example 为 server/.env 并填写`);
  }
  return value;
}

/** @type {{ port: number, corsOrigin: string, dashscopeApiKey: string, chatModel: string, dashscopeBase: string }} */
const config = {
  port: Number(process.env.PORT) || 3001,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  dashscopeApiKey: process.env.DASHSCOPE_API_KEY?.trim() || '',
  chatModel: process.env.DASHSCOPE_CHAT_MODEL || 'qwen-plus',
  dashscopeBase: 'https://dashscope.aliyuncs.com/api/v1',
};

export function assertConfig() {
  config.dashscopeApiKey = required('DASHSCOPE_API_KEY');
}

export default config;
