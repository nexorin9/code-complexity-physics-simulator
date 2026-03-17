// GraphML formatter
// 将图数据输出为 GraphML 格式

/**
 * GraphML 格式生成器
 */
export class GraphMLFormatter {
  /**
   * 生成 GraphML 格式的字符串
   * @param {Object} graphData - 图数据，包含 nodes 和 links
   * @returns {string} GraphML 格式字符串
   */
  generate(graphData) {
    const { nodes, links, metadata } = graphData;

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<graphml xmlns="http://graphml.graphdrawing.org/xmlns" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://graphml.graphdrawing.org/xmlns http://graphml.graphdrawing.org/xmlns/1.0/graphml.xsd">
  <key id="d0" for="node" attr.name="type" attr.type="string" />
  <key id="d1" for="node" attr.name="label" attr.type="string" />
  <key id="d2" for="node" attr.name="size" attr.type="double" />
  <key id="d3" for="node" attr.name="complexity" attr.type="double" />
  <key id="d4" for="node" attr.name="file" attr.type="string" />
  <key id="d5" for="edge" attr.name="type" attr.type="string" />
  <key id="d6" for="edge" attr.name="strength" attr.type="double" />
  <key id="d7" for="graph" attr.name="analyzer" attr.type="string" />
  <key id="d8" for="graph" attr.name="timestamp" attr.type="string" />
  <graph id="G" edgedefault="directed">`;

    // 添加节点
    for (const node of nodes) {
      xml += `
    <node id="${this.escapeXml(node.id)}">
      <data key="d0">${this.escapeXml(String(node.type || ''))}</data>
      <data key="d1">${this.escapeXml(String(node.label || ''))}</data>
      <data key="d2">${node.size || 0}</data>
      <data key="d3">${node.complexity || 0}</data>
      <data key="d4">${this.escapeXml(String(node.file || ''))}</data>`;

      // 添加额外属性
      if (node.line) {
        xml += `
      <data key="d9">${node.line}</data>`;
      }
      if (node.methodCount) {
        xml += `
      <data key="d10">${node.methodCount}</data>`;
      }
      if (node.importCount) {
        xml += `
      <data key="d11">${node.importCount}</data>`;
      }
      if (node.parameterCount) {
        xml += `
      <data key="d12">${node.parameterCount}</data>`;
      }
      xml += `
    </node>`;
    }

    // 添加边
    for (const link of links) {
      xml += `
    <edge id="${this.generateEdgeId(link)}" source="${this.escapeXml(String(link.source))}" target="${this.escapeXml(String(link.target))}">
      <data key="d5">${this.escapeXml(String(link.type || ''))}</data>
      <data key="d6">${link.strength ?? 0.5}</data>`;

      if (link.line) {
        xml += `
      <data key="d13">${link.line}</data>`;
      }
      xml += `
    </edge>`;
    }

    // 添加图元数据
    xml += `
    <data key="d7">${this.escapeXml(String(metadata?.analyzer || ''))}</data>
    <data key="d8">${new Date().toISOString()}</data>`;

    xml += `
  </graph>
</graphml>`;

    return xml;
  }

  /**
   * 生成边的 ID
   * @param {Object} link - 边数据
   * @returns {string} 边 ID
   */
  generateEdgeId(link) {
    return `e${this.hash(String(link.source) + String(link.target))}`;
  }

  /**
   * 简单的哈希函数用于生成 ID
   * @param {string} str - 输入字符串
   * @returns {number} 哈希值
   */
  hash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  /**
   * 转义 XML 特殊字符
   * @param {string} str - 输入字符串
   * @returns {string} 转义后的字符串
   */
  escapeXml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}

/**
 * 导出 GraphML 格式
 * @param {Object} graphData - 图数据
 * @returns {string} GraphML 格式字符串
 */
export function exportGraphML(graphData) {
  const formatter = new GraphMLFormatter();
  return formatter.generate(graphData);
}

export default GraphMLFormatter;
