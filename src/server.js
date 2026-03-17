// Express API Server for Code Complexity Physics Simulator
// 提供 HTTP API 服务，允许程序化调用分析功能

import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { JavaScriptAnalyzer } from './analyzers/javascript.js';
import { TypeScriptAnalyzer } from './analyzers/typescript.js';
import { PythonAnalyzer } from './analyzers/python.js';
import { SimpleGraphAnalyzer } from './analyzers/simple-graph.js';
import { GraphMapper } from './visualizers/physics/mapper.js';
import { scanFiles } from './utils/fs.js';
import { createHistoryViewHTML, HistoryAnalyzer } from './history.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = join(__dirname, '..', 'public');

// 存储历史分析结果（内存存储，用于 /analyze/:id 端点）
const analysisResults = new Map();
let nextResultId = 1;

/**
 * 获取分析器类
 * @param {string} lang - 语言类型: js, ts, py
 * @returns {class} 分析器类
 */
function getAnalyzerClass(lang) {
  switch (lang) {
    case 'ts':
    case 'typescript':
      return TypeScriptAnalyzer;
    case 'py':
    case 'python':
      return PythonAnalyzer;
    case 'fast':
      return SimpleGraphAnalyzer;
    case 'js':
    default:
      return JavaScriptAnalyzer;
  }
}

/**
 * 分析项目路径
 * @param {string} path - 项目路径
 * @param {Object} options - 分析选项
 * @returns {Promise<Object>} 分析结果
 */
async function analyzePath(path, options = {}) {
  const AnalyzerClass = getAnalyzerClass(options.lang || 'js');
  const analyzer = new AnalyzerClass({ baseDir: path });

  // 根据语言选择文件扩展名
  let extensions;
  if (options.lang === 'py') {
    extensions = ['.py'];
  } else if (options.lang === 'ts') {
    extensions = ['.ts', '.tsx'];
  } else if (options.lang === 'js') {
    extensions = ['.js', '.jsx', '.mjs', '.cjs'];
  } else {
    extensions = ['.py', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
  }

  // 扫描文件
  const allFiles = await scanFiles(path, extensions);

  // 根据语言过滤文件
  let files = [];
  if (AnalyzerClass === PythonAnalyzer) {
    files = allFiles.filter(f => f.endsWith('.py'));
  } else if (AnalyzerClass === TypeScriptAnalyzer) {
    files = allFiles.filter(f => f.endsWith('.ts') || f.endsWith('.tsx'));
  } else {
    files = allFiles.filter(f => f.endsWith('.js') || f.endsWith('.jsx') || f.endsWith('.mjs') || f.endsWith('.cjs'));
  }

  // 执行分析
  const result = await analyzer.analyze(files);

  // 构建元数据
  result.metadata = {
    analyzer: AnalyzerClass.name.replace('Analyzer', ''),
    timestamp: new Date().toISOString(),
    fileCount: files.length,
    path: path,
  };

  return result;
}

/**
 * 创建 Express 应用
 * @param {Object} options - 服务器选项
 * @returns {express.Application} Express 应用
 */
export function createApp(options = {}) {
  const app = express();

  // 中间件：解析 JSON 请求体
  app.use(express.json({ limit: '10mb' }));

  // 中间件：解析 URL 编码的请求体
  app.use(express.urlencoded({ extended: true }));

  // CORS 支持
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      return res.end();
    }
    next();
  });

  //Health check endpoint
  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'code-complexity-physics-api',
    });
  });

  // 根目录：服务静态文件或返回 API 信息
  app.get('/', (req, res) => {
    res.json({
      message: 'Code Complexity Physics API',
      version: '0.1.0',
      endpoints: {
        health: '/health',
        analyze: 'POST /analyze',
        analyzeById: 'GET /analyze/:id',
       历史: 'GET /history/commits',
        historyAnalyze: 'GET /history/analyze',
        historyTrend: 'GET /history/trend',
        historyView: 'GET /history-view',
      },
    });
  });

  // POST /analyze - 接收项目路径返回分析结果
  app.post('/analyze', async (req, res) => {
    try {
      const { path: analysisPath, lang = 'auto', mode = 'full', cache = true } = req.body || {};

      if (!analysisPath) {
        return res.status(400).json({
          success: false,
          error: 'Missing required field: path',
          timestamp: new Date().toISOString(),
        });
      }

      console.log(`Analyzing path: ${analysisPath}`);

      // 执行分析
      const result = await analyzePath(analysisPath, { lang, mode });

      // 如果需要缓存结果
      let resultId = null;
      if (cache) {
        resultId = `result-${nextResultId++}`;
        analysisResults.set(resultId, result);
      }

      // 构建响应
      const graphMapper = new GraphMapper();
      const graphData = graphMapper.map(result);

      const response = {
        success: true,
        id: resultId,
        data: result,
        graph: graphData,
        path: analysisPath,
        timestamp: new Date().toISOString(),
      };

      res.json(response);
    } catch (error) {
      console.error('API /analyze Error:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        stack: process.env.NODE_ENV === 'production' ? undefined : error.stack,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // GET /analyze/:id - 查询历史分析
  app.get('/analyze/:id', (req, res) => {
    const { id } = req.params;
    const result = analysisResults.get(id);

    if (!result) {
      return res.status(404).json({
        success: false,
        error: `Analysis result not found: ${id}`,
        timestamp: new Date().toISOString(),
      });
    }

    const graphMapper = new GraphMapper();
    const graphData = graphMapper.map(result);

    res.json({
      success: true,
      id,
      data: result,
      graph: graphData,
      timestamp: new Date().toISOString(),
    });
  });

  // GET /analyze - 通过查询参数分析（兼容旧方式）
  app.get('/analyze', async (req, res) => {
    try {
      const { path, lang = 'auto', mode = 'full' } = req.query;

      if (!path) {
        return res.status(400).json({
          success: false,
          error: 'Missing required query parameter: path',
          timestamp: new Date().toISOString(),
        });
      }

      console.log(`Analyzing path (query): ${path}`);

      // 执行分析
      const result = await analyzePath(path, { lang, mode });

      // 构建响应
      const graphMapper = new GraphMapper();
      const graphData = graphMapper.map(result);

      res.json({
        success: true,
        data: result,
        graph: graphData,
        path,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('API GET /analyze Error:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // History API - GET /history/commits - 获取 Git commit 历史
  app.get('/history/commits', async (req, res) => {
    try {
      const analyzer = new HistoryAnalyzer({ baseDir: req.query.path || process.cwd() });
      const commits = await analyzer.getCommitHistory(parseInt(req.query.limit, 10) || 20);

      res.json({
        success: true,
        commits,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('API /history/commits Error:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // History API - GET /history/analyze - 分析特定文件在不同 commit 的差异
  app.get('/history/analyze', async (req, res) => {
    try {
      const { commit, file, path } = req.query;

      if (!commit || !file) {
        return res.status(400).json({
          success: false,
          error: 'Missing required query parameters: commit, file',
          timestamp: new Date().toISOString(),
        });
      }

      const analyzer = new HistoryAnalyzer({ baseDir: path || process.cwd() });
      const result = await analyzer.analyzeFileVersion(file, commit, 'HEAD');

      res.json({
        success: true,
        result,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('API /history/analyze Error:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // History API - GET /history/trend - 分析复杂度变化趋势
  app.get('/history/trend', async (req, res) => {
    try {
      const { file, path, limit = 10 } = req.query;

      if (!file) {
        return res.status(400).json({
          success: false,
          error: 'Missing required query parameter: file',
          timestamp: new Date().toISOString(),
        });
      }

      const analyzer = new HistoryAnalyzer({ baseDir: path || process.cwd() });
      const trend = await analyzer.analyzeComplexityTrend(
        (await analyzer.getCommitHistory(parseInt(limit, 10))).map(c => c.hash),
        file
      );

      // 计算变化率
      if (trend.dataPoints.length >= 2) {
        const first = trend.dataPoints[0];
        const last = trend.dataPoints[trend.dataPoints.length - 1];
        trend.trends = {
          loc: {
            change: last.loc - first.loc,
            percent: first.loc > 0 ? ((last.loc - first.loc) / first.loc) * 100 : 0,
          },
          cyclomatic: {
            change: last.cyclomatic - first.cyclomatic,
            percent: first.cyclomatic > 0 ? ((last.cyclomatic - first.cyclomatic) / first.cyclomatic) * 100 : 0,
          },
        };
      }

      res.json({
        success: true,
        trend,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('API /history/trend Error:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // History API - GET /history-view - 获取历史查看器 HTML
  app.get('/history-view', (req, res) => {
    res.send(createHistoryViewHTML());
  });

  // Static file serving
  app.use(express.static(PUBLIC_DIR));

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: 'Not Found',
      path: req.path,
      timestamp: new Date().toISOString(),
    });
  });

  // Error handler
  app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
      success: false,
      error: err.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
      timestamp: new Date().toISOString(),
    });
  });

  return app;
}

/**
 * 创建并启动服务器
 * @param {number} port - 端口号
 * @returns {import('http').Server} HTTP 服务器实例
 */
export function createServer(port = PORT) {
  const app = createApp();
  const server = app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`Public directory: ${PUBLIC_DIR}`);
    console.log('API endpoints:');
    console.log(`  GET  http://localhost:${port}/health`);
    console.log(`  POST http://localhost:${port}/analyze`);
    console.log(`  GET  http://localhost:${port}/analyze/:id`);
    console.log(`  GET  http://localhost:${port}/analyze?path=...`);
    console.log(`  GET  http://localhost:${port}/history/commits`);
    console.log(`  GET  http://localhost:${port}/history/analyze?commit=...&file=...`);
    console.log(`  GET  http://localhost:${port}/history/trend?file=...`);
    console.log(`  GET  http://localhost:${port}/history-view`);
  });

  server.on('error', (error) => {
    console.error('Server error:', error);
  });

  return server;
}

/**
 * 关闭服务器
 * @param {import('http').Server} server - 服务器实例
 * @returns {Promise<void>}
 */
export function closeServer(server) {
  return new Promise((resolve) => {
    server.close(() => {
      console.log('Server closed');
      resolve();
    });
  });
}

// 导出用于模块导入
export default { createApp, createServer, closeServer };

// 如果直接运行此文件，则启动服务器
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('server.js')) {
  const server = createServer();
  process.on('SIGINT', async () => {
    await closeServer(server);
    process.exit(0);
  });
}
