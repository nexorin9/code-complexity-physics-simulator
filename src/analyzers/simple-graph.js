// 简单依赖图分析器（无 AST）
// 使用正则表达式扫描代码，快速提取依赖关系
// 作为 AST 方案的 fallback 或快速预览

import { DependencyGraphAnalyzer } from './dependency-graph.js';
import { getBaseName, getRelativePath, scanFiles, readFile } from '../utils/fs.js';

/**
 * 简单依赖图分析器
 * 使用正则表达式而非 AST 解析代码
 */
export class SimpleGraphAnalyzer extends DependencyGraphAnalyzer {
  constructor(options = {}) {
    super();
    this.name = 'simple-graph-analyzer';
    this.options = options;
    this.files = {};
    this.dependencyMap = {}; // 文件 -> 依赖列表
  }

  /**
   * 正则匹配 import 语句
   * @param {string} content - 文件内容
   * @returns {string[]} 依赖模块数组
   */
  _extractImports(content) {
    const imports = [];

    // ES6 import
    const importRegex = /import\s+(?:\{[^}]*\}|\* as \w+|\w+)\s+from\s+['"]([^'"]+)['"]/g;
    let match;
    while ((match = importRegex.exec(content)) !== null) {
      imports.push(match[1]);
    }

    // CommonJS require
    const requireRegex = /const\s+(?:\{[^}]*\}|\* as \w+|\w+)\s+=\s+require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
    while ((match = requireRegex.exec(content)) !== null) {
      imports.push(match[1]);
    }

    // CommonJS require (single line)
    const singleRequireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
    while ((match = singleRequireRegex.exec(content)) !== null) {
      const dep = match[1];
      if (!imports.includes(dep)) {
        imports.push(dep);
      }
    }

    // dynamic import()
    const dynamicImportRegex = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
    while ((match = dynamicImportRegex.exec(content)) !== null) {
      const dep = match[1];
      if (!imports.includes(dep)) {
        imports.push(dep);
      }
    }

    return imports;
  }

  /**
   * 正则匹配 export 语句
   * @param {string} content - 文件内容
   * @returns {Object[]} 导出信息数组
   */
  _extractExports(content) {
    const exports = [];

    // export function
    const exportFuncRegex = /export\s+function\s+(\w+)/g;
    let match;
    while ((match = exportFuncRegex.exec(content)) !== null) {
      exports.push({ type: 'function', name: match[1] });
    }

    // export class
    const exportClassRegex = /export\s+class\s+(\w+)/g;
    while ((match = exportClassRegex.exec(content)) !== null) {
      exports.push({ type: 'class', name: match[1] });
    }

    // export const/let/var
    const exportVarRegex = /export\s+(?:const|let|var)\s+(\w+)/g;
    while ((match = exportVarRegex.exec(content)) !== null) {
      exports.push({ type: 'variable', name: match[1] });
    }

    // export { ... }
    const exportNamedRegex = /export\s+\{([^}]+)\}/g;
    while ((match = exportNamedRegex.exec(content)) !== null) {
      const names = match[1]
        .split(',')
        .map(s => s.trim().replace(/from\s+['"][^'"]+['"];/g, ''))
        .filter(s => s);
      names.forEach(name => {
        const exported = name.replace(/as\s+.+$/, '').trim();
        exports.push({ type: 'named', name: exported });
      });
    }

    return exports;
  }

  /**
   * 正则匹配 class 定义
   * @param {string} content - 文件内容
   * @returns {Object[]} 类定义信息
   */
  _extractClasses(content) {
    const classes = [];

    const classRegex = /class\s+(\w+)\s+(?:extends\s+\w+\s+)?\{/g;
    let match;
    while ((match = classRegex.exec(content)) !== null) {
      classes.push({
        name: match[1],
        type: 'class'
      });
    }

    return classes;
  }

  /**
   * 正则匹配 function 定义
   * @param {string} content - 文件内容
   * @returns {Object[]} 函数定义信息
   */
  _extractFunctions(content) {
    const functions = [];

    // named function
    const funcRegex = /function\s+(\w+)\s*\([^)]*\)\s*\{/g;
    let match;
    while ((match = funcRegex.exec(content)) !== null) {
      functions.push({
        name: match[1],
        type: 'function'
      });
    }

    // arrow function assigned to variable
    const arrowRegex = /(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g;
    while ((match = arrowRegex.exec(content)) !== null) {
      // 避免与 class 方法冲突
      if (!functions.some(f => f.name === match[1])) {
        functions.push({
          name: match[1],
          type: 'arrow-function'
        });
      }
    }

    // method in class
    const methodRegex = /^\s*(?:async\s+)?(\w+)\s*\([^)]*\)\s*\{/gm;
    content.split('\n').forEach((line, idx) => {
      if (line.includes('class ') || functions.length > 0) {
        const methodMatch = line.match(/^(\s*)(\w+)\s*\(/);
        if (methodMatch && !methodMatch[2].startsWith('if') && !methodMatch[2].startsWith('for') && !methodMatch[2].startsWith('while') && !methodMatch[2].startsWith('switch') && !['function', 'const', 'let', 'var', 'import', 'export', 'class'].includes(methodMatch[2])) {
          functions.push({
            name: methodMatch[2],
            type: 'method',
            line: idx + 1
          });
        }
      }
    });

    return functions;
  }

  /**
   * 计算文件复杂度指标
   * @param {string} content - 文件内容
   * @returns {Object} 复杂度指标
   */
  _calculateComplexity(content) {
    const lines = content.split('\n');
    const lineCount = lines.length;

    // 空行数
    const emptyLines = lines.filter(line => line.trim() === '').length;

    // 注释行数（简单估算）
    const commentLines = lines.filter(line => line.trim().startsWith('//') || line.trim().startsWith('/*') || line.trim().startsWith('*')).length;

    // 代码行数
    const codeLines = lineCount - emptyLines - commentLines;

    // 依赖数
    const importCount = this._extractImports(content).length;
    const exportCount = this._extractExports(content).length;

    // 类和函数数量
    const classCount = this._extractClasses(content).length;
    const functionCount = this._extractFunctions(content).length;

    // 简单复杂度评分（0-10）
    let complexityScore = 0;
    complexityScore += Math.min(Math.floor(lineCount / 50), 3); // 行数权重
    complexityScore += Math.min(Math.floor(importCount / 3), 2); // 依赖权重
    complexityScore += Math.min(classCount, 2); // 类数量
    complexityScore += Math.min(functionCount / 3, 3); // 函数数量

    return {
      lineCount,
      codeLines,
      emptyLines,
      commentLines,
      importCount,
      exportCount,
      classCount,
      functionCount,
      complexityScore: Math.min(complexityScore, 10)
    };
  }

  /**
   * 分析单个文件
   * @param {string} filePath - 文件路径
   * @param {string} content - 文件内容
   * @returns {Object} 分析结果
   */
  analyzeFile(filePath, content) {
    const baseName = getBaseName(filePath);
    const fileName = getRelativePath(filePath, this.options.baseDir || process.cwd());

    // 提取信息
    const imports = this._extractImports(content);
    const exports = this._extractExports(content);
    const classes = this._extractClasses(content);
    const functions = this._extractFunctions(content);
    const complexity = this._calculateComplexity(content);

    // 存储文件信息
    this.files[fileName] = {
      path: filePath,
      baseName,
      fileName,
      imports,
      exports,
      classes,
      functions,
      complexity
    };

    // 存储依赖关系
    this.dependencyMap[fileName] = imports;

    // 添加节点 - 文件节点
    this.addNode({
      id: fileName,
      label: baseName,
      type: 'file',
      complexity: complexity.complexityScore,
      lineCount: complexity.lineCount,
      importCount: imports.length
    });

    // 添加节点 - 类节点
    classes.forEach(cls => {
      this.addNode({
        id: `${fileName}:${cls.name}`,
        label: cls.name,
        type: 'class',
        file: fileName,
        complexity: 2,
        line: 1 // 简化处理
      });

      // 添加文件到类的边
      this.addEdge({
        source: fileName,
        target: `${fileName}:${cls.name}`,
        type: 'contains'
      });
    });

    // 添加节点 - 函数节点
    functions.forEach(func => {
      this.addNode({
        id: `${fileName}:${func.name}`,
        label: func.name,
        type: 'function',
        file: fileName,
        complexity: 1,
        line: 1 // 简化处理
      });

      // 添加文件到函数的边
      this.addEdge({
        source: fileName,
        target: `${fileName}:${func.name}`,
        type: 'contains'
      });
    });

    // 添加依赖边
    imports.forEach(imp => {
      this.addEdge({
        source: fileName,
        target: imp,
        type: 'imports',
        strength: 1
      });
    });

    return {
      filePath,
      fileName,
      imports,
      exports,
      classes,
      functions,
      complexity
    };
  }

  /**
   * 分析多个文件
   * @param {string[]} filePaths - 文件路径数组
   * @returns {Promise<Object>} 分析结果
   */
  async analyze(filePaths) {
    if (!Array.isArray(filePaths)) {
      filePaths = [filePaths];
    }

    const results = [];

    for (const filePath of filePaths) {
      try {
        const content = await readFile(filePath);
        const result = this.analyzeFile(filePath, content);
        results.push(result);
      } catch (error) {
        console.error(`分析文件失败: ${filePath}`, error.message);
        results.push({
          filePath,
          error: error.message
        });
      }
    }

    // 构建完整的依赖图节点
    const uniqueModules = new Set();
    for (const [file, deps] of Object.entries(this.dependencyMap)) {
      uniqueModules.add(file);
      for (const dep of deps) {
        uniqueModules.add(dep);
      }
    }

    // 为外部依赖添加节点
    for (const module of uniqueModules) {
      if (!this.files[module]) {
        // 外部模块或节点已存在
        const existingNode = this.nodes.find(n => n.id === module);
        if (!existingNode) {
          this.addNode({
            id: module,
            label: module,
            type: 'external',
            complexity: 0
          });
        }
      }
    }

    return {
      files: results,
      graph: this.getGraph(),
      filesInfo: this.files,
      dependencyMap: this.dependencyMap
    };
  }

  /**
   * 分析目录中的所有 JavaScript 文件
   * @param {string} dir - 目录路径
   * @returns {Promise<Object>} 分析结果
   */
  async analyzeDirectory(dir) {
    const files = await scanFiles(dir, ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs']);
    return this.analyze(files);
  }

  /**
   * 获取简化版依赖图（仅文件级别）
   * @returns {Object} 简化版图数据
   */
  getSimpleGraph() {
    const nodes = this.nodes.filter(n => n.type === 'file');
    const links = this.edges.filter(e => e.type === 'imports');

    return {
      nodes: nodes.map(n => ({ id: n.id, label: n.label, complexity: n.complexity })),
      links: links.map(l => ({ source: l.source, target: l.target })),
      metadata: {
        analyzer: this.name,
        nodeCount: nodes.length,
        edgeCount: links.length
      }
    };
  }

  /**
   * 获取分析器统计信息
   * @returns {Object} 统计信息
   */
  getStats() {
    const fileCount = Object.keys(this.files).length;
    let totalImports = 0;
    let totalClasses = 0;
    let totalFunctions = 0;
    let avgComplexity = 0;

    for (const file of Object.values(this.files)) {
      totalImports += file.imports.length;
      totalClasses += file.classes.length;
      totalFunctions += file.functions.length;
      avgComplexity += file.complexity.complexityScore;
    }

    avgComplexity = fileCount > 0 ? avgComplexity / fileCount : 0;

    return {
      fileCount,
      totalImports,
      totalClasses,
      totalFunctions,
      avgComplexity
    };
  }
}
