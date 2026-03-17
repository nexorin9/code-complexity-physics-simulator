// 性能优化模块
// 提供节点采样、图聚类、聚合模式等功能

import { GraphMapper, NodeType, EdgeType } from './mapper.js';

/**
 * 性能优化配置
 */
export const PerformanceConfig = {
  // 节点采样
  sampling: {
    enabled: true,
    maxNodes: 100, // 最多显示的节点数
   sortBy: 'complexity', // 排序方式：complexity, size, dependencyCount
  },
  // 图聚类
  clustering: {
    enabled: true,
    maxClusterSize: 20, // 聚类后的最大节点数
    minClusterComplexity: 30, // 聚类的最小复杂度阈值
    aggregationMethod: 'avg', // 聚类聚合方式：avg, max, min, sum
  },
  // 聚合模式
  aggregation: {
    enabled: true,
    level: 'module', // 聚合层级：file, module, summary
  },
  // 惰性渲染
  lazyRendering: {
    enabled: true,
    threshold: 50, // 超过此节点数时启用惰性渲染
    zoomThreshold: 0.5, // 缩放比例低于此值时隐藏节点
  },
};

/**
 * 节点采样器
 * 从大量节点中选择最重要的节点
 */
export class NodeSampler {
  constructor(config = {}) {
    this.config = { ...PerformanceConfig.sampling, ...config };
  }

  /**
   * 采样节点
   * @param {Array} nodes - 原始节点数组
   * @param {Array} links - 原始边数组
   * @returns {Object} 包含采样后的 nodes 和 links
   */
  sample(nodes, links) {
    if (!this.config.enabled || nodes.length <= this.config.maxNodes) {
      return { nodes, links };
    }

    // 根据配置排序
    const sortedNodes = this._sortBy(nodes, this.config.sortBy);

    // 取前 N 个节点
    const selectedNodeIds = new Set(sortedNodes.slice(0, this.config.maxNodes).map(n => n.id));

    // 保留至少与选中节点相关的边
    const filteredLinks = links.filter(link => {
      const sourceSelected = selectedNodeIds.has(link.source);
      const targetSelected = selectedNodeIds.has(link.target);
      return sourceSelected && targetSelected;
    });

    const sampledNodes = sortedNodes.slice(0, this.config.maxNodes);

    return {
      nodes: sampledNodes,
      links: filteredLinks,
      metadata: {
        originalCount: nodes.length,
        sampledCount: sampledNodes.length,
        removedCount: nodes.length - sampledNodes.length,
      },
    };
  }

  /**
   * 按属性排序
   */
  _sortBy(nodes, prop) {
    return [...nodes].sort((a, b) => {
      const valA = a[prop] ?? 0;
      const valB = b[prop] ?? 0;
      return valB - valA; // 降序
    });
  }

  /**
   * 设置最大节点数
   */
  setMaxNodes(maxNodes) {
    this.config.maxNodes = maxNodes;
    return this;
  }

  /**
   * 设置排序方式
   */
  setSortBy(sortBy) {
    this.config.sortBy = sortBy;
    return this;
  }
}

/**
 * 图聚类器
 * 将紧密耦合的节点聚类
 */
export class GraphClustering {
  constructor(config = {}) {
    this.config = { ...PerformanceConfig.clustering, ...config };
  }

  /**
   * 执行聚类
   * @param {Array} nodes - 节点数组
   * @param {Array} links - 边数组
   * @returns {Object} 聚类后的图数据
   */
  cluster(nodes, links) {
    if (!this.config.enabled || nodes.length <= this.config.maxClusterSize) {
      return { nodes, links };
    }

    // 构建邻接表
    const adjacency = new Map();
    nodes.forEach(node => adjacency.set(node.id, []));
    links.forEach(link => {
      const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
      const targetId = typeof link.target === 'string' ? link.target : link.target.id;
      if (adjacency.has(sourceId)) adjacency.get(sourceId).push(targetId);
      if (adjacency.has(targetId)) adjacency.get(targetId).push(sourceId);
    });

    // 简单的聚类算法：基于连接密度
    const clusters = this._findClusters(nodes, adjacency);
    const clusteredNodes = this._createClusterNodes(clusters, nodes);
    const clusteredLinks = this._createClusterLinks(clusters, nodes, links);

    return {
      nodes: clusteredNodes,
      links: clusteredLinks,
      metadata: {
        originalCount: nodes.length,
        clusteredCount: clusteredNodes.length,
        clusterCount: clusters.length,
      },
    };
  }

  /**
   * 查找聚类（基于连通分量）
   */
  _findClusters(nodes, adjacency) {
    const visited = new Set();
    const clusters = [];

    for (const node of nodes) {
      if (!visited.has(node.id)) {
        const cluster = this._dfsCluster(node.id, adjacency, visited);
        clusters.push(cluster);
      }
    }

    // 按大小排序，保留最大的 clusters
    clusters.sort((a, b) => b.length - a.length);

    // 如果 clusters 太多，合并小的
    if (clusters.length > this.config.maxClusterSize) {
      const mainClusters = clusters.slice(0, this.config.maxClusterSize - 1);
      const remainingNodes = [];
      for (let i = this.config.maxClusterSize - 1; i < clusters.length; i++) {
        remainingNodes.push(...clusters[i]);
      }
      if (remainingNodes.length > 0) {
        mainClusters.push(remainingNodes);
      }
      return mainClusters;
    }

    return clusters;
  }

  /**
   * DFS 查找连通分量
   */
  _dfsCluster(startId, adjacency, visited) {
    const cluster = [];
    const stack = [startId];

    while (stack.length > 0) {
      const currentId = stack.pop();
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      const node = adjacency.get(currentId);
      if (node) {
        cluster.push(currentId);
        for (const neighbor of node) {
          if (!visited.has(neighbor)) {
            stack.push(neighbor);
          }
        }
      }
    }

    return cluster;
  }

  /**
   * 创建聚类节点
   */
  _createClusterNodes(clusters, originalNodes) {
    const nodeMap = new Map(originalNodes.map(n => [n.id, n]));

    return clusters.map((clusterNodes, index) => {
      const clusterData = {
        id: `cluster-${index}`,
        label: `Cluster ${index + 1}`,
        type: NodeType.MODULE,
        clusterSize: clusterNodes.length,
        complexity: 0,
        avgComplexity: 0,
        maxComplexity: 0,
        nodes: [],
      };

      // 聚合节点属性
      let totalComplexity = 0;
      let maxComplexity = 0;
      let totalSize = 0;

      for (const nodeId of clusterNodes) {
        const node = nodeMap.get(nodeId);
        if (node) {
          clusterData.nodes.push(node);
          totalComplexity += node.complexity ?? 0;
          maxComplexity = Math.max(maxComplexity, node.complexity ?? 0);
          totalSize += node.size ?? 10;
        }
      }

      clusterData.avgComplexity = totalComplexity / clusterNodes.length;
      clusterData.complexity = clusterData.avgComplexity;
      clusterData.maxComplexity = maxComplexity;
      clusterData.size = totalSize / clusterNodes.length;

      // 根据聚合方式调整大小
      if (this.config.aggregationMethod === 'max') {
        clusterData.size = Math.min(clusterData.size * 1.5, 50);
        clusterData.complexity = clusterData.maxComplexity;
      } else if (this.config.aggregationMethod === 'sum') {
        clusterData.size = Math.min(clusterData.size * clusterNodes.length, 50);
      }

      return clusterData;
    });
  }

  /**
   * 创建聚类边
   */
  _createClusterLinks(clusters, originalNodes, originalLinks) {
    const nodeToCluster = new Map();
    clusters.forEach((clusterNodes, index) => {
      clusterNodes.forEach(nodeId => nodeToCluster.set(nodeId, index));
    });

    const clusterLinksMap = new Map();
    const nodeMap = new Map(originalNodes.map(n => [n.id, n]));

    originalLinks.forEach(link => {
      const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
      const targetId = typeof link.target === 'string' ? link.target : link.target.id;

      const sourceCluster = nodeToCluster.get(sourceId);
      const targetCluster = nodeToCluster.get(targetId);

      if (sourceCluster !== undefined && targetCluster !== undefined && sourceCluster !== targetCluster) {
        const linkKey = `${sourceCluster}-${targetCluster}`;
        if (!clusterLinksMap.has(linkKey)) {
          clusterLinksMap.set(linkKey, {
            source: sourceCluster,
            target: targetCluster,
            type: link.type || EdgeType.DEPENDENCY,
            count: 1,
          });
        } else {
          clusterLinksMap.get(linkKey).count++;
        }
      }
    });

    return Array.from(clusterLinksMap.values()).map(link => ({
      ...link,
      strength: Math.min(0.3 + link.count * 0.1, 0.8),
    }));
  }
}

/**
 * 聚合模式
 * 提供不同粒度的视图
 */
export class GraphAggregator {
  constructor(config = {}) {
    this.config = { ...PerformanceConfig.aggregation, ...config };
  }

  /**
   * 聚合图数据
   * @param {Object} graphData - 图数据（nodes 和 links）
   * @returns {Object} 聚合后的图数据
   */
  aggregate(graphData) {
    const { nodes, links } = graphData;

    switch (this.config.level) {
      case 'summary':
        return this._aggregateToSummary(nodes, links);
      case 'module':
        return this._aggregateToModuleLevel(nodes, links);
      case 'file':
      default:
        return this._aggregateToFileLevel(nodes, links);
    }
  }

  /**
   * 汇总到概览层级（仅显示文件和外部依赖）
   */
  _aggregateToSummary(nodes, links) {
    const summaryNodes = nodes.filter(n => n.type === NodeType.FILE || n.type === NodeType.MODULE);
    const summaryLinks = links.filter(l => l.type === EdgeType.IMPORTS || l.type === EdgeType.DEPENDENCY);
    return { nodes: summaryNodes, links: summaryLinks };
  }

  /**
   * 聚合到模块层级（文件、类）
   */
  _aggregateToModuleLevel(nodes, links) {
    const moduleTypes = [NodeType.FILE, NodeType.MODULE, NodeType.CLASS];
    const moduleNodes = nodes.filter(n => moduleTypes.includes(n.type));
    const moduleLinks = links.filter(
      l => l.type === EdgeType.IMPORTS || l.type === EdgeType.DEPENDENCY || l.type === EdgeType.CONTAINS
    );
    return { nodes: moduleNodes, links: moduleLinks };
  }

  /**
   * 聚合到文件层级
   */
  _aggregateToFileLevel(nodes, links) {
    const fileNodes = nodes.filter(n => n.type === NodeType.FILE);
    const fileLinks = links.filter(l => l.type === EdgeType.IMPORTS);
    return { nodes: fileNodes, links: fileLinks };
  }

  /**
   * 设置聚合层级
   */
  setLevel(level) {
    this.config.level = level;
    return this;
  }
}

/**
 * 惰性渲染器
 * 仅渲染可见区域的节点
 */
export class LazyRenderer {
  constructor(config = {}) {
    this.config = { ...PerformanceConfig.lazyRendering, ...config };
    this.visibleNodes = new Set();
    this.viewport = { x: 0, y: 0, width: 800, height: 600, zoom: 1 };
  }

  /**
   * 更新视口信息
   */
  updateViewport(viewport) {
    this.viewport = viewport;
    return this;
  }

  /**
   * 计算节点是否可见
   */
  isVisible(node) {
    if (!this.config.enabled) return true;

    const viewportX = this.viewport.x / this.viewport.zoom;
    const viewportY = this.viewport.y / this.viewport.zoom;
    const viewportWidth = this.viewport.width / this.viewport.zoom;
    const viewportHeight = this.viewport.height / this.viewport.zoom;

    const padding = 100;
    return (
      node.x > viewportX - padding &&
      node.x < viewportX + viewportWidth + padding &&
      node.y > viewportY - padding &&
      node.y < viewportY + viewportHeight + padding
    );
  }

  /**
   * 获取可见节点
   */
  getVisibleNodes(nodes) {
    if (!this.config.enabled || nodes.length <= this.config.threshold) {
      return nodes;
    }

    return nodes.filter(node => this.isVisible(node));
  }

  /**
   * 检查是否需要惰性渲染
   */
  needsLazyRendering(nodeCount) {
    return this.config.enabled && nodeCount > this.config.threshold;
  }
}

/**
 * 性能优化管道
 * 组合所有优化策略
 */
export class PerformancePipeline {
  constructor(config = {}) {
    this.sampler = new NodeSampler(config.sampling);
    this.cluster = new GraphClustering(config.clustering);
    this.aggregator = new GraphAggregator(config.aggregation);
    this.lazyRenderer = new LazyRenderer(config.lazyRendering);
  }

  /**
   * 处理图数据
   * 按顺序应用：聚类 -> 采样 -> 聚合
   */
  process(graphData) {
    let result = graphData;

    // 1. 聚类（减少节点数量）
    if (this.cluster.config.enabled && result.nodes.length > this.cluster.config.maxClusterSize) {
      result = this.cluster.cluster(result.nodes, result.links);
      graphData = result; // 保存中间结果用于 links 过滤
    }

    // 2. 采样（进一步减少）
    if (this.sampler.config.enabled && result.nodes.length > this.sampler.config.maxNodes) {
      result = this.sampler.sample(result.nodes, result.links);
    }

    // 3. 聚合（调整显示粒度）
    if (this.aggregator.config.enabled) {
      result = this.aggregator.aggregate(result);
    }

    return result;
  }

  /**
   * 设置聚合模式
   */
  setMode(mode) {
    switch (mode) {
      case 'summary':
        this.aggregator.setLevel('summary');
        this.sampler.setMaxNodes(50);
        break;
      case 'module':
        this.aggregator.setLevel('module');
        this.sampler.setMaxNodes(100);
        break;
      case 'full':
        this.aggregator.setLevel('file');
        this.sampler.setMaxNodes(200);
        this.cluster.config.enabled = false;
        break;
      default:
        // 使用配置中的默认值
    }
    return this;
  }
}

/**
 * 创建性能优化管道的便捷函数
 */
export function createPerformancePipeline(config = {}) {
  return new PerformancePipeline(config);
}

/**
 * 导出所有性能优化组件
 */
export default {
  PerformanceConfig,
  NodeSampler,
  GraphClustering,
  GraphAggregator,
  LazyRenderer,
  PerformancePipeline,
  createPerformancePipeline,
};
