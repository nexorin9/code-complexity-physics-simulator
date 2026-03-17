/**
 * 图例组件
 * 显示颜色和大小的含义
 */

/**
 * 图例组件类
 */
export class LegendComponent {
  constructor(containerId = 'legend-container') {
    this.containerId = containerId;
    this.container = null;
    this.isOpen = true;
  }

  /**
   * 创建图例容器
   * @returns {HTMLElement} 容器元素
   */
  create() {
    if (document.getElementById(this.containerId)) {
      this.container = document.getElementById(this.containerId);
      return this.container;
    }

    this.container = document.createElement('div');
    this.container.id = this.containerId;
    this.container.className = 'legend-component';
    this.container.innerHTML = `
      <div class="legend-toggle" id="legend-toggle">
        <span>图例</span>
        <span class="toggle-icon">&minus;</span>
      </div>
      <div class="legend-content" id="legend-content">
        <div class="legend-section">
          <h4 class="legend-title">节点类型</h4>
          <ul class="legend-list">
            <li class="legend-item">
              <span class="legend-color" style="background: #3498db;"></span>
              <span class="legend-text">文件 (File)</span>
            </li>
            <li class="legend-item">
              <span class="legend-color" style="background: #9b59b6;"></span>
              <span class="legend-text">类 (Class)</span>
            </li>
            <li class="legend-item">
              <span class="legend-color" style="background: #e74c3c;"></span>
              <span class="legend-text">函数 (Function)</span>
            </li>
            <li class="legend-item">
              <span class="legend-color" style="background: #2ecc71;"></span>
              <span class="legend-text">导入/依赖 (Import)</span>
            </li>
            <li class="legend-item">
              <span class="legend-color" style="background: #f39c12;"></span>
              <span class="legend-text">变量 (Variable)</span>
            </li>
          </ul>
        </div>

        <div class="legend-section">
          <h4 class="legend-title">连接类型</h4>
          <ul class="legend-list">
            <li class="legend-item">
              <span class="legend-line" style="background: #5d4037;"></span>
              <span class="legend-text">包含/归属关系</span>
            </li>
            <li class="legend-item">
              <span class="legend-line" style="background: #2ecc71;"></span>
              <span class="legend-text">导入/依赖关系</span>
            </li>
            <li class="legend-item">
              <span class="legend-line" style="background: #95a5a6;"></span>
              <span class="legend-text">其他关系</span>
            </li>
          </ul>
        </div>

        <div class="legend-section">
          <h4 class="legend-title">复杂度等级</h4>
          <div class="legend-size-scale">
            <div class="size-scale-item">
              <span class="size-circle size-xs" style="background: #3498db;"></span>
              <span class="size-text">极低复杂度</span>
            </div>
            <div class="size-scale-item">
              <span class="size-circle size-sm" style="background: #3498db;"></span>
              <span class="size-text">低复杂度</span>
            </div>
            <div class="size-scale-item">
              <span class="size-circle size-md" style="background: #3498db;"></span>
              <span class="size-text">中等复杂度</span>
            </div>
            <div class="size-scale-item">
              <span class="size-circle size-lg" style="background: #3498db;"></span>
              <span class="size-text">高复杂度</span>
            </div>
            <div class="size-scale-item">
              <span class="size-circle size-xl" style="background: #3498db;"></span>
              <span class="size-text">极高复杂度</span>
            </div>
          </div>
        </div>

        <div class="legend-section">
          <h4 class="legend-title">交互提示</h4>
          <ul class="legend-list">
            <li class="legend-item">
              <span class="legend-icon">🖱️</span>
              <span class="legend-text">点击节点查看详情</span>
            </li>
            <li class="legend-item">
              <span class="legend-icon">✋</span>
              <span class="legend-text">拖拽节点调整位置</span>
            </li>
            <li class="legend-item">
              <span class="legend-icon">🔍</span>
              <span class="legend-text">鼠标悬停显示更多信息</span>
            </li>
            <li class="legend-item">
              <span class="legend-icon">🦜</span>
              <span class="legend-text">双击空白处重置布局</span>
            </li>
          </ul>
        </div>
      </div>
    `;

    // 附加样式
    this._attachStyles();

    // 添加折叠/展开功能
    this._addToggleHandler();

    return this.container;
  }

  /**
   * 附加样式
   */
  _attachStyles() {
    const styleId = 'legend-styles';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .legend-component {
        background: var(--panel-bg, #16213e);
        border: 1px solid var(--border-color, #2a2a4a);
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        font-size: 0.85rem;
        width: 240px;
        transition: all 0.3s ease;
      }

      .legend-toggle {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 14px;
        cursor: pointer;
        background: var(--accent-color, #0f3460);
        border-bottom: 1px solid var(--border-color, #2a2a4a);
        transition: background 0.2s;
      }

      .legend-toggle:hover {
        background: rgba(52, 152, 219, 0.2);
      }

      .legend-toggle span:first-child {
        font-weight: 600;
        color: #e0e0e0;
        font-size: 0.9rem;
      }

      .toggle-icon {
        font-size: 1.2rem;
        color: #888;
        transition: transform 0.3s ease;
      }

      .legend-content {
        max-height: 400px;
        overflow-y: auto;
        padding: 12px;
        transition: max-height 0.3s ease-out, padding 0.3s ease-out;
      }

      .legend-content.collapsed {
        max-height: 0;
        padding: 0;
        overflow: hidden;
      }

      .legend-section {
        margin-bottom: 14px;
      }

      .legend-section:last-child {
        margin-bottom: 0;
      }

      .legend-title {
        font-size: 0.75rem;
        text-transform: uppercase;
        color: #888;
        margin: 0 0 8px 0;
        padding-bottom: 6px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        letter-spacing: 0.5px;
      }

      .legend-list {
        list-style: none;
        padding: 0;
        margin: 0;
      }

      .legend-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 4px 0;
        font-size: 0.8rem;
        color: var(--text-color, #e0e0e0);
        line-height: 1.4;
      }

      .legend-color {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.2);
        flex-shrink: 0;
      }

      .legend-line {
        width: 24px;
        height: 4px;
        border-radius: 2px;
        flex-shrink: 0;
      }

      .legend-icon {
        font-size: 1rem;
        flex-shrink: 0;
      }

      .legend-size-scale {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .size-scale-item {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .size-circle {
        border-radius: 50%;
        flex-shrink: 0;
      }

      .size-xs { width: 8px; height: 8px; }
      .size-sm { width: 12px; height: 12px; }
      .size-md { width: 18px; height: 18px; }
      .size-lg { width: 26px; height: 26px; }
      .size-xl { width: 34px; height: 34px; }

      .legend-text {
        word-break: break-word;
      }

      /* Scrollbar */
      .legend-content::-webkit-scrollbar {
        width: 6px;
      }

      .legend-content::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.2);
      }

      .legend-content::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.2);
        border-radius: 3px;
      }

      .legend-content::-webkit-scrollbar-thumb:hover {
        background: rgba(255, 255, 255, 0.3);
      }

      /* Dark theme */
      [data-theme="dark"] .legend-component {
        background: #16213e;
        border-color: #2a2a4a;
      }

      [data-theme="dark"] .legend-text {
        color: #e0e0e0;
      }

      /* Responsive */
      @media (max-width: 768px) {
        .legend-component {
          width: 100%;
        }
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * 添加折叠/展开处理器
   */
  _addToggleHandler() {
    const toggle = document.getElementById('legend-toggle');
    const content = document.getElementById('legend-content');

    if (toggle && content) {
      toggle.addEventListener('click', () => {
        this.isOpen = !this.isOpen;
        if (this.isOpen) {
          content.classList.remove('collapsed');
          document.querySelector('.toggle-icon').textContent = '−';
        } else {
          content.classList.add('collapsed');
          document.querySelector('.toggle-icon').textContent = '+';
        }
      });
    }
  }

  /**
   * 切换显示状态
   */
  toggle() {
    this.isOpen = !this.isOpen;
    const content = document.getElementById('legend-content');
    const toggleIcon = document.querySelector('.toggle-icon');

    if (content) {
      if (this.isOpen) {
        content.classList.remove('collapsed');
        if (toggleIcon) toggleIcon.textContent = '−';
      } else {
        content.classList.add('collapsed');
        if (toggleIcon) toggleIcon.textContent = '+';
      }
    }
  }

  /**
   * 显示图例
   */
  show() {
    this.isOpen = true;
    const content = document.getElementById('legend-content');
    const toggleIcon = document.querySelector('.toggle-icon');

    if (content) {
      content.classList.remove('collapsed');
    }
    if (toggleIcon) toggleIcon.textContent = '−';
  }

  /**
   * 隐藏图例
   */
  hide() {
    this.isOpen = false;
    const content = document.getElementById('legend-content');
    const toggleIcon = document.querySelector('.toggle-icon');

    if (content) {
      content.classList.add('collapsed');
    }
    if (toggleIcon) toggleIcon.textContent = '+';
  }

  /**
   * 销毁图例
   */
  destroy() {
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
    this.container = null;
  }

  /**
   * 获取容器元素
   * @returns {HTMLElement|null}
   */
  getContainer() {
    return this.container;
  }
}

/**
 * 默认导出
 */
export default LegendComponent;
