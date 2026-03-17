// 分析器基类
// 所有分析器应继承此类

export class DependencyGraphAnalyzer {
  constructor() {
    this.name = 'base-analyzer';
    this.dependencies = [];
    this.nodes = [];
    this.edges = [];
  }

  /**
   * 分析文件或目录
   * @param {string|string[]} paths - 要分析的路径
   * @returns {Promise<Object>} 分析结果
   */
  async analyze(paths) {
    throw new Error('analyze() 方法必须被子类实现');
  }

  /**
   * 获取依赖图
   * @returns {Object} 依赖图对象
   */
  getGraph() {
    return {
      nodes: this.nodes,
      links: this.edges,
      metadata: {
        analyzer: this.name,
        nodeCount: this.nodes.length,
        edgeCount: this.edges.length
      }
    };
  }

  /**
   * 添加节点
   * @param {Object} node - 节点对象
   */
  addNode(node) {
    this.nodes.push(node);
  }

  /**
   * 添加边
   * @param {Object} edge - 边对象
   */
  addEdge(edge) {
    this.edges.push(edge);
  }
}
