// JavaScript 静态分析器
// 使用 acorn 解析 AST，提取函数、类、依赖关系

import * as acorn from 'acorn';
import * as acornWalk from 'acorn-walk';
import { DependencyGraphAnalyzer } from './dependency-graph.js';
import { getBaseName, getRelativePath } from '../utils/fs.js';
import { profiler } from '../utils/profiler.js';

const { simple: walkSimple } = acornWalk;

/**
 * 从 AST 节点获取行号
 * @param {Object} node - AST 节点
 * @returns {number} 行号
 */
function getNodeLine(node) {
  return node.loc?.start?.line || 1;
}

/**
 * 提取函数声明的详细信息
 * @param {Object} node - AST 函数节点
 * @param {string} fileName - 文件名
 * @returns {Object} 函数信息
 */
function extractFunctionInfo(node, fileName) {
  const info = {
    type: 'function',
    name: node.id?.name || 'anonymous',
    line: getNodeLine(node),
    file: fileName,
    parameters: node.params?.map(p => p.name || 'anonymous') || [],
    bodyLength: node.body?.body?.length || 0,
    isAsync: node.async || false,
    isGenerator: node.generator || false,
    isArrow: node.type === 'ArrowFunctionExpression'
  };

  // 计算函数大致行数
  if (node.body && node.loc) {
    info.lineCount = node.loc.end.line - node.loc.start.line;
  }

  return info;
}

/**
 * 提取类声明的详细信息
 * @param {Object} node - AST 类节点
 * @param {string} fileName - 文件名
 * @returns {Object} 类信息
 */
function extractClassInfo(node, fileName) {
  const info = {
    type: 'class',
    name: node.id?.name || 'anonymous',
    line: getNodeLine(node),
    file: fileName,
    extends: node.superClass?.name || null,
    methods: []
  };

  // 提取类方法
  if (node.body?.body) {
    for (const member of node.body.body) {
      if (member.type === 'MethodDefinition' || member.type === 'ClassMethod') {
        info.methods.push({
          name: member.key?.name || (member.key?.value && String(member.key.value)) || 'anonymous',
          type: member.kind || 'method',
          static: member.static || false,
          line: getNodeLine(member)
        });
      }
    }
  }

  return info;
}

/**
 * 提取 import 语句
 * @param {Object} node - AST import 节点
 * @param {string} fileName - 文件名
 * @returns {Object|null} import 信息
 */
function extractImportInfo(node, fileName) {
  if (node.source?.value) {
    const specifiers = [];
    if (node.specifiers) {
      for (const spec of node.specifiers) {
        specifiers.push({
          type: spec.type,
          imported: spec.imported?.name || null,
          local: spec.local?.name || null
        });
      }
    }
    return {
      type: 'import',
      source: node.source.value,
      specifiers: specifiers,
      line: getNodeLine(node),
      file: fileName
    };
  }
  return null;
}

/**
 * 提取 export 声明
 * @param {Object} node - AST export 节点
 * @param {string} fileName - 文件名
 * @returns {Object|null} export 信息
 */
function extractExportInfo(node, fileName) {
  const info = {
    type: 'export',
    line: getNodeLine(node),
    file: fileName,
    exported: []
  };

  if (node.type === 'ExportNamedDeclaration' && node.declaration) {
    if (node.declaration.type === 'FunctionDeclaration') {
      info.exported.push({ type: 'function', name: node.declaration.id?.name });
    } else if (node.declaration.type === 'ClassDeclaration') {
      info.exported.push({ type: 'class', name: node.declaration.id?.name });
    } else if (node.declaration.type === 'VariableDeclaration') {
      for (const decl of node.declaration.declarations) {
        info.exported.push({ type: 'variable', name: decl.id?.name });
      }
    }
  } else if (node.type === 'ExportNamedDeclaration' && node.specifiers) {
    for (const spec of node.specifiers) {
      info.exported.push({
        type: 're-export',
        local: spec.local?.name || null,
        exported: spec.exported?.name || null
      });
    }
  } else if (node.type === 'ExportAllDeclaration') {
    info.exported.push({ type: 'all', source: node.source?.value });
  }

  return info;
}

/**
 * JavaScript 代码分析器
 */
export class JavaScriptAnalyzer extends DependencyGraphAnalyzer {
  constructor(options = {}) {
    super();
    this.name = 'javascript-analyzer';
    this.options = options;
    this.functions = [];
    this.classes = [];
    this.imports = [];
    this.exports = [];
    this.symbols = {}; // 符号表: name -> [{type, file, line, ...}]
    this.dependencyGraph = {}; // 邻接表表示的依赖图
  }

  /**
   * 分析 JavaScript 文件
   * @param {string} filePath - 文件路径
   * @param {string} content - 文件内容
   * @returns {Object} 分析结果
   */
  analyzeFile(filePath, content) {
    const fileName = getRelativePath(filePath, this.options.baseDir || process.cwd());
    const result = {
      filePath,
      fileName,
      functions: [],
      classes: [],
      imports: [],
      exports: [],
      errors: []
    };

    try {
      const ast = acorn.parse(content, {
        sourceType: 'module',
        ecmaVersion: 'latest',
        locations: true,
        ranges: true
      });

      // 遍历 AST
      walkSimple(ast, {
        FunctionDeclaration: (node) => {
          const funcInfo = extractFunctionInfo(node, fileName);
          result.functions.push(funcInfo);
          this.functions.push(funcInfo);

          // 添加到符号表
          if (node.id?.name) {
            if (!this.symbols[node.id.name]) {
              this.symbols[node.id.name] = [];
            }
            this.symbols[node.id.name].push({
              type: 'function',
              file: fileName,
              line: funcInfo.line,
              name: node.id.name
            });
          }
        },

        ClassDeclaration: (node) => {
          const classInfo = extractClassInfo(node, fileName);
          result.classes.push(classInfo);
          this.classes.push(classInfo);

          // 添加到符号表
          if (node.id?.name) {
            if (!this.symbols[node.id.name]) {
              this.symbols[node.id.name] = [];
            }
            this.symbols[node.id.name].push({
              type: 'class',
              file: fileName,
              line: classInfo.line,
              name: node.id.name
            });
          }
        },

        ImportDeclaration: (node) => {
          const importInfo = extractImportInfo(node, fileName);
          if (importInfo) {
            result.imports.push(importInfo);
            this.imports.push(importInfo);

            // 添加依赖边
            this._addDependency(fileName, importInfo.source);
          }
        },

        ExportDefaultDeclaration: (node) => {
          const exportInfo = {
            type: 'export-default',
            line: getNodeLine(node),
            file: fileName
          };
          if (node.declaration?.id?.name) {
            exportInfo.exported = [{ type: node.declaration.type, name: node.declaration.id.name }];
          }
          result.exports.push(exportInfo);
          this.exports.push(exportInfo);
        },

        ExportNamedDeclaration: (node) => {
          const exportInfo = extractExportInfo(node, fileName);
          if (exportInfo && exportInfo.exported.length > 0) {
            result.exports.push(exportInfo);
            this.exports.push(exportInfo);
          }
        },

        ExportAllDeclaration: (node) => {
          const exportInfo = {
            type: 'export-all',
            source: node.source?.value,
            line: getNodeLine(node),
            file: fileName
          };
          result.exports.push(exportInfo);
          this.exports.push(exportInfo);
        }
      });

      // 统计信息
      result.ast = {
        lineCount: content.split('\n').length,
        tokenCount: ast.body.length,
        functionCount: result.functions.length,
        classCount: result.classes.length
      };

    } catch (error) {
      result.errors.push({
        message: error.message,
        line: error.lineNumber || 1
      });
      console.error(`解析文件失败: ${filePath}`, error.message);
    }

    return result;
  }

  /**
   * 添加依赖关系到邻接表
   * @param {string} fromFile - 源文件
   * @param {string} toModule - 依赖模块
   */
  _addDependency(fromFile, toModule) {
    if (!this.dependencyGraph[fromFile]) {
      this.dependencyGraph[fromFile] = new Set();
    }
    this.dependencyGraph[fromFile].add(toModule);
  }

  /**
   * 将邻接表转换为边数组
   * @returns {Array} 边数组
   */
  _dependenciesToEdges() {
    const edges = [];
    for (const [from, targets] of Object.entries(this.dependencyGraph)) {
      const targetArray = targets instanceof Set ? [...targets] : targets;
      for (const to of targetArray) {
        edges.push({
          source: from,
          target: to,
          type: 'dependency'
        });
      }
    }
    return edges;
  }

  /**
   * 分析单个文件
   * @param {string} filePath - 文件路径
   * @returns {Promise<Object>} 分析结果
   */
  async analyzeFileAsync(filePath) {
    const { readFile } = await import('fs/promises');
    const content = await readFile(filePath, 'utf-8');
    return this.analyzeFile(filePath, content);
  }

  /**
   * 分析多个文件（带性能分析包装）
   * @param {string[]} filePaths - 文件路径数组
   * @returns {Promise<Object>} 分析结果
   */
  async analyze(filePaths) {
    if (!Array.isArray(filePaths)) {
      filePaths = [filePaths];
    }

    const results = [];

    // 批量分析文件
    await profiler.measureAsync('analyze-all-files', async () => {
      for (const filePath of filePaths) {
        const result = await this.analyzeFileAsync(filePath);
        results.push(result);
      }
    });

    // 构建完整的依赖图节点
    const uniqueFiles = new Set();
    for (const [from, targets] of Object.entries(this.dependencyGraph)) {
      uniqueFiles.add(from);
      if (typeof targets === 'string') {
        uniqueFiles.add(targets);
      } else if (targets instanceof Set) {
        for (const t of targets) {
          uniqueFiles.add(t);
        }
      }
    }

    await profiler.measureAsync('build-nodes', async () => {
      for (const file of uniqueFiles) {
        this.addNode({
          id: file,
          label: getBaseName(file),
          type: 'file',
          importCount: this.dependencyGraph[file]?.size || 0
        });
      }

      // 添加函数和类作为节点
      for (const func of this.functions) {
        this.addNode({
          id: `${func.file}:${func.name}`,
          label: func.name,
          type: 'function',
          file: func.file,
          line: func.line,
          parameters: func.parameters.length,
          isAsync: func.isAsync,
          lineCount: func.lineCount || 1
        });
      }

      for (const classInfo of this.classes) {
        this.addNode({
          id: `${classInfo.file}:${classInfo.name}`,
          label: classInfo.name,
          type: 'class',
          file: classInfo.file,
          line: classInfo.line,
          methodCount: classInfo.methods.length,
          extends: classInfo.extends
        });
      }
    });

    // 构建边 - 使用 push 保持数组引用
    await profiler.measureAsync('build-edges', async () => {
      this._dependenciesToEdges().forEach(e => this.edges.push(e));
      this.functions.forEach(f => this.edges.push({
        source: f.file,
        target: `${f.file}:${f.name}`,
        type: 'contains'
      }));
      this.classes.forEach(c => this.edges.push({
        source: c.file,
        target: `${c.file}:${c.name}`,
        type: 'contains'
      }));
    });

    return {
      files: results,
      graph: this.getGraph(),
      functions: this.functions,
      classes: this.classes,
      imports: this.imports,
      exports: this.exports,
      symbols: this.symbols,
      dependencyGraph: this.dependencyGraph
    };
  }

  /**
   * 分析目录中的所有 JavaScript 文件
   * @param {string} dir - 目录路径
   * @returns {Promise<Object>} 分析结果
   */
  async analyzeDirectory(dir) {
    const { scanFiles } = await import('../utils/fs.js');
    const files = await scanFiles(dir, ['.js', '.jsx', '.mjs', '.cjs']);
    return this.analyze(files);
  }
}
