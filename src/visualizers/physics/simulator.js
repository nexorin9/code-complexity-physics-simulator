import * as d3 from 'd3';

/**
 * 物理模拟器类
 * 使用 D3.js forceSimulation 实现代码复杂度的物理可视化
 */
export class PhysicsSimulator {
  /**
   * @param {Object} options - 模拟器配置选项
   * @param {number} options.width - 画布宽度
   * @param {number} options.height - 画布高度
   * @param {number} options.charge - 节点电荷（负值表示排斥）
   * @param {number} options.linkDistance - 连接距离
   * @param {number} options.gravity - 重力强度
   * @param {number} options.collideRadius - 碰撞半径
   */
  constructor(options = {}) {
    this.width = options.width || 800;
    this.height = options.height || 600;
    this.charge = options.charge ?? -300;
    this.linkDistance = options.linkDistance ?? 50;
    this.gravity = options.gravity ?? 0.05;
    this.collideRadius = options.collideRadius ?? 5;

    this.simulation = null;
    this.nodes = [];
    this.links = [];
    this.forceX = null;
    this.forceY = null;
    this.forceCollide = null;
    this.forceLink = null;
    this.forceCharge = null;

    this.tickCallbacks = [];
  }

  /**
   * 定义节点属性
   * @param {Array} nodes - 节点数组
   * @returns {this}
   */
  setNodes(nodes) {
    this.nodes = nodes.map((node, index) => ({
      id: node.id || `node-${index}`,
      label: node.label || node.id,
      size: node.size || 10,
      color: node.color || this._getColorByType(node.type),
      type: node.type || 'module',
      charge: node.charge,
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      fixed: false,
      vx: 0,
      vy: 0,
      ...node,
    }));
    return this;
  }

  /**
   * 定义边属性
   * @param {Array} links - 边数组
   * @returns {this}
   */
  setLinks(links) {
    this.links = links.map((link, index) => ({
      source: link.source,
      target: link.target,
      strength: link.strength || 0.5,
      length: link.length || this.linkDistance,
      value: link.value || 1,
      ...link,
    }));
    return this;
  }

  /**
   * 根据节点类型获取默认颜色
   * @param {string} type - 节点类型
   * @returns {string} 颜色值
   */
  _getColorByType(type) {
    const colors = {
      module: '#3498db',
      class: '#9b59b6',
      function: '#e74c3c',
      variable: '#f1c40f',
      import: '#2ecc71',
      dependency: '#34495e',
    };
    return colors[type] || '#7f8c8d';
  }

  /**
   * 配置物理参数
   * @param {Object} params - 物理参数
   * @returns {this}
   */
  configurePhysics(params = {}) {
    if (params.charge !== undefined) this.charge = params.charge;
    if (params.linkDistance !== undefined) this.linkDistance = params.linkDistance;
    if (params.gravity !== undefined) this.gravity = params.gravity;
    if (params.collideRadius !== undefined) this.collideRadius = params.collideRadius;
    return this;
  }

  /**
   * 初始化 simulation
   * @returns {this}
   */
  initSimulation() {
    // 创建各种力
    this.forceX = d3.forceX(this.width / 2).strength(this.gravity);
    this.forceY = d3.forceY(this.height / 2).strength(this.gravity);
    this.forceCollide = d3.forceCollide(this.collideRadius);
    this.forceLink = d3.forceLink(this.links)
      .id(d => d.id)
      .distance(d => d.length || this.linkDistance)
      .strength(d => d.strength || 0.5);
    this.forceCharge = d3.forceManyBody().strength(this.charge);

    // 创建 simulation
    this.simulation = d3.forceSimulation(this.nodes)
      .force('charge', this.forceCharge)
      .force('collide', this.forceCollide)
      .force('link', this.forceLink)
      .force('x', this.forceX)
      .force('y', this.forceY);

    // 注册 tick 回调
    this.simulation.on('tick', () => this._onTick());

    return this;
  }

  /**
   * Tick 事件处理
   */
  _onTick() {
    // 执行所有回调
    this.tickCallbacks.forEach(callback => callback(this.nodes, this.links));
  }

  /**
   * 注册 tick 回调
   * @param {Function} callback - 回调函数，接收 nodes 和 links
   * @returns {this}
   */
  onTick(callback) {
    this.tickCallbacks.push(callback);
    return this;
  }

  /**
   * 停止模拟
   * @returns {this}
   */
  stop() {
    if (this.simulation) {
      this.simulation.stop();
    }
    return this;
  }

  /**
   * 重启模拟
   * @returns {this}
   */
  restart() {
    if (this.simulation) {
      this.simulation.alpha(1).restart();
    }
    return this;
  }

  /**
   * 重置布局
   * @returns {this}
   */
  reset() {
    if (this.simulation) {
      this.simulation.alpha(1).restart();
    }
    return this;
  }

  /**
   * 获取当前模拟状态
   * @returns {Object} 状态对象
   */
  getState() {
    return {
      nodes: this.nodes,
      links: this.links,
      height: this.height,
      width: this.width,
      charge: this.charge,
      linkDistance: this.linkDistance,
      gravity: this.gravity,
    };
  }

  /**
   * 将节点固定在特定位置
   * @param {string|Object} node - 节点 ID 或节点对象
   * @param {number} x - X 坐标
   * @param {number} y - Y 坐标
   * @returns {this}
   */
  fixed(node, x, y) {
    const nodeId = typeof node === 'string' ? node : node.id;
    const nodeObj = this.nodes.find(n => n.id === nodeId);
    if (nodeObj) {
      nodeObj.fx = x;
      nodeObj.fy = y;
      nodeObj.fixed = true;
    }
    return this;
  }

  /**
   * 解除节点固定
   * @param {string|Object} node - 节点 ID 或节点对象
   * @returns {this}
   */
  unfixed(node) {
    const nodeId = typeof node === 'string' ? node : node.id;
    const nodeObj = this.nodes.find(n => n.id === nodeId);
    if (nodeObj) {
      delete nodeObj.fx;
      delete nodeObj.fy;
      nodeObj.fixed = false;
    }
    return this;
  }

  /**
   * 为节点添加力
   * @param {string|Object} node - 节点 ID 或节点对象
   * @param {number} fx - X 方向的力
   * @param {number} fy - Y 方向的力
   * @returns {this}
   */
  applyForce(node, fx, fy) {
    const nodeId = typeof node === 'string' ? node : node.id;
    const nodeObj = this.nodes.find(n => n.id === nodeId);
    if (nodeObj) {
      nodeObj.vx += fx;
      nodeObj.vy += fy;
    }
    return this;
  }

  /**
   * 设置ForceX
   * @param {number} x - 目标X位置（默认为画布中心）
   * @param {number} strength - 力的强度
   * @returns {this}
   */
  forceX(x, strength) {
    if (this.forceX) {
      this.forceX.x(x || this.width / 2).strength(strength || this.gravity);
    }
    return this;
  }

  /**
   * 设置ForceY
   * @param {number} y - 目标Y位置（默认为画布中心）
   * @param {number} strength - 力的强度
   * @returns {this}
   */
  forceY(y, strength) {
    if (this.forceY) {
      this.forceY.y(y || this.height / 2).strength(strength || this.gravity);
    }
    return this;
  }

  /**
   * 设置ForceCollide
   * @param {number} radius - 碰撞半径
   * @returns {this}
   */
  forceCollide(radius) {
    if (this.forceCollide) {
      this.forceCollide.radius(radius || this.collideRadius);
    }
    return this;
  }

  /**
   * 设置ForceLink
   * @param {Array} links - 边数组
   * @param {number} distance - 连接距离
   * @param {number} strength - 力的强度
   * @returns {this}
   */
  forceLink(links, distance, strength) {
    if (this.forceLink) {
      this.forceLink
        .links(links || this.links)
        .distance(distance || this.linkDistance)
        .strength(strength || 0.5);
    }
    return this;
  }

  /**
   * 设置ForceManyBody
   * @param {number} strength - 电荷强度
   * @returns {this}
   */
  forceCharge(strength) {
    if (this.forceCharge) {
      this.forceCharge.strength(strength || this.charge);
    }
    return this;
  }

  /**
   * 运行模拟直到指定Tick数
   * @param {number} ticks - 运行的tick数
   * @returns {Promise<void>}
   */
  async run(ticks = 300) {
    return new Promise(resolve => {
      if (!this.simulation) {
        this.initSimulation();
      }
      this.simulation.alpha(1).restart();

      let completed = 0;
      this.simulation.on('tick', () => {
        this.tickCallbacks.forEach(callback => callback(this.nodes, this.links));
        completed++;
        if (completed >= ticks) {
          this.simulation.stop();
          resolve();
        }
      });
    });
  }
}

/**
 * 创建 PhysicsSimulator 实例的便捷函数
 * @param {Object} options - 配置选项
 * @returns {PhysicsSimulator} 模拟器实例
 */
export function createSimulator(options = {}) {
  return new PhysicsSimulator(options);
}

export default PhysicsSimulator;
