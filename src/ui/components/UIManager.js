/**
 * UI 管理器
 * 整合所有 UI 组件
 */

import NodeDetailsPopup from './NodeDetailsPopup.js';
import EdgeHighlightManager from './EdgeHighlightManager.js';
import LegendComponent from './LegendComponent.js';
import ThemeManager from './ThemeManager.js';
import HelpComponent from './HelpComponent.js';

/**
 * UI 管理器类
 */
export class UIManager {
  constructor() {
    this.nodeDetailsPopup = null;
    this.edgeHighlightManager = null;
    this.legendComponent = null;
    this.themeManager = null;
    this.helpComponent = null;
    this.svg = null;
  }

  /**
   * 初始化所有 UI 组件
   * @param {HTMLElement} svgElement - SVG 元素
   */
  init(svgElement = null) {
    this.svg = svgElement;
    this.nodeDetailsPopup = new NodeDetailsPopup();
    this.edgeHighlightManager = new EdgeHighlightManager(svgElement);
    this.legendComponent = new LegendComponent();
    this.themeManager = new ThemeManager('dark');
    this.helpComponent = new HelpComponent();

    // 初始化主题
    this.themeManager.init();

    // 创建并添加组件到文档
    this._setupComponents();
    this._setupEventListeners();
  }

  /**
   * 设置组件
   */
  _setupComponents() {
    // 创建图例
    const legendContainer = this.legendComponent.create();
    if (legendContainer) {
      document.body.appendChild(legendContainer);
    }

    // 创建帮助按钮
    const helpContainer = document.createElement('div');
    helpContainer.appendChild(this.helpComponent.create());
    document.body.appendChild(helpContainer);

    // 创建主题切换按钮
    const themeBtnContainer = this.themeManager.createThemeToggleBtn ?
      this.themeManager.createThemeToggleBtn() : document.createElement('div');
    document.body.appendChild(themeBtnContainer);

    // 设置主题按钮
    const themeBtn = document.getElementById('theme-toggle-btn');
    const themeIcon = document.getElementById('theme-icon');
    if (themeBtn && themeIcon) {
      this.themeManager.setToggleElement(themeBtn, themeIcon);
    }

    // 创建节点详情弹出框
    this.nodeDetailsPopup.create();
  }

  /**
   * 设置事件监听
   */
  _setupEventListeners() {
    // 主题切换
    document.addEventListener('theme-change', (e) => {
      console.log('Theme changed to:', e.detail.theme);
    });

    // 节点点击 - 显示详情
    document.addEventListener('node-selected', (e) => {
      this.nodeDetailsPopup.show(e.detail.node, e.detail.event);
    });

    // 边高亮连接
    document.addEventListener('node-highlight-connection', (e) => {
      if (this.edgeHighlightManager && this.svg) {
        this.edgeHighlightManager.highlightConnections(e.detail.id, []);
      }
    });

    // 边显示路径
    document.addEventListener('node-show-path', (e) => {
      if (this.edgeHighlightManager && this.svg) {
        // 这里需要传入实际的 links 和 nodes
        // this.edgeHighlightManager.showPath(sourceId, targetId, links, nodes);
      }
    });
  }

  /**
   * 设置 SVG 元素
   * @param {HTMLElement} svg - SVG 元素
   */
  setSvg(svg) {
    this.svg = svg;
    if (this.edgeHighlightManager) {
      this.edgeHighlightManager.setSvg(svg);
    }
  }

  /**
   * 显示节点详情
   * @param {Object} node - 节点数据
   * @param {Event} event - 鼠标事件
   */
  showNodeDetails(node, event) {
    if (this.nodeDetailsPopup) {
      this.nodeDetailsPopup.show(node, event);
    }
  }

  /**
   * 隐藏节点详情
   */
  hideNodeDetails() {
    if (this.nodeDetailsPopup) {
      this.nodeDetailsPopup.close();
    }
  }

  /**
   * 高亮节点连接
   * @param {string} nodeId - 节点 ID
   * @param {Array} links - 连接数组
   */
  highlightNodeConnections(nodeId, links) {
    if (this.edgeHighlightManager) {
      this.edgeHighlightManager.highlightConnections(nodeId, links);
    }
  }

  /**
   * 清除高亮
   */
  clearHighlight() {
    if (this.edgeHighlightManager) {
      this.edgeHighlightManager.clearHighlight();
    }
  }

  /**
   * 显示帮助
   */
  showHelp() {
    if (this.helpComponent) {
      this.helpComponent.open();
    }
  }

  /**
   * 隐藏帮助
   */
  hideHelp() {
    if (this.helpComponent) {
      this.helpComponent.close();
    }
  }

  /**
   * 切换主题
   */
  toggleTheme() {
    if (this.themeManager) {
      this.themeManager.toggleTheme();
    }
  }

  /**
   * 设置当前主题
   * @param {string} theme - 主题名称
   */
  setTheme(theme) {
    if (this.themeManager) {
      this.themeManager.setTheme(theme);
    }
  }

  /**
   * 获取当前主题
   * @returns {string} 当前主题
   */
  getCurrentTheme() {
    return this.themeManager ? this.themeManager.getCurrentTheme() : 'dark';
  }

  /**
   * 销毁所有组件
   */
  destroy() {
    if (this.nodeDetailsPopup) {
      this.nodeDetailsPopup.destroy();
      this.nodeDetailsPopup = null;
    }
    if (this.edgeHighlightManager) {
      this.edgeHighlightManager = null;
    }
    if (this.legendComponent) {
      this.legendComponent.destroy();
      this.legendComponent = null;
    }
    if (this.themeManager) {
      this.themeManager.destroy();
      this.themeManager = null;
    }
    if (this.helpComponent) {
      this.helpComponent.destroy();
      this.helpComponent = null;
    }
    this.svg = null;
  }
}

/**
 * 默认导出
 */
export default UIManager;
