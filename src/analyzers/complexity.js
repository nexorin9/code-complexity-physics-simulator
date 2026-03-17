// 复杂度指标计算器
// 实现多种代码复杂度指标

import * as acorn from 'acorn';

/**
 * 环路复杂度（Cyclomatic Complexity）计算器
 * 基于McCabe公式: M = E - N + 2P
 * 对于单个函数: M = 判定节点数 + 1
 */
export class CyclomaticComplexity {
  constructor() {
    this.decisionPoints = {
      // 条件判断
      IfStatement: 1,
      ForStatement: 1,
      ForInStatement: 1,
      ForOfStatement: 1,
      WhileStatement: 1,
      DoWhileStatement: 1,
      ConditionalExpression: 1,
      LogicalANDExpression: 1,
      LogicalORExpression: 1,

      // 异常处理
      TryStatement: 1,
      CatchClause: 1,

      // 其他判定
      BinaryExpression: 0, // 需要检查具体操作符
      SequenceExpression: 0,
    };
  }

  /**
   * 计算环路复杂度
   * @param {string|Object} codeOrAst - 代码字符串或 AST 节点
   * @returns {number} 环路复杂度
   */
  static calculate(codeOrAst) {
    let ast;
    if (typeof codeOrAst === 'string') {
      ast = acorn.parse(codeOrAst, {
        sourceType: 'module',
        ecmaVersion: 'latest'
      });
    } else {
      ast = codeOrAst;
    }

    let complexity = 1; // 基础复杂度

    // 遍历 AST 计算判定节点
    const walk = (node) => {
      if (!node || typeof node !== 'object') return;

      // 条件判断 - 每个增加复杂度 1
      if (node.type === 'IfStatement') {
        complexity++;
        walk(node.consequent);
        walk(node.alternate);
        return;
      }

      if (node.type === 'ForStatement') {
        complexity++;
        if (node.init) walk(node.init);
        if (node.test) walk(node.test);
        if (node.update) walk(node.update);
        walk(node.body);
        return;
      }

      if (node.type === 'ForInStatement' || node.type === 'ForOfStatement') {
        complexity++;
        walk(node.body);
        return;
      }

      if (node.type === 'WhileStatement' || node.type === 'DoWhileStatement') {
        complexity++;
        walk(node.body);
        return;
      }

      if (node.type === 'ConditionalExpression') {
        complexity++;
        walk(node.consequent);
        walk(node.alternate);
        return;
      }

      // 逻辑运算符 - 每个增加复杂度 1
      if (node.type === 'LogicalExpression' &&
        (node.operator === '&&' || node.operator === '||')) {
        complexity++;
        walk(node.left);
        walk(node.right);
        return;
      }

      // 二元表达式中的比较运算符
      if (node.type === 'BinaryExpression' &&
        ['===', '!==', '==', '!=', '<', '<=', '>', '>='].includes(node.operator)) {
        complexity++;
        walk(node.left);
        walk(node.right);
        return;
      }

      // 顺序遍历子节点
      for (const key in node) {
        if (key === 'loc' || key === 'range') continue;
        const child = node[key];
        if (Array.isArray(child)) {
          child.forEach(walk);
        } else if (child && typeof child === 'object') {
          walk(child);
        }
      }
    };

    walk(ast);
    return complexity;
  }
}

/**
 * 可维护性指数（Maintainability Index）计算器
 * 基于 Microsoft 的公式:
 * MI = max(0, 171 - 5.2 * ln(V) - 0.23 * CC - 16.2 * ln(L) + 50 * sin(sqrt(2.4 * CM)))
 * 这是一个简化的版本
 */
export class MaintainabilityIndex {
  /**
   * 计算简化版可维护性指数
   * @param {Object} stats - 代码统计信息
   * @returns {number} 可维护性指数（0-100）
   */
  static calculate(stats) {
    const {
      loc = 0,           // 总行数
      functionCount = 0, // 函数数量
      classCount = 0,    // 类数量
      cyclomaticComplexity = 0, // 平均环路复杂度
      parameterCount = 0 // 总参数数量
    } = stats;

    if (loc === 0) return 100;

    // 简化公式：
    // MI = 171 - 5.2*ln(LOC) - 0.23*CC - 16.2*ln(LOC/100) + 50*sin(sqrt(2.4*commentRatio))
    // 这里使用更简单的版本

    // LOC 影响（行数越少越好）
    const locFactor = Math.log(loc) * 5.2;

    // 复杂度影响（复杂度越低越好）
    const ccFactor = cyclomaticComplexity * 0.23;

    // 代码量归一化
    const normalizedLoc = Math.max(1, loc / 100);
    const locNormalizedFactor = Math.log(normalizedLoc) * 16.2;

    // 参数数量影响（参数越多越难维护）
    const paramFactor = parameterCount * 0.5;

    // 基础分裂度（函数和类越多，结构越清晰）
    const structureFactor = Math.log(functionCount + classCount + 1) * 2;

    let mi = 171 - locFactor - ccFactor - locNormalizedFactor - paramFactor + structureFactor;

    // 限制在 0-100 范围
    mi = Math.max(0, Math.min(100, mi));

    return Math.round(mi);
  }

  /**
   * 根据指数给出可维护性评级
   * @param {number} mi - 可维护性指数
   * @returns {string} 评级
   */
  static getRating(mi) {
    if (mi >= 85) return 'very-high';
    if (mi >= 65) return 'high';
    if (mi >= 45) return 'medium';
    if (mi >= 20) return 'low';
    return 'very-low';
  }
}

/**
 * Halstead 体积度量计算器
 * 基于 Halstead 复杂度度量：
 * n1 = 用户定义的操作数数量
 * n2 = 用户定义的运算符数量
 * N1 = 所有操作数的出现次数
 * N2 = 所有运算符的出现次数
 * V = N * log2(n) 其中 N = N1 + N2, n = n1 + n2
 */
export class HalsteadVolume {
  constructor() {
    this.operators = new Set([
      '+', '-', '*', '/', '%', '++', '--', '+=', '-=', '*=', '/=', '%=',
      '===', '!==', '==', '!=', '<', '<=', '>', '>=',
      '&&', '||', '!', '??', '?.', '.', '[', ']',
      '{', '}', '(', ')', ',', ';', ':', '?',
      '=', '=>', 'in', 'instanceof', 'new', 'typeof', 'void', 'delete',
      'of'
    ]);

    this.keywords = new Set([
      'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue',
      'return', 'yield', 'await', 'async', 'function', 'var', 'let', 'const',
      'class', 'extends', 'import', 'export', 'from', 'default', 'try', 'catch',
      'finally', 'throw', 'new', 'this', 'typeof', 'instanceof', 'in', 'of',
      'void', 'delete', 'in', 'of', 'get', 'set', 'static', 'readonly',
      'async', 'await', 'using', 'as', 'implements', 'interface', 'type',
      'namespace', 'module', 'constructor', 'super'
    ]);
  }

  /**
   * 计算 Halstead 度量
   * @param {string} code - 代码字符串
   * @returns {Object} Halstead 度量
   */
  static calculate(code) {
    const visitor = new HalsteadVolume();
    return visitor._calculate(code);
  }

  _calculate(code) {
    const tokens = this._tokenize(code);

    const operators = [];
    const operands = [];

    for (const token of tokens) {
      if (this._isOperator(token)) {
        operators.push(token);
      } else if (this._isOperand(token)) {
        operands.push(token);
      }
    }

    const n1 = new Set(operators).size; // 独特的操作数
    const n2 = new Set(operands).size;  // 独特的操作数

    const N1 = operators.length; // 操作数总数
    const N2 = operands.length;  // 操作数总数

    // Halstead Volume: V = N * log2(n), n = n1 + n2, N = N1 + N2
    const n = n1 + n2;
    const N = N1 + N2;

    const volume = n > 0 ? N * Math.log2(n) : 0;

    // Difficulty: D = (n1 / 2) * (N2 / n2)
    const difficulty = (n2 > 0) ? (n1 / 2) * (N2 / n2) : 0;

    // Effort: E = D * V
    const effort = volume * difficulty;

    // Errors Estimate: B = (V * 2/3) / 3000
    const errors = Math.pow(volume, 2 / 3) / 3000;

    // Language Level: L = 1 / (difficulty + 1)
    const level = 1 / (difficulty + 1);

    return {
      uniqueOperators: n1,
      uniqueOperands: n2,
      totalOperators: N1,
      totalOperands: N2,
      volume: Math.round(volume * 100) / 100,
      difficulty: Math.round(difficulty * 100) / 100,
      effort: Math.round(effort * 100) / 100,
      errors: Math.round(errors * 1000) / 1000,
      level: Math.round(level * 100) / 100
    };
  }

  _tokenize(code) {
    const tokens = [];
    const lines = code.split('\n');

    for (const line of lines) {
      // 移除注释
      let cleanLine = line;
      // 移除单行注释
      const commentIdx = cleanLine.indexOf('//');
      if (commentIdx >= 0) {
        cleanLine = cleanLine.substring(0, commentIdx);
      }
      // 简单的字符串处理（忽略字符串内容）
      cleanLine = cleanLine.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, '""');

      // 分词
      const regex = /([a-zA-Z_$][a-zA-Z0-9_$]*)|([^\sa-zA-Z0-9_$])/g;
      let match;
      while ((match = regex.exec(cleanLine)) !== null) {
        if (match[1]) {
          tokens.push(match[1]); // 标识符/关键字
        } else if (match[2]) {
          tokens.push(match[2]); // 运算符
        }
      }
    }

    return tokens;
  }

  _isOperator(token) {
    return this.operators.has(token) || this.keywords.has(token);
  }

  _isOperand(token) {
    return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(token) && !this.keywords.has(token);
  }
}

/**
 * LOC（Lines of Code）计算器
 */
export class LoCCalculator {
  /**
   * 计算代码行数
   * @param {string} code - 代码字符串
   * @returns {Object} 行数统计
   */
  static calculate(code) {
    const lines = code.split('\n');
    const totalLines = lines.length;
    const codeLines = lines.filter(line => line.trim().length > 0).length;
    const emptyLines = totalLines - codeLines;

    // 计算注释行数
    let commentLines = 0;
    let inBlockComment = false;

    for (const line of lines) {
      const trimmed = line.trim();

      if (inBlockComment) {
        commentLines++;
        if (trimmed.includes('*/')) {
          inBlockComment = false;
        }
      } else if (trimmed.startsWith('//')) {
        commentLines++;
      } else if (trimmed.startsWith('/*')) {
        commentLines++;
        if (!trimmed.endsWith('*/')) {
          inBlockComment = true;
        }
      }
    }

    return {
      total: totalLines,
      code: codeLines,
      empty: emptyLines,
      comments: commentLines,
      commentRatio: totalLines > 0 ? commentLines / totalLines : 0
    };
  }
}

/**
 * 复杂度分析器 - 主要导出类
 */
export class ComplexityAnalyzer {
  constructor() {
    this.name = 'complexity-analyzer';
  }

  /**
   * 分析单个文件的复杂度
   * @param {string} filePath - 文件路径
   * @param {string} code - 文件内容
   * @returns {Object} 复杂度分析结果
   */
  analyzeFile(filePath, code) {
    const loc = LoCCalculator.calculate(code);
    const cyclomatic = CyclomaticComplexity.calculate({ code });
    const halstead = HalsteadVolume.calculate(code);

    // 综合复杂度分数（归一化后加权）
    const complexityScore = this._calculateComplexityScore({
      loc,
      cyclomatic,
      halstead
    });

    return {
      filePath,
      complexity: {
        score: complexityScore,
        cyclomatic: cyclomatic,
        halstead: halstead,
        MaintainabilityIndex: MaintainabilityIndex.calculate({
          loc: loc.code,
          cyclomaticComplexity: cyclomatic,
          parameterCount: halstead.totalOperands
        })
      },
      metrics: {
        loc: {
          total: loc.total,
          code: loc.code,
          empty: loc.empty,
          comments: loc.comments,
          commentRatio: loc.commentRatio
        },
        halstead: halstead
      }
    };
  }

  /**
   * 计算综合复杂度分数（0-100）
   * @param {Object} metrics - 各种度量
   * @returns {number} 复杂度分数
   */
  _calculateComplexityScore(metrics) {
    const { loc, cyclomatic, halstead } = metrics;

    // LOC 分数（行数越少越好，归一化）
    // 假设平均文件 200 行，超过则分数下降
    const locScore = Math.min(100, Math.max(0, 100 - Math.max(0, loc.total - 50) / 2));

    // 环路复杂度分数（越低越好）
    const ccScore = Math.min(100, Math.max(0, 100 - cyclomatic));

    // Halstead 体积分数（体积越小越好）
    const halsteadScore = Math.min(100, Math.max(0, 100 - Math.log2(halstead.volume + 1) * 10));

    // 综合分数（加权平均）
    return Math.round((locScore * 0.4 + ccScore * 0.35 + halsteadScore * 0.25));
  }

  /**
   * 分析多个文件
   * @param {string[]} filePaths - 文件路径数组
   * @param {string[]} codes - 文件内容数组
   * @returns {Object[]} 分析结果数组
   */
  analyzeMultiple(filePaths, codes) {
    return filePaths.map((path, index) => this.analyzeFile(path, codes[index]));
  }
}

