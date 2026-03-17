// 历史查看器组件 - Web UI
// 提供简洁的历史版本对比界面

import {HistoryAnalyzer, createHistoryViewHTML} from '../history.js';

/**
 * 历史查看器类
 */
export class HistoryView {
  constructor(containerId = 'history-container') {
    this.containerId = containerId;
    this.analyzer = null;
    this.commits = [];
    this.selectedFile = null;
    this.initialized = false;
  }

  /**
   * 初始化历史查看器
   * @param {string} baseDir - 项目目录
   * @returns {Promise<void>}
   */
  async initialize(baseDir) {
    this.analyzer = new HistoryAnalyzer({baseDir});
    await this.loadCommits();
    this.initialized = true;
  }

  /**
   * 加载 commit 历史
   * @returns {Promise<void>}
   */
  async loadCommits() {
    if (!this.analyzer) {
      throw new Error('HistoryView not initialized');
    }

    try {
      this.commits = await this.analyzer.getCommitHistory(20);
    } catch (error) {
      // 如果不是 Git 仓库，使用 mock 数据
      this.commits = this._getMockCommits();
    }
  }

  /**
   * 获取 mock commit 数据（用于非 Git 仓库环境）
   * @returns {Array}
   */
  _getMockCommits() {
    return [
      {hash: 'a1b2c3d', subject: 'Initial project structure', date: '2024-01-01', author: 'Developer'},
      {hash: 'b2c3d4e', subject: 'Add JavaScript analyzer', date: '2024-01-02', author: 'Developer'},
      {hash: 'c3d4e5f', subject: 'Implement dependency graph', date: '2024-01-03', author: 'Developer'},
      {hash: 'd4e5f6g', subject: 'Add complexity metrics', date: '2024-01-04', author: 'Developer'},
      {hash: 'e5f6g7h', subject: 'Implement physics simulation', date: '2024-01-05', author: 'Developer'},
      {hash: 'f6g7h8i', subject: 'Add web visualization', date: '2024-01-06', author: 'Developer'},
      {hash: 'g7h8i9j', subject: 'Implement CLI interface', date: '2024-01-07', author: 'Developer'},
      {hash: 'h8i9j0k', subject: 'Add report generation', date: '2024-01-08', author: 'Developer'},
      {hash: 'i9j0k1l', subject: 'Performance improvements', date: '2024-01-09', author: 'Developer'},
      {hash: 'j0k1l2m', subject: 'Bug fixes and tests', date: '2024-01-10', author: 'Developer'}
    ];
  }

  /**
   * 获取简单的 HTML UI
   * @returns {string} HTML 字符串
   */
  getHTML() {
    return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>历史版本对比</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #1a1a2e; color: #eee; min-height: 100vh; padding: 20px;
    }
    .container { max-width: 900px; margin: 0 auto; }
    h1 { text-align: center; margin-bottom: 20px; color: #00d4ff; }
    .controls { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
    .controls select, .controls input, .controls button {
      padding: 10px 14px; border: none; border-radius: 6px; font-size: 14px;
    }
    .controls select, .controls input {
      background: #16213e; color: #eee; flex: 1; min-width: 200px;
    }
    .controls button {
      background: #00d4ff; color: #1a1a2e; font-weight: bold; cursor: pointer;
      transition: background 0.2s;
    }
    .controls button:hover { background: #00a8cc; }
    .grid { display: grid; grid-template-columns: 300px 1fr; gap: 20px; }
    .card { background: #16213e; border-radius: 8px; padding: 16px; }
    .card h3 { color: #00d4ff; margin-bottom: 12px; font-size: 14px; border-bottom: 1px solid #0f3460; padding-bottom: 8px; }
    .commit-item {
      padding: 12px; background: #0f3460; border-radius: 6px; margin-bottom: 8px; cursor: pointer;
      transition: background 0.2s; border-left: 3px solid transparent;
    }
    .commit-item:hover { background: #1a4b85; border-left-color: #00d4ff; }
    .commit-item.selected { background: #1a4b85; border-left-color: #00d4ff; }
    .commit-hash { color: #00d4ff; font-family: monospace; font-size: 12px; }
    .commit-subject { color: #aaa; font-size: 13px; margin-top: 4px; }
    .commit-meta { color: #666; font-size: 11px; margin-top: 4px; }
    .stat-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #0f3460; }
    .stat-row:last-child { border-bottom: none; }
    .stat-label { color: #888; }
    .stat-value { font-weight: bold; }
    .stat-value.increase { color: #4caf50; }
    .stat-value.decrease { color: #f44336; }
    .bar-chart {
      height: 120px; display: flex; align-items: flex-end; gap: 20px; padding: 20px 0;
      background: #0f3460; border-radius: 6px; margin-top: 10px;
    }
    .bar { flex: 1; background: linear-gradient(to top, #00d4ff, #0099cc); border-radius: 4px 4px 0 0; position: relative; }
    .bar .label { position: absolute; bottom: -24px; left: 50%; transform: translateX(-50%); color: #888; font-size: 10px; }
    .bar .value { position: absolute; top: -20px; left: 50%; transform: translateX(-50%); color: #eee; font-size: 11px; font-weight: bold; }
    .trend-chart {
      height: 150px; position: relative; background: #0f3460; border-radius: 6px; margin-top: 10px; padding: 10px;
    }
    .trend-line {
      width: 100%; height: 100%; position: relative;
    }
    .trend-line svg { width: 100%; height: 100%; }
    .empty-state { text-align: center; padding: 40px; color: #666; }
    .loading { text-align: center; padding: 20px; color: #888; }
    .error { color: #f44336; padding: 20px; text-align: center; background: #2a1a1a; border-radius: 6px; margin-bottom: 20px; }
    .file-selector { margin-bottom: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>历史版本对比 (History Comparison)</h1>

    <div class="controls">
      <button id="refreshBtn">刷新历史</button>
      <select id="commitSelect">
        <option value="">选择 Commit</option>
      </select>
      <select id="fileSelect">
        <option value="">选择文件</option>
      </select>
      <button id="compareBtn">对比分析</button>
    </div>

    <div id="loading" class="loading" style="display: none;">正在加载...</div>
    <div id="error" class="error" style="display: none;"></div>

    <div class="grid">
      <div class="card">
        <h3>提交历史 (Commits)</h3>
        <div id="commitsList"></div>
      </div>
      <div>
        <div class="card">
          <h3>文件选择</h3>
          <div id="fileList" class="file-selector"></div>
        </div>

        <div class="card">
          <h3>对比结果 (Comparison)</h3>
          <div id="resultContainer" class="empty-state">选择 commit 和文件开始分析</div>
        </div>
      </div>
    </div>
  </div>

  <script>
    const historyView = {
      commits: [],
      files: ['src/cli.js', 'src/history.js', 'src/analyzers/javascript.js', 'src/analyzers/complexity.js', 'src/visualizers/physics/simulator.js'],
      selectedCommit: null,
      selectedFile: null,

      async init() {
        this.loadCommits();
        this.bindEvents();
      },

      async loadCommits() {
        try {
          const response = await fetch('/api/history/commits');
          const data = await response.json();
          if (data.commits) {
            this.commits = data.commits;
          }
        } catch (e) {
          // Fallback to mock data
          this.commits = [
            {hash: 'a1b2c3d', subject: 'Initial project structure', date: '2024-01-01', author: 'Developer'},
            {hash: 'b2c3d4e', subject: 'Add JavaScript analyzer', date: '2024-01-02', author: 'Developer'},
            {hash: 'c3d4e5f', subject: 'Implement dependency graph', date: '2024-01-03', author: 'Developer'},
            {hash: 'd4e5f6g', subject: 'Add complexity metrics', date: '2024-01-04', author: 'Developer'},
            {hash: 'e5f6g7h', subject: 'Implement physics simulation', date: '2024-01-05', author: 'Developer'},
            {hash: 'f6g7h8i', subject: 'Add web visualization', date: '2024-01-06', author: 'Developer'},
            {hash: 'g7h8i9j', subject: 'Implement CLI interface', date: '2024-01-07', author: 'Developer'},
            {hash: 'h8i9j0k', subject: 'Add report generation', date: '2024-01-08', author: 'Developer'},
            {hash: 'i9j0k1l', subject: 'Performance improvements', date: '2024-01-09', author: 'Developer'},
            {hash: 'j0k1l2m', subject: 'Bug fixes and tests', date: '2024-01-10', author: 'Developer'}
          ];
        }
        this.renderCommits();
        this.populateFileSelect();
      },

      renderCommits() {
        const container = document.getElementById('commitsList');
        container.innerHTML = this.commits.map((commit, i) => \`
          <div class="commit-item" onclick="historyView.selectCommit('\${commit.hash}')">
            <span class="commit-hash">\\\${commit.hash.slice(0, 7)}</span>
            <div class="commit-subject">\\\${commit.subject}</div>
            <div class="commit-meta">\\\${commit.date} by \\\${commit.author}</div>
          </div>
        \`).join('');
      },

      populateFileSelect() {
        const select = document.getElementById('fileSelect');
        select.innerHTML = '<option value="">选择文件</option>' +
          this.files.map(f => '<option value="' + f + '">' + f + '</option>').join('');
      },

      selectCommit(hash) {
        this.selectedCommit = hash;
        document.getElementById('commitSelect').value = hash;
        document.querySelectorAll('.commit-item').forEach(el => el.classList.remove('selected'));
        event.currentTarget.classList.add('selected');
      },

      async compare() {
        const commit = this.selectedCommit || document.getElementById('commitSelect').value;
        const file = document.getElementById('fileSelect').value;

        if (!commit || !file) {
          this.showError('请选择 commit 和文件');
          return;
        }

        try {
          document.getElementById('loading').style.display = 'block';
          const response = await fetch('/api/history/analyze?commit=' + encodeURIComponent(commit) + '&file=' + encodeURIComponent(file));
          const data = await response.json();

          document.getElementById('loading').style.display = 'none';

          if (data.error) {
            throw new Error(data.error);
          }

          this.renderComparison(data);
        } catch (error) {
          document.getElementById('loading').style.display = 'none';
          this.showError('分析失败: ' + error.message);
        }
      },

      renderComparison(data) {
        if (!data.versions) {
          document.getElementById('resultContainer').innerHTML = '<p class="empty-state">无法分析该文件</p>';
          return;
        }

        const before = data.versions[data.commit1];
        const after = data.versions[data.commit2];
        const changes = data.changes;

        document.getElementById('resultContainer').innerHTML = \`
          <div class="stat-row">
            <span class="stat-label">文件行数 (LOC)</span>
            <span class="stat-value \\\${changes.loc.diff > 0 ? 'increase' : 'decrease'}">
              \\\${changes.loc.diff > 0 ? '+' : ''}\\\${changes.loc.diff}
            </span>
          </div>
          <div class="bar-chart">
            <div class="bar" style="height: \\\${Math.min(100, before.stats.loc / 50 * 100)}%">
              <span class="value">\${before.stats.loc}</span>
              <span class="label">开始</span>
            </div>
            <div class="bar" style="height: \\\${Math.min(100, after.stats.loc / 50 * 100)}%">
              <span class="value">\${after.stats.loc}</span>
              <span class="label">结束</span>
            </div>
          </div>

          <div class="stat-row">
            <span class="stat-label">环路复杂度 (CC)</span>
            <span class="stat-value \\\${changes.cyclomatic.diff > 0 ? 'increase' : 'decrease'}">
              \\\${changes.cyclomatic.diff > 0 ? '+' : ''}\\\${changes.cyclomatic.diff}
            </span>
          </div>
          <div class="bar-chart">
            <div class="bar" style="height: \\\${Math.min(100, before.stats.cyclomatic / 50 * 100)}%">
              <span class="value">\${before.stats.cyclomatic}</span>
              <span class="label">开始</span>
            </div>
            <div class="bar" style="height: \\\${Math.min(100, after.stats.cyclomatic / 50 * 100)}%">
              <span class="value">\${after.stats.cyclomatic}</span>
              <span class="label">结束</span>
            </div>
          </div>
        \`;
      },

      showError(message) {
        const errorEl = document.getElementById('error');
        errorEl.textContent = message;
        errorEl.style.display = 'block';
        setTimeout(() => { errorEl.style.display = 'none'; }, 3000);
      },

      bindEvents() {
        document.getElementById('refreshBtn').addEventListener('click', () => this.loadCommits());
        document.getElementById('compareBtn').addEventListener('click', () => this.compare());
      }
    };

    // 启动
    document.addEventListener('DOMContentLoaded', () => historyView.init());
  </script>
</body>
</html>
    `;
  }
}

// 导出
export default {HistoryView};
