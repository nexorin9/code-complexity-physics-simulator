// 自定义力场模块
// 实现代码复杂度相关的特殊物理力
// 包含：重力、排斥、集群等效果

/**
 * 默认力场配置
 */
export const DefaultForceConfig = {
  gravity: {
    enabled: true,
    strength: 0.3,
    threshold: 70, // 复杂度超过此值的节点受重力影响
  },
 排斥: {
    enabled: true,
    strength: 2,
    threshold: 60, // 复杂度超过此值的节点相互排斥
    distance: 100, // 排斥距离
  },
  cluster: {
    enabled: true,
    strength: 0.8,
    threshold: 50, // 复杂度低于此值的节点更容易形成集群
    distance: 40,  // 集群内节点距离
  },
  complexity: {
    // 复杂度到物理属性的映射
    high: { charge: -500, friction: 0.9, damping: 0.95 },     // 高复杂度：强排斥、高阻尼
    medium: { charge: -300, friction: 0.85, damping: 0.9 },   // 中等复杂度
    low: { charge: -150, friction: 0.8, damping: 0.85 },    // 低复杂度：弱排斥、低阻尼
  },
};

/**
 * 计算节点的力场系数（基于复杂度）
 * @param {Object} node - 节点数据
 * @param {Object} config - 力场配置
 * @returns {Object} 力场系数
 */
export function calculateForceCoefficients(node, config = DefaultForceConfig) {
  const complexity = node.complexity || node.complexityScore || 0;
  const size = node.size || 10;

  // 确定复杂度等级
  let complexityLevel;
  if (complexity >= 70 || size >= 35) {
    complexityLevel = 'high';
  } else if (complexity >= 40 || size >= 25) {
    complexityLevel = 'medium';
  } else {
    complexityLevel = 'low';
  }

  // 获取对应等级的默认系数
  const defaultCoeffs = DefaultForceConfig.complexity[complexityLevel];

  // 应用自定义系数（如果有）
  const customCoeffs = {
    charge: node.charge ?? defaultCoeffs.charge,
    friction: node.friction ?? defaultCoeffs.friction,
    damping: node.damping ?? defaultCoeffs.damping,
    mass: node.mass ?? (1 + complexity / 20), // 质量随复杂度增加
  };

  return {
    complexityLevel,
    complexity,
    ...customCoeffs,
  };
}

/**
 * 创建重力力场
 * 高复杂度节点更难移动（类似被"重力"拉住）
 * @param {Object} config - 重力配置
 * @returns {Function} D3 force 函数
 */
export function createGravityForce(config = {}) {
  const settings = { ...DefaultForceConfig.gravity, ...config };
  let nodes = [];
  let width = 800;
  let height = 600;

  function force(alpha) {
    const strength = settings.strength * alpha;

    for (const node of nodes) {
      const coefficients = calculateForceCoefficients(node);
      const complexity = coefficients.complexity;

      // 只有高复杂度节点受重力影响
      if (complexity < settings.threshold) continue;

      // 计算到中心的距离
      const centerX = width / 2;
      const centerY = height / 2;
      const dx = centerX - node.x;
      const dy = centerY - node.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // 距离越远，拉力越大（类似重力）
      // 但复杂度越高，抗重力能力越强（质量大）
      const forceMagnitude = strength * (distance / 100) / coefficients.mass;

      if (distance > 0) {
        node.vx += (dx / distance) * forceMagnitude;
        node.vy += (dy / distance) * forceMagnitude;
      }

      // 速度阻尼（高复杂度节点更难移动）
      const damping = Math.min(1, coefficients.damping + (100 - complexity) / 200);
      node.vx *= damping;
      node.vy *= damping;
    }
  }

  force.initialize = (newNodes) => {
    nodes = newNodes;
  };

  force.width = function (w) {
    width = w;
    return force;
  };

  force.height = function (h) {
    height = h;
    return force;
  };

  return force;
}

/**
 * 创建高复杂度排斥力场
 * 高复杂度节点相互排斥，暗示这些节点可能需要重构
 * @param {Object} config - 排斥力配置
 * @returns {Function} D3 force 函数
 */
export function createRepulsionForce(config = {}) {
  const settings = { ...DefaultForceConfig.排斥, ...config };
  let nodes = [];

  function force(alpha) {
    const strength = settings.strength * alpha;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const nodeA = nodes[i];
        const nodeB = nodes[j];

        const coefA = calculateForceCoefficients(nodeA);
        const coefB = calculateForceCoefficients(nodeB);

        // 只有两个节点都是高复杂度时才产生强排斥
        if (coefA.complexity < settings.threshold && coefB.complexity < settings.threshold) {
          continue;
        }

        // 计算节点间距离
        const dx = nodeA.x - nodeB.x;
        const dy = nodeA.y - nodeB.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const minDistance = settings.distance;

        // 如果距离小于设定值，产生排斥力
        if (distance < minDistance && distance > 0) {
          // 排斥力强度基于两个节点的复杂度乘积
          const complexityProduct = (coefA.complexity / 100) * (coefB.complexity / 100);
          const forceMagnitude = strength * complexityProduct * (minDistance - distance) / minDistance;

          const fx = (dx / distance) * forceMagnitude;
          const fy = (dy / distance) * forceMagnitude;

          // 质量大的节点（高复杂度）移动更慢
          nodeA.vx += fx / coefA.mass;
          nodeA.vy += fy / coefA.mass;
          nodeB.vx -= fx / coefB.mass;
          nodeB.vy -= fy / coefB.mass;
        }
      }
    }
  }

  force.initialize = (newNodes) => {
    nodes = newNodes;
  };

  return force;
}

/**
 * 创建集群力场
 * 紧密耦合的节点（有依赖关系）形成集群
 * @param {Object} config - 集群力配置
 * @param {Array} links - 边数据
 * @returns {Function} D3 force 函数
 */
export function createClusterForce(config = {}, links = []) {
  const settings = { ...DefaultForceConfig.cluster, ...config };
  let nodes = [];

  // 构建邻接表
  function buildAdjacency() {
    const adjacency = new Map();
    nodes.forEach((node) => adjacency.set(node.id, []));

    links.forEach((link) => {
      const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
      const targetId = typeof link.target === 'string' ? link.target : link.target.id;

      if (adjacency.has(sourceId)) {
        adjacency.get(sourceId).push(targetId);
      }
      if (adjacency.has(targetId)) {
        adjacency.get(targetId).push(sourceId);
      }
    });

    return adjacency;
  }

  function force(alpha) {
    const strength = settings.strength * alpha;
    const adjacency = buildAdjacency();

    // 对每个节点，将其向其依赖节点的中心移动
    for (const node of nodes) {
      const neighbors = adjacency.get(node.id);
      if (!neighbors || neighbors.length === 0) continue;

      // 只有当节点复杂度较低时才容易形成集群
      const coefficients = calculateForceCoefficients(node);
      if (coefficients.complexity >= settings.threshold) continue;

      // 计算邻居节点的中心位置
      let sumX = 0;
      let sumY = 0;
      let count = 0;

      for (const neighborId of neighbors) {
        const neighbor = nodes.find((n) => n.id === neighborId);
        if (neighbor) {
          sumX += neighbor.x;
          sumY += neighbor.y;
          count++;
        }
      }

      if (count > 0) {
        const centerX = sumX / count;
        const centerY = sumY / count;

        // 计算到中心的向量
        const dx = centerX - node.x;
        const dy = centerY - node.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // 如果距离大于集群间距，施加引力
        if (distance > settings.distance) {
          const forceMagnitude = strength * (distance - settings.distance) / settings.distance;

          node.vx += (dx / distance) * forceMagnitude;
          node.vy += (dy / distance) * forceMagnitude;
        }
      }
    }
  }

  force.initialize = (newNodes) => {
    nodes = newNodes;
  };

  force.links = function (newLinks) {
    links = newLinks;
    return force;
  };

  return force;
}

/**
 * 创建复杂度分组力场
 * 将节点按复杂度分组，每组在画布的不同区域
 * @param {Object} config - 分组配置
 * @returns {Function} D3 force 函数
 */
export function createGroupingForce(config = {}) {
  const settings = {
    horizontal: true, // 是否水平分组
    ...config,
  };
  let nodes = [];
  let width = 800;
  let height = 600;

  // 定义复杂度分组区域
  function getGroupTargetX(complexity) {
    // 低复杂度在左，中在中，高在右
    if (complexity < 40) return width * 0.25;
    if (complexity < 70) return width * 0.5;
    return width * 0.75;
  }

  function getGroupTargetY(complexity) {
    // 垂直分组：低在上，中在中，高在下
    if (complexity < 40) return height * 0.25;
    if (complexity < 70) return height * 0.5;
    return height * 0.75;
  }

  function force(alpha) {
    const strength = settings.horizontal ? 0.5 : 0.3;
    const targetStrength = strength * alpha;

    for (const node of nodes) {
      const coefficients = calculateForceCoefficients(node);
      const complexity = coefficients.complexity;

      let targetX, targetY;
      if (settings.horizontal) {
        targetX = getGroupTargetX(complexity);
        targetY = height / 2;
      } else {
        targetX = width / 2;
        targetY = getGroupTargetY(complexity);
      }

      const dx = targetX - node.x;
      const dy = targetY - node.y;

      node.vx += dx * targetStrength;
      node.vy += dy * targetStrength;
    }
  }

  force.initialize = (newNodes) => {
    nodes = newNodes;
  };

  force.width = function (w) {
    width = w;
    return force;
  };

  force.height = function (h) {
    height = h;
    return force;
  };

  return force;
}

/**
 * 创建整体复合力场
 * 组合所有自定义力场
 * @param {Object} options - 配置选项
 * @returns {Object} 包含所有力场的配置对象
 */
export function createFullForceSystem(options = {}) {
  const {
    width = 800,
    height = 600,
    gravityConfig = {},
    repulsionConfig = {},
    clusterConfig = {},
    groupingConfig = {},
  } = options;

  return {
    gravity: createGravityForce(gravityConfig)
      .width(width)
      .height(height),
    repulsion: createRepulsionForce(repulsionConfig),
    cluster: createClusterForce(clusterConfig, [])
      .links([]),
    grouping: createGroupingForce(groupingConfig)
      .width(width)
      .height(height),
  };
}

/**
 * 力场分析器
 * 分析节点的力场行为特征
 */
export class ForceFieldAnalyzer {
  /**
   * 分析单个节点的力场特征
   * @param {Object} node - 节点数据
   * @returns {Object} 力场特征
   */
  static analyzeNode(node) {
    const coefficients = calculateForceCoefficients(node);

    return {
      complexityLevel: coefficients.complexityLevel,
      isHighComplexity: coefficients.complexity >= DefaultForceConfig.gravity.threshold,
      isMediumComplexity: coefficients.complexity >= 40 && coefficients.complexity < 70,
      mass: coefficients.mass,
      charge: coefficients.charge,
      damping: coefficients.damping,
      friction: coefficients.friction,
      recommendedBehavior: this._getRecommendedBehavior(coefficients),
    };
  }

  /**
   * 获取节点的推荐行为
   * @param {Object} coefficients - 力场系数
   * @returns {string} 推荐行为
   */
  static _getRecommendedBehavior(coefficients) {
    if (coefficients.complexity >= 70) {
      return 'high-complexity-sugar';
    }
    if (coefficients.complexity >= 40) {
      return 'medium-complexity-moderate';
    }
    if (coefficients.complexity >= 20) {
      return 'low-complexity-stable';
    }
    return 'very-low-complexity-lightweight';
  }

  /**
   * 分析整组图的力场分布
   * @param {Array} nodes - 节点数组
   * @returns {Object} 力场分布统计
   */
  static analyzeGraph(nodes) {
    const stats = {
      total: nodes.length,
      highComplexity: 0,
      mediumComplexity: 0,
      lowComplexity: 0,
      veryLowComplexity: 0,
      totalMass: 0,
      avgCharge: 0,
    };

    for (const node of nodes) {
      const coefficients = calculateForceCoefficients(node);

      if (coefficients.complexity >= 70) {
        stats.highComplexity++;
      } else if (coefficients.complexity >= 40) {
        stats.mediumComplexity++;
      } else if (coefficients.complexity >= 20) {
        stats.lowComplexity++;
      } else {
        stats.veryLowComplexity++;
      }

      stats.totalMass += coefficients.mass;
      stats.avgCharge += coefficients.charge;
    }

    stats.avgCharge = stats.avgCharge / stats.total || 0;

    return stats;
  }
}

/**
 * 创建 CoastSimulator 用的完整力场配置
 * @param {Object} simulator - PhysicsSimulator 实例
 * @param {Object} options - 配置选项
 */
export function applyForceSystemToSimulator(simulator, options = {}) {
  const forceSystem = createFullForceSystem(options);

  // 注册自定义 tick 回调来应用力场
  simulator.onTick((nodes, links) => {
    // 应用各个力场
    forceSystem.gravity.initialize(nodes);
    forceSystem.repulsion.initialize(nodes);
    forceSystem.cluster.initialize(nodes).links(links);
    forceSystem.grouping.initialize(nodes);

    // 执行力计算（需要在 simulation tick 之前）
    // 这里简单模拟，实际 D3 forceSimulation 会自动处理
    forceSystem.gravity();
    forceSystem.repulsion();
    forceSystem.cluster();
    forceSystem.grouping();
  });

  return forceSystem;
}

/**
 * 导出所有力场函数
 */
export default {
  DefaultForceConfig,
  calculateForceCoefficients,
  createGravityForce,
  createRepulsionForce,
  createClusterForce,
  createGroupingForce,
  createFullForceSystem,
  ForceFieldAnalyzer,
  applyForceSystemToSimulator,
};
