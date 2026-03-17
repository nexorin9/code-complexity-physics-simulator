/**
 * 帮助信息组件
 * 显示使用说明和快捷键帮助
 */

/**
 * 帮助信息组件类
 */
export class HelpComponent {
  constructor() {
    this.isOpen = false;
    this.modal = null;
    this.overlay = null;
  }

  /**
   * 创建帮助信息模态框
   * @returns {HTMLElement} 模态框元素
   */
  create() {
    if (this.modal) return this.modal;

    this.modal = document.createElement('div');
    this.modal.id = 'help-modal';
    this.modal.className = 'help-modal';
    this.modal.innerHTML = `
      <div class="help-overlay" id="help-overlay"></div>
      <div class="help-content" id="help-content">
        <div class="help-header">
          <h2 class="help-title">使用帮助</h2>
          <button class="help-close" id="help-close">&times;</button>
        </div>
        <div class="help-body">
          <section class="help-section">
            <h3 class="section-title"> Overview</h3>
            <p>Code Complexity Physics Simulator 将代码结构映射为物理系统，通过物理模拟可视化代码复杂度。</p>
          </section>

          <section class="help-section">
            <h3 class="section-title">导航说明</h3>
            <ul class="help-list">
              <li>
                <span class="help-key">🖱️ 鼠标左键拖拽</span>
                <span class="help-desc">拖拽节点调整位置</span>
              </li>
              <li>
                <span class="help-key">🔍 滚轮/双指缩放</span>
                <span class="help-desc">缩放画布查看细节</span>
              </li>
              <li>
                <span class="help-key"> 👆 点击节点</span>
                <span class="help-desc">显示节点详细信息</span>
              </li>
              <li>
                <span class="help-key">👆 点击边</span>
                <span class="help-desc">显示连接信息</span>
              </li>
              <li>
                <span class="help-key">⌨️ 双击空白处</span>
                <span class="help-desc">重置布局</span>
              </li>
            </ul>
          </section>

          <section class="help-section">
            <h3 class="section-title">控制面板</h3>
            <ul class="help-list">
              <li>
                <span class="help-key">📊 模式切换</span>
                <span class="help-desc">
                  <span class="help-tag">详细</span>显示所有函数和类
                </span>
              </li>
              <li>
                <span class="help-key">📁 模块模式</span>
                <span class="help-desc">仅显示文件/模块级别</span>
              </li>
              <li>
                <span class="help-key">📊 概览模式</span>
                <span class="help-desc">仅显示依赖关系</span>
              </li>
              <li>
                <span class="help-key">⚡ 性能优化</span>
                <span class="help-desc">自动采样和聚类以提升性能</span>
              </li>
              <li>
                <span class="help-key">⏸️ 暂停/继续</span>
                <span class="help-desc">暂停物理模拟</span>
              </li>
              <li>
                <span class="help-key">🔄 重置布局</span>
                <span class="help-desc">重新排列节点位置</span>
              </li>
            </ul>
          </section>

          <section class="help-section">
            <h3 class="section-title">颜色说明</h3>
            <div class="color-guide">
              <div class="color-item">
                <span class="color-dot" style="background: #3498db;"></span>
                <span class="color-label">文件 (File)</span>
              </div>
              <div class="color-item">
                <span class="color-dot" style="background: #9b59b6;"></span>
                <span class="color-label">类 (Class)</span>
              </div>
              <div class="color-item">
                <span class="color-dot" style="background: #e74c3c;"></span>
                <span class="color-label">函数 (Function)</span>
              </div>
              <div class="color-item">
                <span class="color-dot" style="background: #2ecc71;"></span>
                <span class="color-label">导入 (Import)</span>
              </div>
            </div>
          </section>

          <section class="help-section">
            <h3 class="section-title">快捷键</h3>
            <ul class="help-list">
              <li>
                <span class="help-key">? / H</span>
                <span class="help-desc">显示此帮助信息</span>
              </li>
              <li>
                <span class="help-key">Space</span>
                <span class="help-desc">暂停/继续模拟</span>
              </li>
              <li>
                <span class="help-key">R</span>
                <span class="help-desc">重置布局</span>
              </li>
              <li>
                <span class="help-key">Esc</span>
                <span class="help-desc">关闭对话框/取消选中</span>
              </li>
              <li>
                <span class="help-key">T</span>
                <span class="help-desc">切换主题</span>
              </li>
            </ul>
          </section>

          <section class="help-section">
            <h3 class="section-title">主题</h3>
            <p>支持深色和浅色两种主题模式，可通过右下角按钮或快捷键切换。</p>
          </section>

          <section class="help-section">
            <h3 class="section-title">关于</h3>
            <p>本工具利用 D3.js 的力导向图算法，将代码的依赖关系转换为物理系统中的粒子和力场。</p>
            <p>高复杂度的代码模块会表现出更强的"斥力"，更容易被识别和重构。</p>
          </section>
        </div>
        <div class="help-footer">
          <button class="help-btn" id="help-start">开始使用</button>
        </div>
      </div>
    `;

    // 附加样式
    this._attachStyles();

    // 添加事件监听
    this._addEventListeners();

    return this.modal;
  }

  /**
   * 附加样式
   */
  _attachStyles() {
    const styleId = 'help-styles';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .help-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 3000;
        display: none;
      }

      .help-modal.active {
        display: block;
      }

      .help-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.6);
        backdrop-filter: blur(4px);
      }

      .help-content {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) scale(0.9);
        width: 600px;
        max-width: 90vw;
        max-height: 85vh;
        background: var(--panel-bg, #16213e);
        border-radius: 12px;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        display: flex;
        flex-direction: column;
        opacity: 0;
        transition: all 0.3s ease;
      }

      .help-modal.active .help-content {
        transform: translate(-50%, -50%) scale(1);
        opacity: 1;
      }

      .help-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px 20px;
        border-bottom: 1px solid var(--border-color, #2a2a4a);
      }

      .help-title {
        margin: 0;
        font-size: 1.2rem;
        color: var(--text-color, #e0e0e0);
      }

      .help-close {
        background: none;
        border: none;
        color: #888;
        font-size: 1.8rem;
        cursor: pointer;
        padding: 0;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        transition: all 0.2s;
      }

      .help-close:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #fff;
      }

      .help-body {
        flex: 1;
        overflow-y: auto;
        padding: 20px;
      }

      .help-section {
        margin-bottom: 24px;
        padding-bottom: 16px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      }

      .help-section:last-child {
        border-bottom: none;
        margin-bottom: 0;
        padding-bottom: 0;
      }

      .section-title {
        font-size: 0.95rem;
        font-weight: 600;
        margin: 0 0 12px 0;
        color: var(--node-file, #3498db);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .help-section p {
        color: var(--text-color, #e0e0e0);
        line-height: 1.6;
        margin: 0 0 12px 0;
        font-size: 0.9rem;
      }

      .help-list {
        list-style: none;
        padding: 0;
        margin: 0;
      }

      .help-list li {
        display: flex;
        margin-bottom: 10px;
        align-items: flex-start;
      }

      .help-list li:last-child {
        margin-bottom: 0;
      }

      .help-key {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 60px;
        padding: 4px 8px;
        background: var(--accent-color, #0f3460);
        border-radius: 4px;
        font-size: 0.8rem;
        font-family: monospace;
        color: var(--text-color, #e0e0e0);
        margin-right: 10px;
        flex-shrink: 0;
      }

      .help-desc {
        color: var(--text-color, #e0e0e0);
        font-size: 0.85rem;
        line-height: 1.5;
      }

      .help-tag {
        display: inline-block;
        padding: 2px 6px;
        background: var(--node-file, #3498db);
        border-radius: 3px;
        font-size: 0.7rem;
        color: #fff;
        margin-left: 6px;
      }

      .color-guide {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 8px;
      }

      .color-item {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .color-dot {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.2);
      }

      .color-label {
        font-size: 0.85rem;
        color: var(--text-color, #e0e0e0);
      }

      .help-footer {
        padding: 16px 20px;
        border-top: 1px solid var(--border-color, #2a2a4a);
        display: flex;
        justify-content: flex-end;
      }

      .help-btn {
        padding: 8px 24px;
        background: var(--node-file, #3498db);
        color: #fff;
        border: none;
        border-radius: 6px;
        font-size: 0.9rem;
        cursor: pointer;
        transition: all 0.2s;
      }

      .help-btn:hover {
        background: var(--node-class, #9b59b6);
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(155, 89, 182, 0.3);
      }

      /* Scrollbar */
      .help-body::-webkit-scrollbar {
        width: 8px;
      }

      .help-body::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.2);
      }

      .help-body::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.2);
        border-radius: 4px;
      }

      .help-body::-webkit-scrollbar-thumb:hover {
        background: rgba(255, 255, 255, 0.3);
      }

      /* Dark theme */
      [data-theme="dark"] .help-content {
        background: #16213e;
        border-color: #2a2a4a;
      }

      /* Responsive */
      @media (max-width: 640px) {
        .help-content {
          width: 90vw;
          max-height: 90vh;
        }

        .help-key {
          min-width: 50px;
          font-size: 0.75rem;
        }

        .section-title {
          font-size: 0.9rem;
        }

        .color-guide {
          grid-template-columns: repeat(2, 1fr);
        }
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * 添加事件监听
   */
  _addEventListeners() {
    // 关闭按钮
    const closeBtn = document.getElementById('help-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }

    // 开始按钮
    const startBtn = document.getElementById('help-start');
    if (startBtn) {
      startBtn.addEventListener('click', () => this.close());
    }

    // 点击遮罩层关闭
    const overlay = document.getElementById('help-overlay');
    if (overlay) {
      overlay.addEventListener('click', () => this.close());
    }

    // 键盘事件
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.close();
      }
      if ((e.key === '?' || e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.toggle();
      }
    });
  }

  /**
   * 显示帮助信息
   */
  open() {
    if (!this.modal) this.create();
    this.modal.classList.add('active');
    this.isOpen = true;
    document.body.style.overflow = 'hidden';
  }

  /**
   * 关闭帮助信息
   */
  close() {
    if (this.modal) {
      this.modal.classList.remove('active');
    }
    this.isOpen = false;
    document.body.style.overflow = '';
  }

  /**
   * 切换帮助信息显示状态
   */
  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  /**
   * 检查是否打开
   * @returns {boolean}
   */
  isOpen() {
    return this.isOpen;
  }

  /**
   * 销毁帮助组件
   */
  destroy() {
    if (this.modal) {
      this.modal.remove();
      this.modal = null;
    }
    this.isOpen = false;
  }
}

/**
 * 创建帮助按钮
 * @param {string} containerId - 容器 ID
 * @returns {HTMLElement} 按钮元素
 */
export function createHelpBtn(containerId = 'help-btn-container') {
  const container = document.createElement('div');
  container.id = containerId;
  container.className = 'help-btn-container';

  const btn = document.createElement('button');
  btn.className = 'help-btn';
  btn.id = 'help-btn';
  btn.title = '帮助信息 (?)';
  btn.innerHTML = '<span class="help-btn-icon">❓</span>';

  container.appendChild(btn);

  // 附加样式
  const styleId = 'help-btn-styles';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .help-btn-container {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1500;
      }

      .help-btn {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        border: none;
        background: var(--panel-bg, #16213e);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
        color: var(--text-color, #e0e0e0);
      }

      .help-btn:hover {
        transform: translateY(-2px) scale(1.1);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
      }

      .help-btn:active {
        transform: translateY(0) scale(0.95);
      }

      .help-btn-icon {
        font-size: 1.2rem;
      }

      /* Responsive */
      @media (max-width: 768px) {
        .help-btn-container {
          top: 16px;
          right: 16px;
        }

        .help-btn {
          width: 36px;
          height: 36px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  return container;
}

/**
 * 默认导出
 */
export default HelpComponent;
