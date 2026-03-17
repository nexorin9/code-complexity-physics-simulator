// JSON-LD formatter
// 将图数据输出为 JSON-LD 格式（链接数据）

/**
 * JSON-LD 格式生成器
 */
export class JSONLDFormatter {
  constructor(options = {}) {
    this.options = options;
    this.context = {
      '@vocab': 'https://example.org/codecomplexity#',
      id: '@id',
      type: '@type',
      nodes: {
        '@id': 'https://example.org/codecomplexity#nodes',
        '@type': '@id',
      },
      links: {
        '@id': 'https://example.org/codecomplexity#links',
        '@type': '@id',
      },
      analyzera:
        'https://example.org/codecomplexity#analyzer',
      timestamp: {
        '@id': 'https://example.org/codecomplexity#timestamp',
        '@type': 'http://www.w3.org/2001/XMLSchema#dateTime',
      },
    };
  }

  /**
   * 将节点转换为 JSON-LD 格式
   * @param {Array} nodes - 节点数组
   * @returns {Array} JSON-LD 节点数组
   */
  convertNodesToJSONLD(nodes) {
    return nodes.map(node => ({
      '@id': node.id,
      '@type': this.getNodeType(node.type),
      label: node.label,
      type: node.type,
      size: node.size,
      complexity: node.complexity,
      file: node.file,
      line: node.line,
      methodCount: node.methodCount,
      importCount: node.importCount,
      parameterCount: node.parameterCount,
      lineCount: node.lineCount,
    }));
  }

  /**
   * 将边转换为 JSON-LD 格式
   * @param {Array} links - 边数组
   * @returns {Array} JSON-LD 边数组
   */
  convertLinksToJSONLD(links) {
    return links.map((link, index) => ({
      '@id': `https://example.org/codecomplexity/edge/${index}`,
      '@type': 'Link',
      source: link.source,
      target: link.target,
      type: link.type,
      strength: link.strength,
      line: link.line,
    }));
  }

  /**
   * 获取节点类型（带命名空间）
   * @param {string} type - 节点类型
   * @returns {string} 命名空间类型的节点类型
   */
  getNodeType(type) {
    const typeMapping = {
      file: 'FileNode',
      class: 'ClassNode',
      function: 'FunctionNode',
      module: 'ModuleNode',
      import: 'ImportNode',
      dependency: 'DependencyNode',
      variable: 'VariableNode',
    };
    return typeMapping[type] || 'Node';
  }

  /**
   * 生成 JSON-LD 格式的数据
   * @param {Object} graphData - 图数据
   * @returns {Object} JSON-LD 对象
   */
  generate(graphData) {
    const { nodes, links, metadata } = graphData;

    return {
      '@context': this.context,
      '@graph': [
        {
          '@id': 'https://example.org/codecomplexity/analysis',
          '@type': 'Analysis',
          nodes: this.convertNodesToJSONLD(nodes || []),
          links: this.convertLinksToJSONLD(links || []),
          analyzer: metadata?.analyzer || 'unknown',
          timestamp: new Date().toISOString(),
        },
      ],
    };
  }

  /**
   * 生成格式化的 JSON-LD 字符串
   * @param {Object} graphData - 图数据
   * @returns {string} 格式化的 JSON-LD 字符串
   */
  generateFormatted(graphData) {
    const data = this.generate(graphData);
    return JSON.stringify(data, null, 2);
  }
}

/**
 * 导出 JSON-LD 格式
 * @param {Object} graphData - 图数据
 * @returns {string} 格式化的 JSON-LD 字符串
 */
export function exportJSONLD(graphData) {
  const formatter = new JSONLDFormatter();
  return formatter.generateFormatted(graphData);
}

export default JSONLDFormatter;
