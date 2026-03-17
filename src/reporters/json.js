// JSON 报告生成器
// 生成结构化的 JSON 格式分析报告

/**
 * 生成 JSON 格式的分析报告
 */
export class JsonReporter {
  constructor() {
    this.name = 'json-reporter';
  }

  /**
   * 生成完整的分析报告
   * @param {Object} result - 分析结果
   * @param {Object} options - 选项
   * @returns {Object} JSON 格式的报告
   */
  generate(result, options = {}) {
    const {
      includeFullFiles = true,
      includeFullFunctions = true,
      includeGraph = true,
    } = options;

    const metadata = result.metadata || {};
    const files = result.files || [];
    const functions = result.functions || [];
    const classes = result.classes || [];

    // 计算聚合统计
    const stats = this._calculateStats(files, functions, classes);

    // 计算复杂度分布
    const complexityDistribution = this._calculateComplexityDistribution(files);

    // 计算高复杂度文件
    const highComplexityFiles = this._getHighComplexityFiles(files);

    // 计算依赖统计
    const dependencyStats = this._calculateDependencyStats(result);

    const report = {
      metadata: {
        ...metadata,
        generatedAt: new Date().toISOString(),
      },
      summary: {
        projectPath: result.projectPath || './',
        totalFiles: files.length,
        totalFunctions: functions.length,
        totalClasses: classes.length,
        ...stats,
      },
      complexityDistribution: complexityDistribution,
      highComplexityFiles: highComplexityFiles,
      dependencyAnalysis: dependencyStats,
      files: includeFullFiles
        ? files.map(f => ({
            fileName: f.fileName,
            filePath: f.filePath,
            ast: f.ast,
            functions: f.functions,
            classes: f.classes,
            imports: f.imports,
            exports: f.exports,
            errors: f.errors,
            complexity: f.complexity,
          }))
        : files.map(f => ({
            fileName: f.fileName,
            complexity: f.complexity?.score || 0,
            loc: f.ast?.lineCount || 0,
          })),
      functions: includeFullFunctions
        ? functions.map(f => ({
            ...f,
            complexity: f.complexity,
          }))
        : functions.map(f => ({
            name: f.name,
            file: f.file,
            complexity: f.complexity?.cyclomatic || 0,
          })),
      classes: classes.map(c => ({
        name: c.name,
        file: c.file,
        methods: c.methods,
        extends: c.extends,
      })),
      graph: includeGraph ? result.graph : undefined,
      symbols: result.symbols || undefined,
      dependencyGraph: result.dependencyGraph || undefined,
    };

    return report;
  }

  /**
   * 计算聚合统计
   * @param {Array} files - 文件列表
   * @param {Array} functions - 函数列表
   * @param {Array} classes - 类列表
   * @returns {Object} 统计数据
   */
  _calculateStats(files, functions, classes) {
    const totalLoc = files.reduce((sum, f) => sum + (f.ast?.lineCount || 0), 0);
    const totalFunctions = functions.length;
    const totalClasses = classes.length;

    // 平均复杂度
    let avgComplexity = 0;
    if (files.length > 0) {
      avgComplexity = Math.round(
        files.reduce((sum, f) => sum + (f.complexity?.score || 0), 0) / files.length
      );
    }

    // 复杂度分布
    let lowComplexity = 0;
    let mediumComplexity = 0;
    let highComplexity = 0;
    let criticalComplexity = 0;

    for (const file of files) {
      const score = file.complexity?.score || 0;
      if (score <= 25) lowComplexity++;
      else if (score <= 50) mediumComplexity++;
      else if (score <= 75) highComplexity++;
      else criticalComplexity++;
    }

    return {
      totalLoc: totalLoc,
      avgLoc: files.length > 0 ? Math.round(totalLoc / files.length) : 0,
      totalFunctions: totalFunctions,
      totalClasses: totalClasses,
      avgComplexity: avgComplexity,
      complexityDistribution: {
        low: lowComplexity,
        medium: mediumComplexity,
        high: highComplexity,
        critical: criticalComplexity,
      },
    };
  }

  /**
   * 计算复杂度分布
   * @param {Array} files - 文件列表
   * @returns {Object} 复杂度分布
   */
  _calculateComplexityDistribution(files) {
    const distribution = {
      '0-25': 0,
      '26-50': 0,
      '51-75': 0,
      '76-100': 0,
    };

    for (const file of files) {
      const score = file.complexity?.score || 0;
      if (score <= 25) distribution['0-25']++;
      else if (score <= 50) distribution['26-50']++;
      else if (score <= 75) distribution['51-75']++;
      else distribution['76-100']++;
    }

    return distribution;
  }

  /**
   * 获取高复杂度文件
   * @param {Array} files - 文件列表
   * @returns {Array} 高复杂度文件列表
   */
  _getHighComplexityFiles(files) {
    return files
      .filter(f => (f.complexity?.score || 0) > 50)
      .map(f => ({
        fileName: f.fileName,
        complexity: f.complexity?.score || 0,
        cyclomatic: f.complexity?.cyclomatic || 0,
        halstead: f.complexity?.halstead?.volume || 0,
        maintainability: f.complexity?.MaintainabilityIndex || 0,
        loc: f.ast?.lineCount || 0,
      }))
      .sort((a, b) => b.complexity - a.complexity);
  }

  /**
   * 计算依赖统计
   * @param {Object} result - 分析结果
   * @returns {Object} 依赖统计
   */
  _calculateDependencyStats(result) {
    const imports = result.imports || [];
    const graph = result.graph || {};

    // 统计每个文件的依赖数
    const dependencyMap = {};
    for (const imp of imports) {
      const source = imp.file || imp.source || 'unknown';
      if (!dependencyMap[source]) {
        dependencyMap[source] = {
          count: 0,
          modules: new Set(),
        };
      }
      dependencyMap[source].count++;
      dependencyMap[source].modules.add(imp.source || 'unknown');
    }

    // 转换为数组并排序
    const topDependencies = Object.entries(dependencyMap)
      .map(([file, data]) => ({
        file,
        importCount: data.count,
        modules: [...data.modules],
      }))
      .sort((a, b) => b.importCount - a.importCount);

    return {
      totalImports: imports.length,
      topDependentFiles: topDependencies.slice(0, 10),
    };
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
    await fs.writeFile(outputPath, JSON.stringify(content, null, 2), 'utf-8');

    return outputPath;
  }

  /**
   * 将报告转换为字符串
   * @param {Object} result - 分析结果
   * @param {Object} options - 选项
   * @returns {string} JSON 字符串
   */
  stringify(result, options = {}) {
    const content = this.generate(result, options);
    return JSON.stringify(content, null, 2);
  }
}

/**
 * 快速生成 JSON 报告的函数
 * @param {Object} result - 分析结果
 * @param {Object} options - 选项
 * @returns {Object} JSON 格式的报告
 */
export function generateJsonReport(result, options = {}) {
  const reporter = new JsonReporter();
  return reporter.generate(result, options);
}
