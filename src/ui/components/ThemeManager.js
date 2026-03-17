/**
 * 主题切换组件
 * 支持深色和浅色主题切换
 */

/**
 * 主题管理器类
 */
export class ThemeManager {
  constructor(defaultTheme = 'dark') {
    this.currentTheme = defaultTheme;
    this.themes = {
      dark: {
        name: '深色主题',
        vars: {
          '--bg-color': '#1a1a2e',
          '--panel-bg': '#16213e',
          '--text-color': '#e0e0e0',
          '--accent-color': '#0f3460',
          '--border-color': '#2a2a4a',
          '--node-file': '#3498db',
          '--node-class': '#9b59b6',
          '--node-function': '#e74c3c',
          '--node-import': '#2ecc71',
          '--link-color': '#95a5a6',
          '--link-hover': '#ffffff',
        }
      },
      light: {
        name: '浅色主题',
        vars: {
          '--bg-color': '#f5f7fa',
          '--panel-bg': '#ffffff',
          '--text-color': '#333333',
          '--accent-color': '#e8ecef',
          '--border-color': '#e4e7eb',
          '--node-file': '#3498db',
          '--node-class': '#9b59b6',
          '--node-function': '#e74c3c',
          '--node-import': '#2ecc71',
          '--link-color': '#7f8c8d',
          '--link-hover': '#333333',
        }
      }
    };

    this.toggleBtn = null;
    this.iconElement = null;
  }

  /**
   * 初始化主题管理器
   * @param {string} initialTheme - 初始主题
   */
  init(initialTheme = null) {
    // 检查 localStorage
    const savedTheme = localStorage.getItem('codeComplexityTheme');
    if (savedTheme && this.themes[savedTheme]) {
      this.currentTheme = savedTheme;
    } else if (initialTheme && this.themes[initialTheme]) {
      this.currentTheme = initialTheme;
    }

    this._applyTheme(this.currentTheme);
    this._setupToggleListener();
  }

  /**
   * 应用主题
   * @param {string} themeName - 主题名称
   */
  _applyTheme(themeName) {
    const theme = this.themes[themeName];
    if (!theme) return;

    // 应用 CSS 变量
    const root = document.documentElement;
    for (const [key, value] of Object.entries(theme.vars)) {
      root.style.setProperty(key, value);
    }

    // 设置 data-theme 属性
    document.documentElement.setAttribute('data-theme', themeName);

    // 保存到 localStorage
    localStorage.setItem('codeComplexityTheme', themeName);

    // 更新当前主题
    this.currentTheme = themeName;

    // 触发主题切换事件
    this._dispatchThemeChangeEvent(themeName);
  }

  /**
   * 切换主题
   */
  toggleTheme() {
    const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
    this._applyTheme(newTheme);

    // 更新切换按钮状态
    if (this.iconElement) {
      this.iconElement.textContent = newTheme === 'dark' ? '🌙' : '☀️';
    }
  }

  /**
   * 设置主题
   * @param {string} themeName - 目标主题
   */
  setTheme(themeName) {
    if (!this.themes[themeName]) return;
    this._applyTheme(themeName);

    // 更新切换按钮状态
    if (this.iconElement) {
      this.iconElement.textContent = themeName === 'dark' ? '🌙' : '☀️';
    }
  }

  /**
   * 设置切换按钮元素
   * @param {HTMLElement} btn - 按钮元素
   * @param {HTMLElement} icon - 图标元素
   */
  setToggleElement(btn, icon) {
    this.toggleBtn = btn;
    this.iconElement = icon;
  }

  /**
   * 设置监听器
   */
  _setupToggleListener() {
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggleTheme());
    }
  }

  /**
   * 分发主题变化事件
   * @param {string} themeName - 新主题名称
   */
  _dispatchThemeChangeEvent(themeName) {
    const event = new CustomEvent('theme-change', {
      detail: {
        theme: themeName,
        isDark: themeName === 'dark'
      },
      bubbles: true,
      cancelable: true
    });
    document.dispatchEvent(event);
    window.dispatchEvent(event);
  }

  /**
   * 获取当前主题
   * @returns {string} 当前主题名称
   */
  getCurrentTheme() {
    return this.currentTheme;
  }

  /**
   * 是否为深色主题
   * @returns {boolean} 是否为深色主题
   */
  isDark() {
    return this.currentTheme === 'dark';
  }

  /**
   * 获取所有可用主题
   * @returns {Object} 主题对象
   */
  getThemes() {
    return this.themes;
  }

  /**
   * 销毁主题管理器
   */
  destroy() {
    if (this.toggleBtn) {
      this.toggleBtn.removeEventListener('click', () => this.toggleTheme());
    }
    this.toggleBtn = null;
    this.iconElement = null;
  }
}

/**
 * 创建主题切换按钮
 * @param {string} containerId - 容器 ID
 * @returns {HTMLElement} 按钮元素
 */
export function createThemeToggleBtn(containerId = 'theme-toggle-container') {
  const container = document.createElement('div');
  container.id = containerId;
  container.className = 'theme-toggle-container';

  const btn = document.createElement('button');
  btn.className = 'theme-toggle-btn';
  btn.id = 'theme-toggle-btn';
  btn.title = '切换主题';
  btn.innerHTML = '<span class="theme-icon" id="theme-icon">🌙</span>';

  container.appendChild(btn);

  // 附加样式
  const styleId = 'theme-toggle-styles';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .theme-toggle-container {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 1500;
      }

      .theme-toggle-btn {
        width: 48px;
        height: 48px;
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

      .theme-toggle-btn:hover {
        transform: translateY(-2px) scale(1.1);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
      }

      .theme-toggle-btn:active {
        transform: translateY(0) scale(0.95);
      }

      .theme-icon {
        font-size: 1.5rem;
        transition: transform 0.5s ease;
      }

      .theme-toggle-btn:hover .theme-icon {
        transform: rotate(15deg);
      }

      /* Responsive */
      @media (max-width: 768px) {
        .theme-toggle-container {
          bottom: 16px;
          right: 16px;
        }

        .theme-toggle-btn {
          width: 40px;
          height: 40px;
        }

        .theme-icon {
          font-size: 1.2rem;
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
export default ThemeManager;
