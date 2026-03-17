// Markdown 报告生成器
// 生成可读的 Markdown 格式分析报告

/**
 * 生成 Markdown 格式的分析报告
 */
export class MarkdownReporter {
  constructor() {
    this.name = 'markdown-reporter';
  }

  /**
   * 生成完整的分析报告
   * @param {Object} result - 分析结果
   * @param {Object} options - 选项
   * @returns {string} Markdown 格式的报告
   */
  generate(result, options = {}) {
    const {
      summaryOnly = false,
      maxFiles = 10,
      maxFunctions = 20,
    } = options;

    let report = '# 代码复杂度分析报告\n\n';
    report += this._generateMetadata(result);
    report += this._generateOverview(result);
    report += this._generateStatistics(result);

    if (!summaryOnly) {
      report += this._generateFileDetails(result, maxFiles);
      report += this._generateFunctionDetails(result, maxFunctions);
      report += this._generateHighComplexityFiles(result, maxFiles);
      report += this._generateDependencies(result);
      report += this._generateRecommendations(result);
    }

    return report;
  }

  /**
   * 生成元数据部分
   * @param {Object} result - 分析结果
   * @returns {string} 元数据内容
   */
  _generateMetadata(result) {
    const metadata = result.metadata || {};
    const timestamp = metadata.timestamp || new Date().toISOString();
    const duration = metadata.durationMs || 0;

    let content = '## 概述\n\n';
    content += `- **分析时间**: ${timestamp}\n`;
    content += `- **分析路径**: ${result.projectPath || './'}\n`;
    content += `- **分析器**: ${metadata.analyzer || 'javascript-analyzer'}\n`;
    content += `- **分析耗时**: ${duration}ms\n\n`;
    content += `---\n\n`;

    return content;
  }

  /**
   * 生成项目概览部分
   * @param {Object} result - 分析结果
   * @returns {string} 概览内容
   */
  _generateOverview(result) {
    let content = '## 项目概览\n\n';
    content += `| 指标 | 数值 |\n`;
    content += `|------|------|\n`;

    const files = result.files || [];
    const functions = result.functions || [];
    const classes = result.classes || [];

    content += `| 文件总数 | ${files.length} |\n`;
    content += `| 函数总数 | ${functions.length} |\n`;
    content += `| 类总数 | ${classes.length} |\n`;

    // 计算平均复杂度
    if (files.length > 0) {
      const totalLoc = files.reduce((sum, f) => sum + (f.ast?.lineCount || 0), 0);
      content += `| 总行数 (LOC) | ${totalLoc} |\n`;
      content += `| 平均文件行数 | ${Math.round(totalLoc / files.length)} |\n`;
    }

    content += '\n\n---\n\n';

    return content;
  }

  /**
   * 生成统计信息部分
   * @param {Object} result - 分析结果
   * @returns {string} 统计信息内容
   */
  _generateStatistics(result) {
    let content = '## 统计信息\n\n';

    const files = result.files || [];
    const functions = result.functions || [];
    const classes = result.classes || [];

    // 文件统计
    content += '### 文件统计\n\n';
    content += `| 文件数 | 函数数 | 类数 |\n`;
    content += `|--------|--------|------|\n`;
    content += `| ${files.length} | ${functions.length} | ${classes.length} |\n\n`;

    // 复杂度分布
    content += '### 复杂度分布\n\n';
    const complexityLevels = {
      low: 0,    // 0-25
      medium: 0, // 26-50
      high: 0,   // 51-75
      critical: 0 // 76-100
    };

    for (const file of files) {
      const score = file.complexity?.score || 0;
      if (score <= 25) complexityLevels.low++;
      else if (score <= 50) complexityLevels.medium++;
      else if (score <= 75) complexityLevels.high++;
      else complexityLevels.critical++;
    }

    content += '| 级别 | 数量 | 说明 |\n';
    content += '|------|------|------|\n';
    content += `| 低 (0-25) | ${complexityLevels.low} | 简单文件，易于维护 |\n`;
    content += `| 中 (26-50) | ${complexityLevels.medium} | 一般复杂度 |\n`;
    content += `| 高 (51-75) | ${complexityLevels.high} | 较高复杂度，建议关注 |\n`;
    content += `| 严重 (76-100) | ${complexityLevels.critical} | 高复杂度，建议重构 |\n\n`;

    return content;
  }

  /**
   * 生成文件详情部分
   * @param {Object} result - 分析结果
   * @param {number} maxFiles - 最多显示的文件数
   * @returns {string} 文件详情内容
   */
  _generateFileDetails(result, maxFiles = 10) {
    let content = `## 文件详情（Top ${maxFiles}）\n\n`;

    const files = (result.files || []).map(f => ({
      ...f,
      complexity: f.complexity?.score || 0,
      loc: f.ast?.lineCount || 0
    })).sort((a, b) => b.complexity - a.complexity);

    if (files.length === 0) {
      content += '无文件数据。\n\n';
      return content;
    }

    content += '| 文件 | 行数 | 复杂度 | 函数数 | 类数 |\n';
    content += '|------|------|--------|--------|------|\n';

    for (const file of files.slice(0, maxFiles)) {
      content += `| ${file.fileName} | ${file.loc} | ${file.complexity} | ${file.functions?.length || 0} | ${file.classes?.length || 0} |\n`;
    }

    content += '\n\n';

    return content;
  }

  /**
   * 生成函数详情部分
   * @param {Object} result - 分析结果
   * @param {number} maxFunctions - 最多显示的函数数
   * @returns {string} 函数详情内容
   */
  _generateFunctionDetails(result, maxFunctions = 20) {
    let content = `## 函数详情（Top ${maxFunctions}）\n\n`;

    const functions = (result.functions || []).map(f => ({
      ...f,
      complexity: f.complexity?.cyclomatic || 0
    })).sort((a, b) => (b.complexity || 0) - (a.complexity || 0));

    if (functions.length === 0) {
      content += '无函数数据。\n\n';
      return content;
    }

    content += '| 文件 | 函数名 | 复杂度 | 行数 | 参数数 |\n';
    content += '|------|--------|--------|------|--------|\n';

    for (const func of functions.slice(0, maxFunctions)) {
      content += `| ${func.file || ''} | ${func.name} | ${func.complexity} | ${func.lineCount || 0} | ${func.parameters?.length || 0} |\n`;
    }

    content += '\n\n';

    return content;
  }

  /**
   * 生成高复杂度文件部分
   * @param {Object} result - 分析结果
   * @param {number} maxFiles - 最多显示的文件数
   * @returns {string} 高复杂度文件内容
   */
  _generateHighComplexityFiles(result, maxFiles = 10) {
    let content = '## 高复杂度文件分析\n\n';

    const files = (result.files || []).map(f => ({
      ...f,
      complexity: f.complexity?.score || 0,
      cyclomatic: f.complexity?.cyclomatic || 0,
      halstead: f.complexity?.halstead?.volume || 0,
      maintainability: f.complexity?.MaintainabilityIndex || 0,
      loc: f.ast?.lineCount || 0
    })).sort((a, b) => b.complexity - a.complexity);

    const highComplexityFiles = files.filter(f => f.complexity > 50);

    if (highComplexityFiles.length === 0) {
      content += '未发现高复杂度文件。\n\n';
      return content;
    }

    content += `发现 ${highComplexityFiles.length} 个高复杂度文件：\n\n`;

    for (const file of highComplexityFiles.slice(0, maxFiles)) {
      content += `### ${file.fileName}\n\n`;
      content += `- **复杂度分数**: ${file.complexity}\n`;
      content += `- **环路复杂度**: ${file.cyclomatic}\n`;
      content += `- **Halstead 体积**: ${file.halstead}\n`;
      content += `- **可维护性指数**: ${file.maintainability}\n`;
      content += `- **总行数**: ${file.loc}\n`;
      content += `- **函数数**: ${file.functions?.length || 0}\n`;
      content += `- **类数**: ${file.classes?.length || 0}\n\n`;
    }

    content += '---\n\n';

    return content;
  }

  /**
   * 生成依赖关系部分
   * @param {Object} result - 分析结果
   * @returns {string} 依赖关系内容
   */
  _generateDependencies(result) {
    let content = '## 依赖关系分析\n\n';

    const imports = result.imports || [];
    const graph = result.graph || {};

    content += `### 依赖统计\n\n`;
    content += `- **总导入数**: ${imports.length}\n\n`;

    // 生成依赖热力图（文本形式）
    const dependencyMap = {};
    for (const imp of imports) {
      const source = imp.file || imp.source || 'unknown';
      if (!dependencyMap[source]) {
        dependencyMap[source] = [];
      }
      dependencyMap[source].push(imp.source || 'unknown');
    }

    content += '### 依赖热力图（按文件）\n\n';
    content += '| 源文件 | 依赖数 | 依赖模块 |\n';
    content += '|--------|--------|----------|\n';

    const sortedFiles = Object.entries(dependencyMap)
      .map(([file, deps]) => ({ file, deps }))
      .sort((a, b) => b.deps.length - a.deps.length);

    for (const item of sortedFiles.slice(0, 10)) {
      const depsStr = item.deps.slice(0, 5).join(', ');
      content += `| ${item.file} | ${item.deps.length} | ${depsStr}${item.deps.length > 5 ? '...' : ''} |\n`;
    }

    content += '\n\n';

    return content;
  }

  /**
   * 生成建议部分
   * @param {Object} result - 分析结果
   * @returns {string} 建议内容
   */
  _generateRecommendations(result) {
    let content = '## 优化建议\n\n';

    const recommendations = [];
    const files = result.files || [];

    // 检查高复杂度文件
    const highComplexityFiles = files.filter(f => {
      const score = f.complexity?.score || 0;
      return score > 75;
    });

    if (highComplexityFiles.length > 0) {
      recommendations.push({
        priority: 'high',
        title: '重构高复杂度文件',
        description: `发现 ${highComplexityFiles.length} 个文件复杂度超过 75，建议进行重构。`
      });
    }

    // 检查大文件
    const largeFiles = files.filter(f => (f.ast?.lineCount || 0) > 500);
    if (largeFiles.length > 0) {
      recommendations.push({
        priority: 'medium',
        title: '拆分大文件',
        description: `发现 ${largeFiles.length} 个文件超过 500 行，建议按功能拆分。`
      });
    }

    // 检查高依赖文件
    const graph = result.graph || {};
    const highDependencyFiles = (graph.nodes || []).filter(n => n.importCount > 10);
    if (highDependencyFiles.length > 0) {
      recommendations.push({
        priority: 'medium',
        title: '减少模块依赖',
        description: `发现 ${highDependencyFiles.length} 个文件依赖过多，建议引入中间层或接口。`
      });
    }

    // 检查高环路复杂度函数
    const complexFunctions = (result.functions || []).filter(f => {
      const cc = f.complexity?.cyclomatic || f.cyclomatic || 0;
      return cc > 10;
    });
    if (complexFunctions.length > 0) {
      recommendations.push({
        priority: 'high',
        title: '简化复杂函数逻辑',
        description: `发现 ${complexFunctions.length} 个函数环路复杂度超过 10，建议拆分为多个小函数。`
      });
    }

    if (recommendations.length === 0) {
      content += '🎉 项目代码质量良好，无需立即优化！\n\n';
    } else {
      // 按优先级排序
      recommendations.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });

      for (const rec of recommendations) {
        content += `### ${rec.priority === 'high' ? '🔴 ' : ''}${rec.priority === 'medium' ? '🟡 ' : ''}${rec.title}\n\n`;
        content += `${rec.description}\n\n`;
      }
    }

    return content;
  }

  /**
   * 将报告写入文件
   * @param {Object} result - 分析结果
   * @param {string} outputPath - 输出文件路径
   * @param {Object} options - 选项
   * @returns {Promise<string>} 输出文件路径
   */
  async write(result, outputPath, options = {}) {
    const fs = await import('fs/promises');
    const path = await import('path');

    const dirPath = path.dirname(outputPath);
    await fs.mkdir(dirPath, { recursive: true });

    const content = this.generate(result, options);
    await fs.writeFile(outputPath, content, 'utf-8');

    return outputPath;
  }
}

/**
 * 快速生成 Markdown 报告的函数
 * @param {Object} result - 分析结果
 * @param {Object} options - 选项
 * @returns {string} Markdown 格式的报告
 */
export function generateMarkdownReport(result, options = {}) {
  const reporter = new MarkdownReporter();
  return reporter.generate(result, options);
}
