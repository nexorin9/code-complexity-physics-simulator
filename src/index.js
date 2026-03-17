#!/usr/bin/env node

/**
 * Code Complexity Physics Simulator - CLI 入口
 * 将代码结构映射为物理系统，用物理模拟可视化代码复杂度
 */

import './cli.js';

// 导出公共模块
export { HistoryAnalyzer, CommitInfo } from './history.js';
export { HistoryView } from './components/history-view.js';
export { loadConfig, saveConfig, createExampleConfig, loadConfigFile, mergeConfig, loadEnvConfig } from './config.js';
