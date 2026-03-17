// 图映射器
// 将分析器生成的依赖图转换为 D3.js 的 nodes 和 links 数组

import { DependencyGraphAnalyzer } from '../../analyzers/dependency-graph.js';

/**
 * 节点类型常量
 */
export const NodeType = {
  FILE: 'file',
  CLASS: 'class',
  FUNCTION: 'function',
  MODULE: 'module',
  IMPORT: 'import',
  DEPENDENCY: 'dependency',
  VARIABLE: 'variable',
};

/**
 * 边类型常量
 */
export const EdgeType = {
  IMPORTS: 'imports',
  DEPENDENCY: 'dependency',
  CONTAINS: 'contains',
};

/**
 * 计算节点大小（基于复杂度）
 * @param {Object} nodeData - 节点数据
 * @returns {number} 节点大小（半径）
 */
function calculateNodeSize(nodeData) {
  const {
    type,
    lineCount = 1,
    参数个数 = 0,
    parameterCount = 0,
    methodCount = 0,
    importCount = 0,
    complexity = 0,
  } = nodeData;

  let size = 10; // 基础大小

  // 根据类型调整基础大小
  switch (type) {
    case NodeType.CLASS:
      size = 15;
      break;
    case NodeType.FUNCTION:
      size = 12;
      break;
    case NodeType.FILE:
      size = 20;
      break;
    default:
      size = 10;
  }

  // 基于行数调整大小
  size += Math.min(lineCount / 10, 10);

  // 基于参数个数调整大小
  size += Math.min(Math.max(参数个数, parameterCount) / 2, 5);

  // 基于方法数量调整大小（类）
  size += Math.min(methodCount, 5);

  // 基于依赖数量调整大小
  size += Math.min(importCount / 2, 5);

  // 基于复杂度调整大小
  size += Math.min(complexity * 2, 10);

  return Math.min(size, 50); // 最大限制为 50
}

/**
 * 计算节点颜色（基于类型）
 * @param {string} type - 节点类型
 * @returns {string} 颜色值
 */
function getNodeColor(type) {
  const colors = {
    [NodeType.FILE]: '#3498db',
    [NodeType.CLASS]: '#9b59b6',
    [NodeType.FUNCTION]: '#e74c3c',
    [NodeType.MODULE]: '#34495e',
    [NodeType.IMPORT]: '#2ecc71',
    [NodeType.DEPENDENCY]: '#95a5a6',
    [NodeType.VARIABLE]: '#f1c40f',
  };
  return colors[type] || '#7f8c8d';
}

/**
 * 计算边强度（基于依赖频率）
 * @param {Object} edgeData - 边数据
 * @returns {number} 边强度 (0-1)
 */
function calculateEdgeStrength(edgeData) {
  const { type, strength = 0.5 } = edgeData;

  // 默认强度
  let baseStrength = 0.5;

  switch (type) {
    case EdgeType.CONTAINS:
      baseStrength = 0.8;
      break;
    case EdgeType.IMPORTS:
    case EdgeType.DEPENDENCY:
      baseStrength = 0.6;
      break;
    default:
      baseStrength = 0.5;
  }

  return Math.min(Math.max(strength || baseStrength, 0), 1);
}

/**
 * 图映射器类
 * 将分析器的输出转换为 D3.js forceSimulation 可用的格式
 */
export class GraphMapper {
  constructor(options = {}) {
    this.options = options;
    this.baseDir = options.baseDir || process.cwd();
  }

  /**
   * 将分析器结果映射为图数据
   * @param {Object} analysisResult - 分析器返回的结果
   * @returns {Object} 包含 nodes 和 links 的图数据
   */
  map(analysisResult) {
    const nodes = [];
    const links = [];
    const nodeMap = new Map(); // 用于去重和快速查找

    // 如果有 files 信息（从 AST 分析器）
    if (analysisResult.files && Array.isArray(analysisResult.files)) {
      analysisResult.files.forEach((fileResult) => {
        this._mapFileNode(fileResult, nodes, nodeMap);

        // 映射类节点
        if (fileResult.classes && Array.isArray(fileResult.classes)) {
          fileResult.classes.forEach((cls) => {
            this._mapClassNode(cls, fileResult, nodes, links, nodeMap);
          });
        }

        // 映射函数节点
        if (fileResult.functions && Array.isArray(fileResult.functions)) {
          fileResult.functions.forEach((func) => {
            this._mapFunctionNode(func, fileResult, nodes, links, nodeMap);
          });
        }

        // 映射依赖边
        if (fileResult.imports && Array.isArray(fileResult.imports)) {
          fileResult.imports.forEach((imp) => {
            this._mapImportEdge(imp, fileResult, links);
          });
        }
      });
    }

    // 如果有 graph 信息（从分析器基类）
    if (analysisResult.graph && Array.isArray(analysisResult.graph.nodes)) {
      analysisResult.graph.nodes.forEach((node) => {
        if (!nodeMap.has(node.id)) {
          nodes.push({
            id: node.id,
            label: node.label || node.id,
            type: node.type || 'module',
            size: node.size || calculateNodeSize(node),
            color: node.color || getNodeColor(node.type),
            ...node,
          });
          nodeMap.set(node.id, true);
        }
      });

      if (Array.isArray(analysisResult.graph.links)) {
        analysisResult.graph.links.forEach((link) => {
          links.push({
            source: link.source,
            target: link.target,
            type: link.type || EdgeType.DEPENDENCY,
            strength: calculateEdgeStrength(link),
            ...link,
          });
        });
      }
    }

    return {
      nodes,
      links,
      metadata: {
        nodeCount: nodes.length,
        edgeCount: links.length,
        analyzer: analysisResult.graph?.metadata?.analyzer || 'unknown',
      },
    };
  }

  /**
   * 映射文件节点
   */
  _mapFileNode(fileResult, nodes, nodeMap) {
    const fileName = fileResult.fileName || fileResult.path || 'unknown';
    const nodeId = fileName;

    if (nodeMap.has(nodeId)) return;

    const nodeData = {
      id: nodeId,
      label: fileResult.baseName || fileName.split('/').pop() || fileName,
      type: NodeType.FILE,
      path: fileResult.path,
      lineCount: fileResult.complexity?.lineCount || fileResult.ast?.lineCount || 1,
      complexity: fileResult.complexity?.complexityScore || 0,
      importCount: fileResult.imports?.length || 0,
      exportCount: fileResult.exports?.length || 0,
      functionCount: fileResult.functions?.length || 0,
      classCount: fileResult.classes?.length || 0,
    };

    nodes.push({
      id: nodeId,
      label: nodeData.label,
      type: nodeData.type,
      size: calculateNodeSize(nodeData),
      color: getNodeColor(nodeData.type),
      ...nodeData,
    });
    nodeMap.set(nodeId, true);
  }

  /**
   * 映射类节点
   */
  _mapClassNode(classInfo, fileResult, nodes, links, nodeMap) {
    const fileName = fileResult.fileName || fileResult.path || 'unknown';
    const classId = `${fileName}:${classInfo.name}`;
    const classData = {
      id: classId,
      label: classInfo.name,
      type: NodeType.CLASS,
      file: fileName,
      line: classInfo.line || 1,
      methodCount: classInfo.methods?.length || 0,
      extends: classInfo.extends || null,
      complexity: 2,
    };

    if (!nodeMap.has(classId)) {
      nodes.push({
        id: classData.id,
        label: classData.label,
        type: classData.type,
        size: calculateNodeSize(classData),
        color: getNodeColor(classData.type),
        ...classData,
      });
      nodeMap.set(classId, true);
    }

    // 添加文件到类的边
    links.push({
      source: fileName,
      target: classId,
      type: EdgeType.CONTAINS,
      strength: 0.8,
    });
  }

  /**
   * 映射函数节点
   */
  _mapFunctionNode(funcInfo, fileResult, nodes, links, nodeMap) {
    const fileName = fileResult.fileName || fileResult.path || 'unknown';
    const funcId = `${fileName}:${funcInfo.name}`;
    const funcData = {
      id: funcId,
      label: funcInfo.name,
      type: NodeType.FUNCTION,
      file: fileName,
      line: funcInfo.line || 1,
      parameters: funcInfo.parameters || [],
      parameterCount: funcInfo.parameters?.length || 0,
      isAsync: funcInfo.isAsync || false,
      isGenerator: funcInfo.isGenerator || false,
      lineCount: funcInfo.lineCount || 1,
      complexity: Math.min(funcInfo.lineCount ? funcInfo.lineCount / 5 : 1, 5),
    };

    if (!nodeMap.has(funcId)) {
      nodes.push({
        id: funcData.id,
        label: funcData.label,
        type: funcData.type,
        size: calculateNodeSize(funcData),
        color: getNodeColor(funcData.type),
        ...funcData,
      });
      nodeMap.set(funcId, true);
    }

    // 添加文件到函数的边
    links.push({
      source: fileName,
      target: funcId,
      type: EdgeType.CONTAINS,
      strength: 0.8,
    });
  }

  /**
   * 映射 imports 边
   */
  _mapImportEdge(importInfo, fileResult, links) {
    const fileName = fileResult.fileName || fileResult.path || 'unknown';
    const source = importInfo.source || importInfo.value || '';

    // 处理 source 是数组的情况（例如 Python 的 import os, json）
    const sources = Array.isArray(source) ? source : [source];

    for (const src of sources) {
      // 转换为字符串
      const srcStr = String(src || '');
      // 只映射相对路径依赖
      if (srcStr.startsWith('.') || srcStr.startsWith('/')) {
        links.push({
          source: fileName,
          target: srcStr,
          type: EdgeType.IMPORTS,
          strength: 0.6,
          line: importInfo.line || 1,
        });
      }
    }
  }

  /**
   * 添加节点
   */
  addNode(nodes, nodeMap, node) {
    if (!nodeMap.has(node.id)) {
      nodes.push({
        id: node.id,
        label: node.label || node.id,
        type: node.type || 'module',
        size: node.size || calculateNodeSize(node),
        color: node.color || getNodeColor(node.type),
        ...node,
      });
      nodeMap.set(node.id, true);
    }
  }

  /**
   * 添加边
   */
  addEdge(links, edge) {
    links.push({
      source: edge.source,
      target: edge.target,
      type: edge.type || EdgeType.DEPENDENCY,
      strength: calculateEdgeStrength(edge),
      ...edge,
    });
  }

  /**
   * 获取简化的模块级图
   * 只显示文件和外部依赖节点，隐藏函数和类细节
   * @param {Object} graphData - 完整图数据
   * @returns {Object} 简化后的图数据
   */
  getModuleGraph(graphData) {
    const filteredNodes = graphData.nodes.filter(
      (n) => n.type === NodeType.FILE || n.type === NodeType.IMPORT || n.type === NodeType.DEPENDENCY
    );
    const filteredLinks = graphData.links.filter(
      (l) =>l.type === EdgeType.IMPORTS || l.type === EdgeType.DEPENDENCY
    );

    return {
      nodes: filteredNodes,
      links: filteredLinks,
      metadata: {
        ...graphData.metadata,
        summary: 'module-level',
      },
    };
  }

  /**
   * 应用分层布局预处理
   * 根据依赖关系对节点进行分层
   * @param {Object} graphData - 图数据
   * @returns {Object} 添加了 layer 属性的图数据
   */
  applyLayeredLayout(graphData) {
    const nodes = graphData.nodes.map((n) => ({ ...n, layer: 0 }));
    const layerMap = new Map();

    // 构建邻接表
    const adjacency = new Map();
    nodes.forEach((n) => adjacency.set(n.id, new Set()));

    graphData.links.forEach((l) => {
      if (adjacency.has(l.source)) {
        adjacency.get(l.source).add(l.target);
      }
    });

    // 计算层数（简单拓扑排序）
    const visited = new Set();
    const visit = (nodeId, currentLayer) => {
      if (visited.has(nodeId)) {
        return;
      }
      visited.add(nodeId);

      const node = nodes.find((n) => n.id === nodeId);
      if (node) {
        node.layer = Math.max(node.layer || 0, currentLayer);
        layerMap.set(nodeId, node.layer);
      }

      const deps = adjacency.get(nodeId);
      if (deps) {
        deps.forEach((dep) => {
          visit(dep, currentLayer + 1);
        });
      }
    };

    // 从没有入边的节点开始遍历
    const allNodes = new Set(nodes.map((n) => n.id));
    const dependentNodes = new Set(graphData.links.map((l) => l.target));

    nodes.forEach((n) => {
      if (!dependentNodes.has(n.id)) {
        visit(n.id, 0);
      }
    });

    return { nodes, links: graphData.links, layerMap, metadata: graphData.metadata };
  }
}

/**
 * 创建 GraphMapper 实例的便捷函数
 */
export function createMapper(options = {}) {
  return new GraphMapper(options);
}

export default GraphMapper;
