// Python 静态分析器
// 使用正则表达式和简单解析提取函数、类、依赖关系
// 避免依赖外部 Python 运行时，使用纯 JavaScript 实现

import { DependencyGraphAnalyzer } from './dependency-graph.js';
import { getBaseName, getRelativePath } from '../utils/fs.js';

/**
 * Python 代码分析器
 * 基于正则表达式和简单解析，提取函数、类、import 语句
 */
export class PythonAnalyzer extends DependencyGraphAnalyzer {
  constructor(options = {}) {
    super();
    this.name = 'python-analyzer';
    this.options = options;
    this.functions = [];
    this.classes = [];
    this.imports = [];
    this.exports = [];
    this.symbols = {}; // 符号表: name -> [{type, file, line, ...}]
    this.dependencyGraph = {}; // 邻接表表示的依赖图
  }

  /**
   * 提取函数定义信息
   * @param {string} line - 函数定义行
   * @param {number} lineNum - 行号
   * @param {string} fileName - 文件名
   * @returns {Object|null} 函数信息
   */
  extractFunctionInfo(line, lineNum, fileName) {
    const funcMatch = line.match(/^def\s+(\w+)\s*\(([^)]*)\)\s*(?::\s*(.*))?$/);
    if (funcMatch) {
      const params = funcMatch[2]
        .split(',')
        .map(p => p.trim())
        .filter(p => p)
        .map(p => p.replace(/=.*/, '').trim()); // 移除默认值

      return {
        type: 'function',
        name: funcMatch[1],
        line: lineNum,
        file: fileName,
        parameters: params,
        bodyLength: 0, // 需要后续计算
        isAsync: false,
        isGenerator: false,
        lineCount: 1,
        returnType: funcMatch[3] || null
      };
    }
    return null;
  }

  /**
   * 提取类定义信息
   * @param {string} line - 类定义行
   * @param {number} lineNum - 行号
   * @param {string} fileName - 文件名
   * @returns {Object|null} 类信息
   */
  extractClassInfo(line, lineNum, fileName) {
    const classMatch = line.match(/^class\s+(\w+)\s*(?:\(([^)]*)\))?\s*:/);
    if (classMatch) {
      return {
        type: 'class',
        name: classMatch[1],
        line: lineNum,
        file: fileName,
        extends: classMatch[2]
          ? classMatch[2]
              .split(',')
              .map(e => e.trim())
              .filter(e => e)
          : [],
        methods: []
      };
    }
    return null;
  }

  /**
   * 提取 import 语句
   * @param {string} line - import 行
   * @param {number} lineNum - 行号
   * @param {string} fileName - 文件名
   * @returns {Object|null} import 信息
   */
  extractImportInfo(line, lineNum, fileName) {
    // import module
    let importMatch = line.match(/^import\s+(.+)$/);
    if (importMatch) {
      const modules = importMatch[1]
        .split(',')
        .map(m => m.trim())
        .map(m => m.replace(/as\s+.*$/, '').trim());
      return {
        type: 'import',
        source: modules,
        specifiers: [],
        line: lineNum,
        file: fileName
      };
    }

    // from module import ...
    importMatch = line.match(/^from\s+([\w.]+)\s+import\s+(.+)$/);
    if (importMatch) {
      const source = importMatch[1];
      const items = importMatch[2]
        .split(',')
        .map(i => i.trim())
        .map(i => {
          const asMatch = i.match(/(\w+)\s*(?:as\s+(\w+))?/);
          if (asMatch) {
            return {
              local: asMatch[2] || asMatch[1],
              imported: asMatch[1]
            };
          }
          return { local: i, imported: i };
        });

      return {
        type: 'from-import',
        source: source,
        specifiers: items,
        line: lineNum,
        file: fileName
      };
    }

    return null;
  }

  /**
   * 提取 docstring/注释信息
   * @param {string[]} lines - 所有行
   * @param {number} startLine - 开始行
   * @returns {string} 注释内容
   */
  extractDocstring(lines, startLine) {
    let docstring = '';
    let inDocstring = false;
    let quoteChar = '';

    for (let i = startLine; i < lines.length; i++) {
      const line = lines[i].trim();

      if (!inDocstring) {
        if (line.startsWith('"""') || line.startsWith("'''")) {
          inDocstring = true;
          quoteChar = line[0] === '"' ? '"""' : "'''";
          docstring += line.replace(quoteChar, '').trim();
          if (line.endsWith(quoteChar) && line.length > 6) {
            break;
          }
        } else if (line.startsWith('#')) {
          docstring += line.replace(/^#\s*/, '').trim() + '\n';
        } else {
          break;
        }
      } else {
        docstring += line + '\n';
        if (line.includes(quoteChar)) {
          break;
        }
      }
    }

    return docstring.substring(0, 200);
  }

  /**
   * 分析 Python 文件
   * @param {string} filePath - 文件路径
   * @param {string} content - 文件内容
   * @returns {Object} 分析结果
   */
  analyzeFile(filePath, content) {
    const fileName = getRelativePath(filePath, this.options.baseDir || process.cwd());
    const lines = content.split('\n');
    const result = {
      filePath,
      fileName,
      functions: [],
      classes: [],
      imports: [],
      exports: [],
      docstrings: [],
      errors: [],
      ast: {
        lineCount: lines.length,
        tokenCount: 0,
        functionCount: 0,
        classCount: 0
      }
    };

    let currentClass = null;
    let currentFunction = null;
    let functionStartLine = 0;
    let functionIndent = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNum = i + 1;
      const trimmedLine = line.trim();

      // 跳过空行和注释
      if (!trimmedLine || trimmedLine.startsWith('#')) {
        continue;
      }

      // 检查函数结束
      if (currentFunction && trimmedLine.length > 0) {
        const currentIndent = line.search(/\S|$/);
        if (currentIndent <= functionIndent && !trimmedLine.startsWith('def ') && !trimmedLine.startsWith('class ')) {
          currentFunction = null;
        }
      }

      // 检查类定义
      const classInfo = this.extractClassInfo(trimmedLine, lineNum, fileName);
      if (classInfo) {
        result.classes.push(classInfo);
        this.classes.push(classInfo);
        currentClass = classInfo;

        // 添加到符号表
        if (classInfo.name) {
          if (!this.symbols[classInfo.name]) {
            this.symbols[classInfo.name] = [];
          }
          this.symbols[classInfo.name].push({
            type: 'class',
            file: fileName,
            line: classInfo.line,
            name: classInfo.name
          });
        }

        // 提取文档字符串
        if (i + 1 < lines.length) {
          const docstring = this.extractDocstring(lines, i + 1);
          if (docstring) {
            classInfo.docstring = docstring;
            result.docstrings.push({
              type: 'class-docstring',
              name: classInfo.name,
              content: docstring
            });
          }
        }

        continue;
      }

      // 检查函数定义
      const funcInfo = this.extractFunctionInfo(trimmedLine, lineNum, fileName);
      if (funcInfo) {
        funcInfo.classContext = currentClass?.name || null;
        result.functions.push(funcInfo);
        this.functions.push(funcInfo);

        // 添加到符号表
        if (funcInfo.name) {
          if (!this.symbols[funcInfo.name]) {
            this.symbols[funcInfo.name] = [];
          }
          this.symbols[funcInfo.name].push({
            type: 'function',
            file: fileName,
            line: funcInfo.line,
            name: funcInfo.name,
            classContext: funcInfo.classContext
          });
        }

        // 计算函数行数
        functionStartLine = lineNum;
        functionIndent = line.search(/\S|$/);

        // 提取文档字符串
        if (i + 1 < lines.length) {
          const docstring = this.extractDocstring(lines, i + 1);
          if (docstring) {
            funcInfo.docstring = docstring;
            result.docstrings.push({
              type: 'function-docstring',
              name: funcInfo.name,
              content: docstring
            });
          }
        }

        // 计算函数行数（简单估算）
        let funcEndLine = lineNum;
        let funcIndentLevel = -1;
        for (let j = i + 1; j < lines.length; j++) {
          const nextLine = lines[j];
          if (nextLine.trim() === '') continue;
          const nextIndent = nextLine.search(/\S|$/);
          if (funcIndentLevel < 0) {
            funcIndentLevel = nextIndent;
          }
          // 检查是否是新函数或类定义
          if (nextIndent <= functionIndent && (nextLine.trim().startsWith('def ') || nextLine.trim().startsWith('class '))) {
            break;
          }
          funcEndLine = j + 1;
        }
        funcInfo.lineCount = funcEndLine - funcInfo.line + 1;

        currentFunction = funcInfo;
        continue;
      }

      // 检查 import 语句
      const importInfo = this.extractImportInfo(trimmedLine, lineNum, fileName);
      if (importInfo) {
        result.imports.push(importInfo);
        this.imports.push(importInfo);

        // 添加依赖边（仅针对 from-import）
        if (importInfo.type === 'from-import') {
          this._addDependency(fileName, importInfo.source);
        }
      }

      // 检查 from __future__ import
      if (trimmedLine.startsWith('from __future__')) {
        result.imports.push({
          type: 'future-import',
          source: '__future__',
          specifiers: [],
          line: lineNum,
          file: fileName
        });
      }
    }

    // 统计信息
    result.ast = {
      lineCount: lines.length,
      tokenCount: lines.length,
      functionCount: result.functions.length,
      classCount: result.classes.length
    };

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
      const result = await this.analyzeFileAsync(filePath);
      results.push(result);
    }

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
        parameters: func.parameters?.length || 0,
        isAsync: func.isAsync,
        lineCount: func.lineCount || 1,
        classContext: func.classContext || null
      });
    }

    for (const classInfo of this.classes) {
      this.addNode({
        id: `${classInfo.file}:${classInfo.name}`,
        label: classInfo.name,
        type: 'class',
        file: classInfo.file,
        line: classInfo.line,
        methodCount: 0, // TODO: 统计方法数
        extends: classInfo.extends?.join(', ') || null
      });
    }

    // 构建边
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
   * 分析目录中的所有 Python 文件
   * @param {string} dir - 目录路径
   * @returns {Promise<Object>} 分析结果
   */
  async analyzeDirectory(dir) {
    const { scanFiles } = await import('../utils/fs.js');
    const files = await scanFiles(dir, ['.py']);
    return this.analyze(files);
  }
}

// 导出默认分析器
export const PythonAnalyzerDefault = PythonAnalyzer;
