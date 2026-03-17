// 性能分析工具
// 用于在开发和调试时测量代码性能

/**
 * 性能分析记录
 */
export class PerformanceRecord {
  constructor(name) {
    this.name = name;
    this.start = null;
    this.end = null;
    this.duration = 0;
    this.measurements = [];
  }

  startTimer() {
    this.start = process.hrtime.bigint();
    return this;
  }

  stopTimer() {
    this.end = process.hrtime.bigint();
    this.duration = Number(this.end - this.start) / 1e6; // ms
    this.measurements.push(this.duration);
    return this;
  }

  restart() {
    this.startTimer();
    return this;
  }

  /**
   * 获取平均耗时
   */
  get avgDuration() {
    if (this.measurements.length === 0) return 0;
    return this.measurements.reduce((a, b) => a + b, 0) / this.measurements.length;
  }

  /**
   * 获取总耗时
   */
  get totalDuration() {
    return this.measurements.reduce((a, b) => a + b, 0);
  }

  /**
   * 获取测量次数
   */
  get count() {
    return this.measurements.length;
  }
}

/**
 * 性能分析器
 * 管理多个性能记录
 */
export class PerformanceProfiler {
  constructor() {
    this.records = new Map();
    this.enabled = true;
  }

  /**
   * 获取或创建记录
   */
  getRecord(name) {
    if (!this.records.has(name)) {
      this.records.set(name, new PerformanceRecord(name));
    }
    return this.records.get(name);
  }

  /**
   * 开始计时
   */
  start(name) {
    if (!this.enabled) return this;
    this.getRecord(name).startTimer();
    return this;
  }

  /**
   * 停止计时
   */
  stop(name) {
    if (!this.enabled) return this;
    this.getRecord(name).stopTimer();
    return this;
  }

  /**
   * 重启计时
   */
  restart(name) {
    if (!this.enabled) return this;
    this.getRecord(name).restart();
    return this;
  }

  /**
   * 测量函数执行时间
   */
  measure(name, fn) {
    this.start(name);
    const result = fn();
    this.stop(name);
    return result;
  }

  /**
   * 异步函数计时
   */
  async measureAsync(name, fn) {
    this.start(name);
    const result = await fn();
    this.stop(name);
    return result;
  }

  /**
   * 重置记录
   */
  reset(name) {
    this.records.delete(name);
    return this;
  }

  /**
   * 重置所有记录
   */
  resetAll() {
    this.records.clear();
    return this;
  }

  /**
   * 获取记录数据
   */
  get(name) {
    return this.records.get(name)?.measurements || [];
  }

  /**
   * 获取所有记录的汇总
   */
  getSummary() {
    const summary = {};
    for (const [name, record] of this.records) {
      summary[name] = {
        count: record.count,
        total: record.totalDuration.toFixed(2),
        avg: record.avgDuration.toFixed(2),
        min: Math.min(...record.measurements).toFixed(2),
        max: Math.max(...record.measurements).toFixed(2),
        measurements: record.measurements.map(m => Math.round(m * 100) / 100)
      };
    }
    return summary;
  }

  /**
   * 输出JSON格式的性能数据
   */
  toJSON() {
    return {
      enabled: this.enabled,
      records: this.getSummary(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * 输出格式化的性能报告
   */
  toString() {
    const summary = this.getSummary();
    let output = 'Performance Report\n';
    output += '==================\n\n';
    output += 'Name'.padEnd(30) + 'Count'.padStart(8) + 'Total(ms)'.padStart(12) + 'Avg(ms)'.padStart(10) + '\n';
    output += '-'.repeat(60) + '\n';

    const sortedEntries = Object.entries(summary).sort((a, b) => b[1].total - a[1].total);

    for (const [name, data] of sortedEntries) {
      output += `${name.substring(0, 28).padEnd(30)}${data.count.toString().padStart(8)}${data.total.padStart(12)}${data.avg.padStart(10)}\n`;
    }

    output += '\n=== Top 5 Slowest ===\n';
    for (let i = 0; i < Math.min(5, sortedEntries.length); i++) {
      const [name, data] = sortedEntries[i];
      output += `${i + 1}. ${name}: ${data.avg}ms avg (${data.count} calls)\n`;
    }

    return output;
  }

  /**
   * 启用/禁用性能分析
   */
  setEnabled(enabled) {
    this.enabled = enabled;
    return this;
  }

  /**
   * 全局性能分析器实例
   */
  static instance = new PerformanceProfiler();
}

/**
 * 便捷函数：测量函数执行
 */
export function measure(name, fn) {
  return PerformanceProfiler.instance.measure(name, fn);
}

/**
 * 便捷函数：异步函数计时
 */
export async function measureAsync(name, fn) {
  return await PerformanceProfiler.instance.measureAsync(name, fn);
}

/**
 * 便捷函数：开始计时
 */
export function start(name) {
  return PerformanceProfiler.instance.start(name);
}

/**
 * 便捷函数：停止计时
 */
export function stop(name) {
  return PerformanceProfiler.instance.stop(name);
}

/**
 * 导出全局实例
 */
export const profiler = PerformanceProfiler.instance;
