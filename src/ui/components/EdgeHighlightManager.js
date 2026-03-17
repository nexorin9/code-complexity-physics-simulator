/**
 * 边高亮组件
 * 实现边点击高亮和路径显示功能
 */

/**
 * 边高亮管理器类
 */
export class EdgeHighlightManager {
  constructor(svgElement) {
    this.svg = svgElement;
    this.highlightedLinks = new Set();
    this.highlightedNodes = new Set();
    this.hoveredLink = null;
    thispaths = [];
  }

  /**
   * 高亮连接到指定节点的所有边
   * @param {string} nodeId - 节点 ID
   * @param {Array} links - 所有链接数组
   */
  highlightConnections(nodeId, links) {
    this.clearHighlight();

    // 找到与指定节点连接的所有边
    const connectedLinks = links.filter(
      link => link.source === nodeId || link.target === nodeId
    );

    connectedLinks.forEach(link => {
      this.highlightedLinks.add(link);
      this._highlightLinkElement(link);
    });

    // 也高亮节点本身
    this.highlightNode(nodeId);
  }

  /**
   * 高亮显示指定节点
   * @param {string} nodeId - 节点 ID
   */
  highlightNode(nodeId) {
    this.highlightedNodes.add(nodeId);
    this._highlightNodeElement(nodeId);
  }

  /**
   * 取消高亮
   */
  clearHighlight() {
    this.highlightedLinks.forEach(link => this._unhighlightLinkElement(link));
    this.highlightedLinks.clear();

    this.highlightedNodes.forEach(nodeId => this._unhighlightNodeElement(nodeId));
    this.highlightedNodes.clear();
  }

  /**
   * 显示两个节点之间的最短路径
   * @param {string} sourceId - 源节点 ID
   * @param {string} targetId - 目标节点 ID
   * @param {Array} links - 所有链接数组
   * @param {Array} nodes - 所有节点数组
   */
  showPath(sourceId, targetId, links, nodes) {
    this.clearHighlight();

    // 使用 BFS 查找最短路径
    const path = this._findShortestPath(sourceId, targetId, links, nodes);

    if (path && path.length > 0) {
      thispaths = path;

      // 高亮路径上的所有节点和边
      path.forEach((nodeId, index) => {
        this.highlightNode(nodeId);

        // 高亮节点之间的边
        if (index < path.length - 1) {
          const link = links.find(
            l => (l.source === nodeId && l.target === path[index + 1]) ||
                 (l.target === nodeId && l.source === path[index + 1])
          );
          if (link) {
            this.highlightedLinks.add(link);
            this._highlightLinkElement(link);
          }
        }
      });
    }
  }

  /**
   * BFS 查找最短路径
   * @param {string} source - 源节点
   * @param {string} target - 目标节点
   * @param {Array} links - 所有链接
   * @param {Array} nodes - 所有节点
   * @returns {Array|null} 路径数组
   */
  _findShortestPath(source, target, links, nodes) {
    // 构建邻接表
    const adjacency = new Map();
    nodes.forEach(node => adjacency.set(node.id, []));

    links.forEach(link => {
      const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
      const targetId = typeof link.target === 'object' ? link.target.id : link.target;

      if (!adjacency.has(sourceId)) adjacency.set(sourceId, []);
      if (!adjacency.has(targetId)) adjacency.set(targetId, []);

      adjacency.get(sourceId).push(targetId);
      adjacency.get(targetId).push(sourceId);
    });

    // BFS
    const queue = [[source]];
    const visited = new Set([source]);

    while (queue.length > 0) {
      const path = queue.shift();
      const current = path[path.length - 1];

      if (current === target) {
        return path;
      }

      const neighbors = adjacency.get(current) || [];
      neighbors.forEach(neighbor => {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push([...path, neighbor]);
        }
      });
    }

    return null;
  }

  /**
   * 高亮边元素
   * @param {Object} link - 边数据
   */
  _highlightLinkElement(link) {
    const linkId = this._getLinkId(link);
    const element = document.querySelector(`.link[data-id="${linkId}"]`);

    if (element) {
      element.classList.add('highlighted-link');
      element.style.stroke = '#f1c40f';
      element.style.strokeWidth = '3px';
      element.style.opacity = '1';
    }
  }

  /**
   * 取消高亮边元素
   * @param {Object} link - 边数据
   */
  _unhighlightLinkElement(link) {
    const linkId = this._getLinkId(link);
    const element = document.querySelector(`.link[data-id="${linkId}"]`);

    if (element) {
      element.classList.remove('highlighted-link');
      element.style.stroke = this._getLinkColor(link);
      element.style.strokeWidth = '1.5px';
      element.style.opacity = '0.6';
    }
  }

  /**
   * 高亮节点元素
   * @param {string} nodeId - 节点 ID
   */
  _highlightNodeElement(nodeId) {
    const element = document.querySelector(`.node[data-id="${nodeId}"] circle`);

    if (element) {
      element.style.stroke = '#f1c40f';
      element.style.strokeWidth = '3px';
    }

    // 高亮标签
    const label = document.querySelector(`.node[data-id="${nodeId}"] text`);
    if (label) {
      label.style.fill = '#f1c40f';
      label.style.fontWeight = 'bold';
    }
  }

  /**
   * 取消高亮节点元素
   * @param {string} nodeId - 节点 ID
   */
  _unhighlightNodeElement(nodeId) {
    const element = document.querySelector(`.node[data-id="${nodeId}"] circle`);

    if (element) {
      element.style.stroke = '#fff';
      element.style.strokeWidth = '2px';
    }

    // 恢复标签样式
    const label = document.querySelector(`.node[data-id="${nodeId}"] text`);
    if (label) {
      label.style.fill = '#e0e0e0';
      label.style.fontWeight = 'normal';
    }
  }

  /**
   * 获取边的唯一 ID
   * @param {Object} link - 边数据
   * @returns {string} 边 ID
   */
  _getLinkId(link) {
    const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
    const targetId = typeof link.target === 'object' ? link.target.id : link.target;
    return `${sourceId}-${targetId}`;
  }

  /**
   * 获取边的颜色
   * @param {Object} link - 边数据
   * @returns {string} 颜色值
   */
  _getLinkColor(link) {
    if (link.type === 'contains') return '#5d4037';
    if (link.type === 'imports') return '#2ecc71';
    return '#95a5a6';
  }

  /**
   * 鼠标悬停时高亮边
   * @param {Object} link - 边数据
   */
  hoverLink(link) {
    if (this.hoveredLink) {
      this._unhoverLink(this.hoveredLink);
    }
    this.hoveredLink = link;
    this._hoverLinkElement(link);
  }

  /**
   * 鼠标离开时取消边的悬停效果
   */
  unhoverLink() {
    if (this.hoveredLink) {
      this._unhoverLink(this.hoveredLink);
      this.hoveredLink = null;
    }
  }

  /**
   * 悬停边元素
   * @param {Object} link - 边数据
   */
  _hoverLinkElement(link) {
    const linkId = this._getLinkId(link);
    const element = document.querySelector(`.link[data-id="${linkId}"]`);

    if (element && !this.highlightedLinks.has(link)) {
      element.style.stroke = '#fff';
      element.style.strokeWidth = '2px';
      element.style.opacity = '1';
    }
  }

  /**
   * 取消边的悬停效果
   * @param {Object} link - 边数据
   */
  _unhoverLink(link) {
    const linkId = this._getLinkId(link);
    const element = document.querySelector(`.link[data-id="${linkId}"]`);

    if (element && !this.highlightedLinks.has(link)) {
      element.style.stroke = this._getLinkColor(link);
      element.style.strokeWidth = '1.5px';
      element.style.opacity = '0.6';
    }
  }

  /**
   * 设置 SVG 元素
   * @param {HTMLElement} svg - SVG 元素
   */
  setSvg(svg) {
    this.svg = svg;
  }
}

/**
 * 默认导出
 */
export default EdgeHighlightManager;
