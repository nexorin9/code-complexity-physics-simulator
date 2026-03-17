// CSV formatter
// 将图数据输出为 CSV 格式（节点和边分别输出）

import { stringify } from 'csv-stringify/sync';

/**
 * CSV 格式生成器
 */
export class CSVFormatter {
  /**
   * 获取节点列定义
   * @returns {Array} 节点列定义
   */
  getNodeColumns() {
    return [
      { header: 'id', key: 'id' },
      { header: 'type', key: 'type' },
      { header: 'label', key: 'label' },
      { header: 'size', key: 'size' },
      { header: 'complexity', key: 'complexity' },
      { header: 'file', key: 'file' },
      { header: 'line', key: 'line' },
      { header: 'method_count', key: 'methodCount' },
      { header: 'import_count', key: 'importCount' },
      { header: 'parameter_count', key: 'parameterCount' },
      { header: 'line_count', key: 'lineCount' },
    ];
  }

  /**
   * 获取边列定义
   * @returns {Array} 边列定义
   */
    getEdgeColumns() {
    return [
      { header: 'id', key: 'id' },
      { header: 'source', key: 'source' },
      { header: 'target', key: 'target' },
      { header: 'type', key: 'type' },
      { header: 'strength', key: 'strength' },
      { header: 'line', key: 'line' },
    ];
  }

  /**
   * 生成节点 CSV 字符串
   * @param {Array} nodes - 节点数组
   * @returns {string} CSV 字符串
   */
  generateNodesCSV(nodes) {
    const columns = this.getNodeColumns();

    // 准备数据
    const data = nodes.map(node => {
      const record = {};
      for (const col of columns) {
        record[col.key] = node[col.key] ?? '';
      }
      return record;
    });

    return stringify(data, {
      header: true,
      columns: columns,
      quoted: true,
      quoted_empty: true,
    });
  }

  /**
   * 生成边 CSV 字符串
   * @param {Array} links - 边数组
   * @returns {string} CSV 字符串
   */
  generateEdgesCSV(links) {
    const columns = this.getEdgeColumns();

    // 准备数据
    const data = links.map((link, index) => {
      const record = { id: `e${index}`, ...link };
      for (const col of columns) {
        if (record[col.key] == null) {
          record[col.key] = '';
        }
      }
      return record;
    });

    return stringify(data, {
      header: true,
      columns: columns,
      quoted: true,
      quoted_empty: true,
    });
  }

  /**
   * 生成完整的 CSV 数据（包含节点和边）
   * @param {Object} graphData - 图数据
   * @returns {Object} 包含 nodesCSV 和 edgesCSV
   */
  generate(graphData) {
    const { nodes, links } = graphData;

    return {
      nodesCSV: this.generateNodesCSV(nodes || []),
      edgesCSV: this.generateEdgesCSV(links || []),
      metadata: {
        nodeCount: nodes ? nodes.length : 0,
        edgeCount: links ? links.length : 0,
        generatedAt: new Date().toISOString(),
      },
    };
  }
}

/**
 * 导出 CSV 格式
 * @param {Object} graphData - 图数据
 * @returns {Object} 包含 nodesCSV 和 edgesCSV
 */
export function exportCSV(graphData) {
  const formatter = new CSVFormatter();
  return formatter.generate(graphData);
}

export default CSVFormatter;
