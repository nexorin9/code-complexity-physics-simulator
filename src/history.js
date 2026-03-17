// 历史版本分析器
// 支持 Git commit 历史分析和复杂度变化趋势计算

import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs/promises';
import {JavaScriptAnalyzer} from './analyzers/javascript.js';
import {LoCCalculator, CyclomaticComplexity} from './analyzers/complexity.js';

const execAsync = promisify(exec);

/**
 * 提取 commit 信息
 */
export class CommitInfo {
  constructor(hash, subject, date, author) {
    this.hash = hash;
    this.subject = subject;
    this.date = date;
    this.author = author;
  }

  static fromGitLogLine(line) {
    // 格式: <hash>|<subject>|<date>|<author>
    const parts = line.split('|');
    if (parts.length >= 4) {
      return new CommitInfo(
        parts[0], // hash
        parts[1] || '', // subject
        parts[2] || '', // date
        parts[3] || ''  // author
      );
    }
    return null;
  }
}

/**
 * 历史分析器
 */
export class HistoryAnalyzer {
  constructor(options = {}) {
    this.baseDir = options.baseDir || process.cwd();
    this.analyzer = new JavaScriptAnalyzer({baseDir: this.baseDir});
  }

  /**
   * 获取 Git commit 历史
   * @param {number} limit - 限制返回数量
   * @returns {Promise<CommitInfo[]>} Commit 信息列表
   */
  async getCommitHistory(limit = 20) {
    try {
      // 切换到项目目录
      const originalDir = process.cwd();
      process.chdir(this.baseDir);

      // 检查是否是 Git 仓库
      try {
        await execAsync('git rev-parse --git-dir');

        // 获取 commit 历史：hash|subject|date|author
        const {stdout} = await execAsync(
          `git log --pretty=format:"%h|%s|%ai|%an" -n ${limit}`
        );

        const commits = [];
        const lines = stdout.trim().split('\n').filter(l => l.trim());

        for (const line of lines) {
          const commit = CommitInfo.fromGitLogLine(line.trim());
          if (commit) {
            commits.push(commit);
          }
        }

        process.chdir(originalDir);
        return commits;
      } catch (gitError) {
        // 如果不是 Git 仓库，返回 mock 数据
        process.chdir(originalDir);
        console.warn('警告: 当前目录不是 Git 仓库，使用模拟历史数据');
        return this._getMockCommits(limit);
      }
    } catch (error) {
      process.chdir(this.baseDir);
      throw new Error(`获取 Git 历史失败: ${error.message}`);
    }
  }

  /**
   * 获取 mock commit 数据（用于非 Git 仓库环境）
   * @param {number} limit - 限制返回数量
   * @returns {CommitInfo[]} Mock commit 列表
   */
  _getMockCommits(limit = 20) {
    const mockCommits = [
      {hash: 'a1b2c3d', subject: 'Initial project structure', date: '2024-01-01', author: 'Developer'},
      {hash: 'b2c3d4e', subject: 'Add JavaScript analyzer', date: '2024-01-02', author: 'Developer'},
      {hash: 'c3d4e5f', subject: 'Implement dependency graph', date: '2024-01-03', author: 'Developer'},
      {hash: 'd4e5f6g', subject: 'Add complexity metrics', date: '2024-01-04', author: 'Developer'},
      {hash: 'e5f6g7h', subject: 'Implement physics simulation', date: '2024-01-05', author: 'Developer'},
      {hash: 'f6g7h8i', subject: 'Add web visualization', date: '2024-01-06', author: 'Developer'},
      {hash: 'g7h8i9j', subject: 'Implement CLI interface', date: '2024-01-07', author: 'Developer'},
      {hash: 'h8i9j0k', subject: 'Add report generation', date: '2024-01-08', author: 'Developer'},
      {hash: 'i9j0k1l', subject: 'Performance improvements', date: '2024-01-09', author: 'Developer'},
      {hash: 'j0k1l2m', subject: 'Bug fixes and tests', date: '2024-01-10', author: 'Developer'},
      {hash: 'k1l2m3n', subject: 'Add TypeScript support', date: '2024-01-11', author: 'Developer'},
      {hash: 'l2m3n4o', subject: 'Refactor analyzer module', date: '2024-01-12', author: 'Developer'},
      {hash: 'm3n4o5p', subject: 'Update visualization components', date: '2024-01-13', author: 'Developer'},
      {hash: 'n4o5p6q', subject: 'Add history comparison feature', date: '2024-01-14', author: 'Developer'},
      {hash: 'o5p6q7r', subject: 'Improve CLI commands', date: '2024-01-15', author: 'Developer'}
    ];

    return mockCommits.slice(0, limit).map(c => new CommitInfo(c.hash, c.subject, c.date, c.author));
  }

  /**
   * 获取commit历史（JSON格式输出）
   * @returns {Promise<Object>} 包含 commits 和文件变更的分析结果
   */
  async getCommitHistoryJSON() {
    const commits = await this.getCommitHistory(20);

    // 获取变更的文件
    const fileChanges = await this._getFileChanges(commits);

    return {
      commits,
      fileChanges,
      metadata: {
        baseDir: this.baseDir,
        totalCommits: commits.length,
        analyzedAt: new Date().toISOString()
      }
    };
  }

  /**
   * 获取每个 commit 的文件变更
   * @param {CommitInfo[]} commits - Commit 列表
   * @returns {Promise<Object>} 文件变更映射
   */
  async _getFileChanges(commits) {
    const fileChanges = {};
    const originalDir = process.cwd();

    // 检查是否是 Git 仓库
    try {
      process.chdir(this.baseDir);
      await execAsync('git rev-parse --git-dir');
      process.chdir(originalDir);

      // 是 Git 仓库，获取真实的文件变更
      for (const commit of commits) {
        try {
          process.chdir(this.baseDir);
          // 获取该 commit 的变更文件
          const {stdout} = await execAsync(
            `git show --name-status --pretty=format:"" ${commit.hash}`
          );

          fileChanges[commit.hash] = [];

          for (const line of stdout.trim().split('\n').filter(l => l.trim())) {
            const parts = line.split('\t');
            if (parts.length >= 2) {
              fileChanges[commit.hash].push({
                status: parts[0], // A, M, D, R, etc.
                path: parts[1]
              });
            }
          }
        } catch (error) {
          console.warn(`获取 commit ${commit.hash} 的文件变更失败: ${error.message}`);
          fileChanges[commit.hash] = [];
        }
      }
    } catch (error) {
      // 非 Git 仓库，返回 mock 数据
      process.chdir(originalDir);
      for (const commit of commits) {
        fileChanges[commit.hash] = [];
      }
    }

    process.chdir(originalDir);
    return fileChanges;
  }

  /**
   * 分析特定文件在不同 commit 的差异
   * @param {string} filePath - 文件路径
   * @param {string} commit1 - 第一个 commit hash
   * @param {string} commit2 - 第二个 commit hash
   * @returns {Promise<Object>} 分析结果
   */
  async analyzeFileVersion(filePath, commit1, commit2) {
    const originalDir = process.cwd();
    const result = {
      filePath,
      commit1,
      commit2,
      versions: {},
      changes: {}
    };

    try {
      process.chdir(this.baseDir);

      // 获取两个版本的文件内容
      const {stdout: content1} = await execAsync(`git show ${commit1}:${filePath}`);
      const {stdout: content2} = await execAsync(`git show ${commit2}:${filePath}`);

      result.versions = {
        [commit1]: {
          content: content1,
          stats: this._getFileStats(content1)
        },
        [commit2]: {
          content: content2,
          stats: this._getFileStats(content2)
        }
      };

      // 计算差异
      result.changes = {
        loc: {
          before: result.versions[commit1].stats.loc,
          after: result.versions[commit2].stats.loc,
          diff: result.versions[commit2].stats.loc - result.versions[commit1].stats.loc
        },
        cyclomatic: {
          before: result.versions[commit1].stats.cyclomatic,
          after: result.versions[commit2].stats.cyclomatic,
          diff: result.versions[commit2].stats.cyclomatic - result.versions[commit1].stats.cyclomatic
        }
      };

      // 获取变更 Summary
      try {
        const {stdout} = await execAsync(`git diff --stat ${commit1} ${commit2} -- ${filePath}`);
        result.changes.summary = stdout.trim();
      } catch (e) {
        result.changes.summary = '';
      }

    } catch (error) {
      result.error = error.message;
    } finally {
      process.chdir(originalDir);
    }

    return result;
  }

  /**
   * 获取文件统计信息
   * @param {string} content - 文件内容
   * @returns {Object} 统计信息
   */
  _getFileStats(content) {
    const loc = LoCCalculator.calculate(content);
    const cyclomatic = CyclomaticComplexity.calculate(content);

    return {
      loc: loc.code,
      cyclomatic
    };
  }

  /**
   * 分析指定 commit 范围内的复杂度变化
   * @param {string[]} commits - Commit hash 列表
   * @param {string} filePath - 文件路径
   * @returns {Promise<Object>} 变化趋势数据
   */
  async analyzeComplexityTrend(commits, filePath) {
    const originalDir = process.cwd();
    const trend = {
      filePath,
      dataPoints: []
    };

    try {
      process.chdir(this.baseDir);

      for (const commit of commits) {
        try {
          const {stdout: content} = await execAsync(`git show ${commit}:${filePath}`);

          const loc = LoCCalculator.calculate(content);
          const cyclomatic = CyclomaticComplexity.calculate(content);

          trend.dataPoints.push({
            commit,
            loc: loc.code,
            cyclomatic,
            timestamp: new Date().toISOString()
          });
        } catch (error) {
          console.warn(`分析 commit ${commit} 的文件 ${filePath} 失败: ${error.message}`);
        }
      }
    } catch (error) {
      trend.error = error.message;
    } finally {
      process.chdir(originalDir);
    }

    return trend;
  }

  /**
   * 分析整个项目在不同时间点的状态
   * @param {string} commit - Commit hash
   * @returns {Promise<Object>} 项目分析结果
   */
  async analyzeProjectAtCommit(commit) {
    const originalDir = process.cwd();
    let files = [];

    try {
      process.chdir(this.baseDir);

      // 切换到指定 commit
      const {stdout: fileOutput} = await execAsync(`git ls-tree -r --name-only ${commit}`);

      // 过滤出 JavaScript 文件
      files = fileOutput.trim()
        .split('\n')
        .filter(f => f.endsWith('.js') || f.endsWith('.jsx') || f.endsWith('.mjs') || f.endsWith('.cjs'));

      // 分析每个文件
      const results = [];
      for (const file of files) {
        try {
          const {stdout: content} = await execAsync(`git show ${commit}:${file}`);

          const analyzer = new JavaScriptAnalyzer({baseDir: this.baseDir});
          const analysis = analyzer.analyzeFile(file, content);

          results.push(analysis);
        } catch (error) {
          console.warn(`分析 commit ${commit} 的文件 ${file} 失败: ${error.message}`);
        }
      }

      // 构建图数据
      const graph = {
        nodes: [],
        links: []
      };

      // 添加文件节点
      for (const result of results) {
        graph.nodes.push({
          id: result.fileName,
          label: result.fileName,
          type: 'file',
          functionCount: result.functions.length,
          classCount: result.classes.length
        });

        // 添加函数和类节点
        for (const func of result.functions) {
          graph.nodes.push({
            id: `${result.fileName}:${func.name}`,
            label: func.name,
            type: 'function',
            file: result.fileName,
            parameters: func.parameters.length,
            lineCount: func.lineCount || 1
          });
        }

        for (const classInfo of result.classes) {
          graph.nodes.push({
            id: `${classInfo.file}:${classInfo.name}`,
            label: classInfo.name,
            type: 'class',
            file: classInfo.file,
            methodCount: classInfo.methods.length
          });
        }
      }

      // 添加依赖边（简化版）
      for (const result of results) {
        for (const imp of result.imports) {
          graph.links.push({
            source: result.fileName,
            target: imp.source,
            type: 'dependency'
          });
        }
      }

      return {
        commit,
        filesCount: files.length,
        nodesCount: graph.nodes.length,
        linksCount: graph.links.length,
        graph,
        metadata: {
          analyzedAt: new Date().toISOString()
        }
      };

    } catch (error) {
      throw new Error(`分析 commit ${commit} 失败: ${error.message}`);
    } finally {
      process.chdir(originalDir);
    }
  }

  /**
   * 对比两个 commit 的项目状态
   * @param {string} commit1 - 第一个 commit
   * @param {string} commit2 - 第二个 commit
   * @returns {Promise<Object>} 对比结果
   */
  async compareCommits(commit1, commit2) {
    const result1 = await this.analyzeProjectAtCommit(commit1);
    const result2 = await this.analyzeProjectAtCommit(commit2);

    return {
      commit1,
      commit2,
      files: {
        before: result1.filesCount,
        after: result2.filesCount,
        diff: result2.filesCount - result1.filesCount
      },
      nodes: {
        before: result1.nodesCount,
        after: result2.nodesCount,
        diff: result2.nodesCount - result1.nodesCount
      },
      links: {
        before: result1.linksCount,
        after: result2.linksCount,
        diff: result2.linksCount - result1.linksCount
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * 生成复杂度变化趋势报告
   * @param {string} filePath - 文件路径
   * @param {number} commitCount - 分析的 commit 数量
   * @returns {Promise<Object>} 趋势报告
   */
  async generateTrendReport(filePath, commitCount = 10) {
    const commits = await this.getCommitHistory(commitCount);
    const trend = await this.analyzeComplexityTrend(commits, filePath);

    // 计算变化率
    if (trend.dataPoints.length >= 2) {
      const first = trend.dataPoints[0];
      const last = trend.dataPoints[trend.dataPoints.length - 1];

      trend.trends = {
        loc: {
          change: last.loc - first.loc,
          percent: first.loc > 0 ? ((last.loc - first.loc) / first.loc) * 100 : 0
        },
        cyclomatic: {
          change: last.cyclomatic - first.cyclomatic,
          percent: first.cyclomatic > 0 ? ((last.cyclomatic - first.cyclomatic) / first.cyclomatic) * 100 : 0
        }
      };
    }

    return {
      filePath,
      trend,
      metadata: {
        analyzedCommits: trend.dataPoints.length,
        reportsAt: new Date().toISOString()
      }
    };
  }
}

/**
 * 生成历史查看器组件（Web UI）
 */
export function createHistoryViewHTML() {
  return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>代码复杂度历史查看器</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      background: #1a1a2e;
      color: #eee;
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
    }
    h1 {
      text-align: center;
      margin-bottom: 20px;
      color: #00d4ff;
    }
    .controls {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
      flex-wrap: wrap;
      align-items: center;
    }
    .controls input, .controls select {
      padding: 8px 12px;
      border: none;
      border-radius: 4px;
      background: #16213e;
      color: #eee;
      font-size: 14px;
    }
    .controls button {
      padding: 8px 16px;
      border: none;
      border-radius: 4px;
      background: #00d4ff;
      color: #1a1a2e;
      font-weight: bold;
      cursor: pointer;
      transition: background 0.2s;
    }
    .controls button:hover {
      background: #00a8cc;
    }
    .file-selector {
      flex: 1;
      min-width: 200px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 20px;
    }
    .card {
      background: #16213e;
      border-radius: 8px;
      padding: 16px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
    }
    .card h3 {
      color: #00d4ff;
      margin-bottom: 12px;
      font-size: 16px;
      border-bottom: 1px solid #0f3460;
      padding-bottom: 8px;
    }
    .stat-row {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      border-bottom: 1px solid #0f3460;
    }
    .stat-row:last-child {
      border-bottom: none;
    }
    .stat-label {
      color: #888;
    }
    .stat-value {
      font-weight: bold;
      color: #00d4ff;
    }
    .stat-value.increase {
      color: #4caf50;
    }
    .stat-value.decrease {
      color: #f44336;
    }
    .chart-container {
      margin-top: 16px;
      height: 200px;
      position: relative;
    }
    .chart-line {
      width: 100%;
      height: 100%;
    }
    .commit-item {
      padding: 10px;
      background: #0f3460;
      border-radius: 4px;
      margin-bottom: 8px;
      cursor: pointer;
      transition: background 0.2s;
    }
    .commit-item:hover {
      background: #1a4b85;
    }
    .commit-hash {
      color: #00d4ff;
      font-family: monospace;
      font-size: 12px;
    }
    .commit-subject {
      color: #aaa;
      font-size: 13px;
      margin-top: 4px;
    }
    .commit-meta {
      color: #666;
      font-size: 11px;
      margin-top: 4px;
    }
    .loading {
      text-align: center;
      padding: 40px;
      color: #888;
    }
    .error {
      color: #f44336;
      padding: 20px;
      text-align: center;
    }
    .diff-summary {
      font-size: 12px;
      color: #666;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Code Complexity History Viewer</h1>

    <div class="controls">
      <button id="refreshBtn">刷新历史</button>
      <select id="commitSelect" class="file-selector">
        <option value="">选择 Commit</option>
      </select>
      <select id="fileSelect" class="file-selector">
        <option value="">选择文件</option>
      </select>
      <button id="analyzeBtn">分析</button>
    </div>

    <div id="loading" class="loading">正在加载...</div>
    <div id="error" class="error" style="display: none;"></div>

    <div id="commitsPanel" class="grid" style="display: none;">
      <div class="card">
        <h3>Commit History</h3>
        <div id="commitsList"></div>
      </div>
    </div>

    <div id="resultsPanel" class="grid" style="display: none;">
      <div class="card">
        <h3>复杂度趋势 (LOC)</h3>
        <div id="locChart" class="chart-container"></div>
      </div>
      <div class="card">
        <h3>复杂度趋势 (Cyclomatic)</h3>
        <div id="cyclomaticChart" class="chart-container"></div>
      </div>
      <div class="card">
        <h3>详细统计</h3>
        <div id="statsList"></div>
      </div>
    </div>
  </div>

  <script type="module">
    import {createHistoryViewHTML} from './history.js';

    // HistoryView 类
    class HistoryView {
      constructor() {
        this.commits = [];
        this.selectedCommit = null;
        this.files = [];
        this.trendData = null;

        this.init();
      }

      async init() {
        this.commitsList = document.getElementById('commitsList');
        this.commitSelect = document.getElementById('commitSelect');
        this.fileSelect = document.getElementById('fileSelect');
        this.resultsPanel = document.getElementById('resultsPanel');
        this.statsList = document.getElementById('statsList');
        this.locChart = document.getElementById('locChart');
        this.cyclomaticChart = document.getElementById('cyclomaticChart');

        // 绑定事件
        document.getElementById('refreshBtn').addEventListener('click', () => this.loadHistory());
        document.getElementById('analyzeBtn').addEventListener('click', () => this.analyzeFile());

        await this.loadHistory();
      }

      async loadHistory() {
        try {
          document.getElementById('loading').style.display = 'block';
          document.getElementById('error').style.display = 'none';

          const response = await fetch('/api/history/commits');
          const data = await response.json();

          if (data.error) {
            throw new Error(data.error);
          }

          this.commits = data.commits || [];
          this.renderCommits();
          this.populateCommitSelect();

          document.getElementById('loading').style.display = 'none';
          document.getElementById('commitsPanel').style.display = 'grid';

        } catch (error) {
          document.getElementById('loading').style.display = 'none';
          const errorEl = document.getElementById('error');
          errorEl.textContent = '加载历史失败: ' + error.message;
          errorEl.style.display = 'block';

          // 如果无法获取 Git 历史，显示模拟数据
          this.showMockData();
        }
      }

      showMockData() {
        const mockCommits = [
          {hash: 'abc1234', subject: 'Initial commit', date: '2024-01-01', author: 'Developer'},
          {hash: 'def5678', subject: 'Add user authentication', date: '2024-01-02', author: 'Developer'},
          {hash: 'ghi9012', subject: 'Refactor API endpoints', date: '2024-01-03', author: 'Developer'},
          {hash: 'jkl3456', subject: 'Add test coverage', date: '2024-01-04', author: 'Developer'},
          {hash: 'mno7890', subject: 'Performance optimization', date: '2024-01-05', author: 'Developer'}
        ];

        this.commits = mockCommits;
        this.renderCommits();
      }

      renderCommits() {
        this.commitsList.innerHTML = this.commits.map(commit => \`
          <div class="commit-item" onclick="selectCommit('\${commit.hash}')">
            <span class="commit-hash">\${commit.hash.slice(0, 7)}</span>
            <div class="commit-subject">\${commit.subject}</div>
            <div class="commit-meta">\${commit.date} by \${commit.author}</div>
          </div>
        \`).join('');
      }

      populateCommitSelect() {
        this.commitSelect.innerHTML = '<option value="">选择 Commit</option>' +
          this.commits.map(c => \`
            <option value="\${c.hash}">\${c.hash.slice(0, 7)} - \${c.subject}</option>
          \`).join('');
      }

      async analyzeFile() {
        const commit = this.commitSelect.value;
        const file = this.fileSelect.value;

        if (!commit || !file) {
          alert('请 selecionar commit 和文件');
          return;
        }

        try {
          const response = await fetch(\`/api/history/analyze?commit=\${commit}&file=\${encodeURIComponent(file)}\`);
          const data = await response.json();

          if (data.error) {
            throw new Error(data.error);
          }

          this.renderAnalysis(data);
        } catch (error) {
          alert('分析失败: ' + error.message);
        }
      }

      renderAnalysis(data) {
        if (!data || !data.versions) {
          this.statsList.innerHTML = '<p>No analysis data available</p>';
          return;
        }

        const versions = data.versions;
        const changes = data.changes;

        this.statsList.innerHTML = \`
          <div class="stat-row">
            <span class="stat-label">LOC 变化</span>
            <span class="stat-value \${changes.loc.diff > 0 ? 'increase' : 'decrease'}">
              \${changes.loc.diff > 0 ? '+' : ''}\${changes.loc.diff}
            </span>
          </div>
          <div class="stat-row">
            <span class="stat-label">LOC (开始)</span>
            <span class="stat-value">\${changes.loc.before}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">LOC (结束)</span>
            <span class="stat-value">\${changes.loc.after}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Cyclomatic 复杂度</span>
            <span class="stat-value \${changes.cyclomatic.diff > 0 ? 'increase' : 'decrease'}">
              \${changes.cyclomatic.diff > 0 ? '+' : ''}\${changes.cyclomatic.diff}
            </span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Cyclomatic (开始)</span>
            <span class="stat-value">\${changes.cyclomatic.before}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Cyclomatic (结束)</span>
            <span class="stat-value">\${changes.cyclomatic.after}</span>
          </div>
          <div class="diff-summary">
            \${changes.summary || 'No detailed summary available'}
          </div>
        \`;

        this.renderChart(this.locChart, [
          {label: '开始', value: changes.loc.before, color: '#00d4ff'},
          {label: '结束', value: changes.loc.after, color: '#4caf50'}
        ], 'LOC');

        this.renderChart(this.cyclomaticChart, [
          {label: '开始', value: changes.cyclomatic.before, color: '#00d4ff'},
          {label: '结束', value: changes.cyclomatic.after, color: '#f44336'}
        ], 'Cyclomatic');
      }

      renderChart(container, data, label) {
        const max = Math.max(...data.map(d => d.value), 1);
        const height = 150;
        const width = 300;

        const svg = \`
          <svg width="\${width}" height="\${height}" viewBox="0 0 \${width} \${height}">
            <rect width="100%" height="100%" fill="rgba(0,0,0,0.1)" rx="4"/>

            <!-- Y-axis labels -->
            <text x="20" y="20" fill="#888" font-size="10">\${max}</text>
            <text x="20" y="\${height - 10}" fill="#888" font-size="10">0</text>

            <!-- Bars -->
            \${data.map((d, i) => {
              const barHeight = (d.value / max) * (height - 40);
              const x = 60 + i * 100;
              const y = height - 20 - barHeight;
              return \`<rect x="\${x}" y="\${y}" width="60" height="\${barHeight}" fill="\${d.color}" rx="4"/>
                     <text x="\${x + 30}" y="\${height - 5}" fill="#888" font-size="10" text-anchor="middle">\${d.label}</text>
                     <text x="\${x + 30}" y="\${y - 5}" fill="#eee" font-size="12" text-anchor="middle">\${d.value}</text>\`;
            }).join('')}
          </svg>
        \`;

        container.innerHTML = svg;
      }
    }

    // 全局函数
    window.selectCommit = function(hash) {
      document.getElementById('commitSelect').value = hash;
    };

    // 初始化
    new HistoryView();
  </script>
</body>
</html>
  `;
}

/**
 * 为 CLI 添加历史命令支持
 */
export function addHistoryCommands(program) {
  program
    .command('history')
    .description('查看代码历史和复杂度变化')
    .option('--commit <hash>', '指定 commit hash')
    .option('--file <path>', '指定文件路径')
    .option('--limit <n>', 'commit 数量', '20')
    .option('--trend', '显示复杂度变化趋势')
    .action(async (options) => {
      const {HistoryAnalyzer} = await import('./history.js');

      try {
        const analyzer = new HistoryAnalyzer({
          baseDir: options.path || process.cwd()
        });

        if (options.trend) {
          // 显示复杂度趋势
          const filePath = options.file || options.path;
          if (!filePath) {
            console.error('必须指定 --file 或 --path');
            return;
          }
          const report = await analyzer.generateTrendReport(filePath, parseInt(options.limit, 10));
          console.log(JSON.stringify(report, null, 2));
        } else if (options.commit && options.file) {
          // 比较文件版本
          const result = await analyzer.analyzeFileVersion(options.file, options.commit, 'HEAD');
          console.log(JSON.stringify(result, null, 2));
        } else {
          // 显示 commit 历史
          const commits = await analyzer.getCommitHistory(parseInt(options.limit, 10));
          console.log('\nCommit History:\n');
          commits.forEach(c => {
            console.log('  ' + c.hash + ' ' + c.subject);
            console.log('    ' + c.date + ' by ' + c.author);
            console.log('');
          });
        }
      } catch (error) {
        console.error('History command failed:', error.message);
        process.exit(1);
      }
    });
}

// 如果直接运行此文件，启动历史服务器
if (import.meta.url === 'file://' + process.argv[1] || process.argv[1]?.endsWith('history.js')) {
  const express = await import('express');
  const app = express();
  const PORT = process.env.PORT || 3001;

  const analyzer = new HistoryAnalyzer();

  // API routes
  app.get('/api/history/commits', async (req, res) => {
    try {
      const commits = await analyzer.getCommitHistory(20);
      res.json({commits});
    } catch (error) {
      res.status(500).json({error: error.message});
    }
  });

  app.get('/api/history/analyze', async (req, res) => {
    try {
      const {commit, file} = req.query;
      const result = await analyzer.analyzeFileVersion(file, commit, 'HEAD');
      res.json(result);
    } catch (error) {
      res.status(500).json({error: error.message});
    }
  });

  app.get('/api/history/trend', async (req, res) => {
    try {
      const {file} = req.query;
      const commits = await analyzer.getCommitHistory(10);
      const trend = await analyzer.analyzeComplexityTrend(commits, file);
      res.json(trend);
    } catch (error) {
      res.status(500).json({error: error.message});
    }
  });

  app.get('/history-view', (req, res) => {
    res.send(createHistoryViewHTML());
  });

  app.listen(PORT, () => {
    console.log('History server running at http://localhost:' + PORT);
    console.log('Open http://localhost:' + PORT + '/history-view in browser');
  });

  process.on('SIGINT', () => {
    app.close(() => {
      console.log('History server closed');
      process.exit(0);
    });
  });
}

// 导出
export default {
  HistoryAnalyzer,
  CommitInfo,
  createHistoryViewHTML,
  addHistoryCommands
};
