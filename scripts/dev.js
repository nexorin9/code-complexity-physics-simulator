#!/usr/bin/env node
/**
 * Development server script for Code Complexity Physics Simulator
 * 启动开发服务器，支持热重载和调试
 */

import { spawn } from 'child_process';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import chokidar from 'chokidar';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '..');
const srcDir = join(rootDir, 'src');

// 检测 Node.js 版本
function checkNodeVersion() {
  const version = process.versions.node;
  const [major] = version.split('.').map(Number);
  if (major < 18) {
    console.warn('Warning: Node.js 18+ is recommended');
  }
}

/**
 * 启动开发服务器
 */
function startDevServer() {
  console.log('Starting development server...');
  console.log(`Project root: ${rootDir}`);
  console.log(`Source directory: ${srcDir}`);
  console.log('');

  // 启动 Node.js 进程
  const server = spawn('node', ['src/index.js', '--help'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'development',
      DEBUG: 'code-complexity:*',
    },
  });

  // 监听服务器退出
  server.on('close', (code) => {
    if (code !== 0) {
      console.error(`Server exited with code ${code}`);
      process.exit(1);
    }
  });

  server.on('error', (error) => {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  });

  // 处理退出信号
  const cleanup = () => {
    console.log('\nShutting down...');
    server.kill('SIGINT');
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  // 启动文件监听
  startWatcher(server);
}

/**
 * 启动文件监听器
 */
function startWatcher(server) {
  console.log('Setting up file watcher...');

  const watcher = chokidar.watch(srcDir, {
    ignored: /([/\\]\\.|node_modules)/,
    persistent: true,
    ignoreInitial: true,
  });

  watcher.on('all', (event, path) => {
    console.log(`\n[Watcher] File ${event}: ${path}`);

    // 重启服务器
    console.log('Restarting server...');
    server.kill('SIGTERM');

    setTimeout(() => {
      startDevServer();
    }, 500);
  });

  watcher.on('error', (error) => {
    console.error('Watcher error:', error);
  });

  watcher.on('ready', () => {
    console.log('File watcher ready. Watching for changes...\n');
  });
}

/**
 * 显示帮助信息
 */
function showHelp() {
  console.log(`
Code Complexity Physics Simulator - Development Server
=======================================================

Usage: node scripts/dev.js [options]

Options:
  --port <port>       Server port (default: 3000)
  --host <host>       Server host (default: localhost)
  --no-reload         Disable auto-reload on file changes
  --help              Show this help message

Environment Variables:
  NODE_ENV            Set to 'development' (default)
  DEBUG               Enable debug mode

Examples:
  node scripts/dev.js              # Start dev server on default port
  node scripts/dev.js --port 8080  # Start on port 8080
`);
}

/**
 * 解析命令行参数
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    port: 3000,
    host: 'localhost',
    reload: true,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      showHelp();
      process.exit(0);
    } else if (arg === '--port' || arg === '-p') {
      options.port = parseInt(args[++i], 10);
    } else if (arg === '--host') {
      options.host = args[++i];
    } else if (arg === '--no-reload') {
      options.reload = false;
    } else if (arg.startsWith('--')) {
      console.warn(`Unknown option: ${arg}`);
    }
  }

  return options;
}

/**
 * 主函数
 */
async function main() {
  console.log('Code Complexity Physics Simulator - Dev Server');
  console.log('================================================\n');

  checkNodeVersion();

  const options = parseArgs();

  console.log(`Port: ${options.port}`);
  console.log(`Host: ${options.host}`);
  console.log(`Auto-reload: ${options.reload ? 'enabled' : 'disabled'}`);
  console.log('');

  if (options.reload) {
    startDevServer();
  } else {
    // 不使用监听器，直接启动
    const server = spawn('node', ['src/index.js'], {
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_ENV: 'development',
      },
    });

    server.on('close', (code) => {
      process.exit(code || 0);
    });

    server.on('error', (error) => {
      console.error('Failed to start server:', error);
      process.exit(1);
    });

    process.on('SIGINT', () => {
      server.kill('SIGINT');
      process.exit(0);
    });
  }
}

main().catch((err) => {
  console.error('Dev server failed:', err.message);
  process.exit(1);
});
