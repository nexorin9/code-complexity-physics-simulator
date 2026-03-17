/**
 * 节点详情弹出框组件
 * 显示选中节点的详细信息
 */

/**
 * 节点详情弹出框类
 */
export class NodeDetailsPopup {
  constructor() {
    this.element = null;
    this.isOpen = false;
    this.currentNode = null;
    this.position = { x: 0, y: 0 };
  }

  /**
   * 创建弹出框元素
   * @returns {HTMLElement} 弹出框 DOM 元素
   */
  create() {
    if (this.element) return this.element;

    this.element = document.createElement('div');
    this.element.id = 'node-details-popup';
    this.element.className = 'node-details-popup';
    this.element.innerHTML = `
      <div class="node-details-header">
        <h3 id="popup-title">节点详情</h3>
        <button class="popup-close" id="popup-close-btn">&times;</button>
      </div>
      <div class="node-details-content">
        <div class="detail-row">
          <span class="detail-label">ID:</span>
          <span class="detail-value" id="popup-id">-</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">类型:</span>
          <span class="detail-value" id="popup-type">-</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">复杂度:</span>
          <span class="detail-value" id="popup-complexity">-</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">文件:</span>
          <span class="detail-value" id="popup-file">-</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">行数:</span>
          <span class="detail-value" id="popup-linecount">-</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">方法数:</span>
          <span class="detail-value" id="popup-methods">-</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">依赖数:</span>
          <span class="detail-value" id="popup-dependencies">-</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">参数数:</span>
          <span class="detail-value" id="popup-params">-</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">环路复杂度:</span>
          <span class="detail-value" id="popup-cyclomatic">-</span>
        </div>
      </div>
      <div class="node-details-actions">
        <button class="btn-action" id="popup-highlight-connect">高亮连接</button>
        <button class="btn-action" id="popup-show-path">显示路径</button>
      </div>
    `;

    // 附加样式
    this._attachStyles();

    return this.element;
  }

  /**
   * 附加样式
   */
  _attachStyles() {
    const styleId = 'node-details-popup-styles';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .node-details-popup {
        position: absolute;
        background: var(--panel-bg, #16213e);
        border: 1px solid var(--border-color, #2a2a4a);
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
        min-width: 280px;
        max-width: 320px;
        max-height: 90vh;
        overflow-y: auto;
        z-index: 2000;
        animation: popupSlideIn 0.2s ease-out;
      }

      @keyframes popupSlideIn {
        from {
          opacity: 0;
          transform: translateY(-10px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .node-details-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        border-bottom: 1px solid var(--border-color, #2a2a4a);
      }

      .node-details-header h3 {
        font-size: 0.95rem;
        font-weight: 600;
        color: var(--text-color, #e0e0e0);
        margin: 0;
      }

      .popup-close {
        background: none;
        border: none;
        color: #888;
        font-size: 1.4rem;
        cursor: pointer;
        padding: 0;
        line-height: 1;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
        transition: all 0.2s;
      }

      .popup-close:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #fff;
      }

      .node-details-content {
        padding: 12px 16px;
      }

      .detail-row {
        display: flex;
        justify-content: space-between;
        padding: 6px 0;
        font-size: 0.85rem;
        border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      }

      .detail-row:last-child {
        border-bottom: none;
      }

      .detail-label {
        color: #888;
        font-size: 0.8rem;
      }

      .detail-value {
        color: var(--text-color, #e0e0e0);
        word-break: break-all;
        text-align: right;
        font-family: monospace;
      }

      .node-details-actions {
        display: flex;
        gap: 8px;
        padding: 12px 16px;
        border-top: 1px solid var(--border-color, #2a2a4a);
      }

      .btn-action {
        flex: 1;
        padding: 6px 12px;
        border: none;
        border-radius: 4px;
        background: var(--accent-color, #0f3460);
        color: var(--text-color, #e0e0e0);
        font-size: 0.8rem;
        cursor: pointer;
        transition: all 0.2s;
      }

      .btn-action:hover {
        background: var(--node-file, #3498db);
        transform: translateY(-1px);
      }

      .btn-action:active {
        transform: translateY(0);
      }

      /* Scrollbar styling */
      .node-details-popup::-webkit-scrollbar {
        width: 6px;
      }

      .node-details-popup::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.2);
      }

      .node-details-popup::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.2);
        border-radius: 3px;
      }

      .node-details-popup::-webkit-scrollbar-thumb:hover {
        background: rgba(255, 255, 255, 0.3);
      }

      /* Dark theme adjustments */
      [data-theme="dark"] .node-details-popup {
        background: #16213e;
        border-color: #2a2a4a;
      }

      [data-theme="dark"] .detail-label {
        color: #888;
      }

      [data-theme="dark"] .detail-value {
        color: #e0e0e0;
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * 显示弹出框
   * @param {Object} node - 节点数据
   * @param {Event} event - 鼠标事件
   */
  show(node, event) {
    this.create();
    this.currentNode = node;
    this.isOpen = true;

    // 更新内容
    this._updateContent(node);

    // 设置位置
    this._setPosition(event);

    // 添加到文档
    document.body.appendChild(this.element);

    // 添加关闭事件
    this._addCloseHandlers();
  }

  /**
   * 更新弹出框内容
   * @param {Object} node - 节点数据
   */
  _updateContent(node) {
    const typeMap = {
      file: '文件',
      class: '类',
      function: '函数',
      method: '方法',
      import: '导入',
      variable: '变量',
      module: '模块'
    };

    document.getElementById('popup-id').textContent = node.id || '-';
    document.getElementById('popup-type').textContent = typeMap[node.type] || node.type || '-';
    document.getElementById('popup-complexity').textContent = node.complexity != null ? node.complexity.toFixed(2) : '-';
    document.getElementById('popup-file').textContent = node.file || node.path || '-';
    document.getElementById('popup-linecount').textContent = node.lineCount || node.ast?.lineCount || '-';
    document.getElementById('popup-methods').textContent = node.methodCount || '-';
    document.getElementById('popup-dependencies').textContent = node.dependencyCount || node.importCount || '-';
    document.getElementById('popup-params').textContent = node.parameterCount || node.parameters?.length || '-';
    document.getElementById('popup-cyclomatic').textContent = node.cyclomaticComplexity || '-';
  }

  /**
   * 设置弹出框位置
   * @param {Event} event - 鼠标事件
   */
  _setPosition(event) {
    const margin = 15;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const popupWidth = 320;
    const popupHeight = Math.min(400, window.innerHeight - margin * 2);

    let x = event.pageX + margin;
    let y = event.pageY + margin;

    // 右边缘检查
    if (x + popupWidth > viewportWidth - margin) {
      x = event.pageX - popupWidth - margin;
    }

    // 下边缘检查
    if (y + popupHeight > viewportHeight - margin) {
      y = event.pageY - popupHeight - margin;
    }

    // 保证不超出上边界
    y = Math.max(margin, y);

    this.element.style.left = `${x}px`;
    this.element.style.top = `${y}px`;
  }

  /**
   * 添加关闭处理器
   */
  _addCloseHandlers() {
    const closeBtn = document.getElementById('popup-close-btn');
    if (closeBtn) {
      closeBtn.onclick = () => this.close();
    }

    // 点击外部关闭
    this.element.onclick = (e) => e.stopPropagation();
    document.onclick = () => this.close();

    // 关闭按钮事件
    const highlightBtn = document.getElementById('popup-highlight-connect');
    if (highlightBtn) {
      highlightBtn.onclick = (e) => {
        e.stopPropagation();
        this.dispatchCustomEvent('node-highlight-connection', this.currentNode);
      };
    }

    const pathBtn = document.getElementById('popup-show-path');
    if (pathBtn) {
      pathBtn.onclick = (e) => {
        e.stopPropagation();
        this.dispatchCustomEvent('node-show-path', this.currentNode);
      };
    }
  }

  /**
   * 分发自定义事件
   * @param {string} eventName - 事件名称
   * @param {Object} data - 事件数据
   */
  dispatchCustomEvent(eventName, data) {
    const event = new CustomEvent(eventName, {
      detail: data,
      bubbles: true,
      cancelable: true
    });
    document.body.dispatchEvent(event);
  }

  /**
   * 关闭弹出框
   */
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.currentNode = null;
    if (this.element && this.element.parentNode) {
      document.body.removeChild(this.element);
    }
    document.onclick = null;
  }

  /**
   * 更新节点数据（已打开时）
   * @param {Object} node - 新的节点数据
   */
  update(node) {
    if (this.isOpen && this.currentNode) {
      this._updateContent(node);
      this.currentNode = node;
    }
  }

  /**
   * 销毁弹出框
   */
  destroy() {
    this.close();
    this.element = null;
  }
}

/**
 * 默认导出
 */
export default NodeDetailsPopup;
