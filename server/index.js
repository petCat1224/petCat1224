import cors from 'cors';
import express from 'express';

import config, { assertConfig } from './config.js';
import agentsRouter from './routes/agents.js';
import ugcRouter from './routes/ugc.js';
import uploadRouter from './routes/upload.js';

assertConfig();

const app = express();

app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  }),
);

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'sales-encyclopedia-bff', time: new Date().toISOString() });
});

app.use('/api/agents', agentsRouter);
app.use('/api/ugc', ugcRouter);
app.use('/api/upload', uploadRouter);

app.use((err, _req, res, _next) => {
  const message = err instanceof Error ? err.message : '服务器错误';
  res.status(500).json({ message });
});

const server = app.listen(config.port, () => {
  console.log(`[sales-encyclopedia-bff] http://localhost:${config.port}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[sales-encyclopedia-bff] 端口 ${config.port} 已被占用。请先结束旧进程：\n` +
        `  Windows: netstat -ano | findstr :${config.port}  然后 taskkill /PID <pid> /F\n` +
        `  或运行: npm run dev:all（会自动释放端口）`,
    );
    process.exit(1);
  }
  throw err;
});
