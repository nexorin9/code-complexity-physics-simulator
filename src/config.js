// Code Complexity Physics Simulator - Configuration Loader
// 加载配置文件 .code-complexity-rc.json 或 package.json 中的 codeComplexity 字段

import fs from 'fs/promises';
import path from 'path';

// 默认配置
const defaultConfig = {
  // 文件扫描配置
  includePatterns: ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx', '**/*.py'],
  excludePatterns: [
    'node_modules/**',
    'dist/**',
    'build/**',
    '.git/**',
    'coverage/**',
    'vendor/**',
    'lib/**',
  ],

  // 复杂度权重配置
  complexityWeights: {
    cyclomatic: 1.0,
    halstead: 0.5,
    loc: 0.2,
    commentRatio: 0.1,
  },

  // 物理力场配置
  forces: {
    // 节点电荷（负值表示排斥）
    charge: -500,
    // 链接距离
    linkDistance: 100,
    // 碰撞半径
    collision: 20,
    // 重力指向中心的强度
    gravity: 0.1,
    // 链接强度
    linkStrength: 1.0,
  },

  // 分析器配置
  analyzer: {
    // 是否分析依赖关系
    analyzeDependencies: true,
    // 是否计算复杂度
    calculateComplexity: true,
    // 最大文件数（超过则采样）
    maxFiles: 1000,
  },

  // 可视化配置
  visualization: {
    // 节点大小基准
    nodeBaseSize: 5,
    // 节点大小缩放因子
    nodeSizeScale: 2,
    // 颜色主题
    theme: 'default',
  },

  // 报告配置
  report: {
    // 是否包含详细节点信息
    includeDetails: true,
    // 高复杂度阈值
    highComplexityThreshold: 20,
  },
};

/**
 * 加载配置文件
 * @param {string} configPath - 配置文件路径
 * @returns {Promise<Object>} 配置对象
 */
async function loadConfigFile(configPath) {
  const resolvedPath = path.resolve(configPath);
  const exists = await fs.access(resolvedPath).then(() => true).catch(() => false);

  if (!exists) {
    // 尝试在当前目录或父目录查找
    const possibleNames = [
      '.code-complexity-rc.json',
      '.code-complexity-rc',
      'package.json',
    ];

    for (const name of possibleNames) {
      const fullPath = path.join(path.dirname(resolvedPath), name);
      const exists = await fs.access(fullPath).then(() => true).catch(() => false);
      if (exists) {
        return loadConfigFile(fullPath);
      }
    }

    return null;
  }

  const content = await fs.readFile(resolvedPath, 'utf-8');

  // 检查是否是 package.json
  if (path.basename(resolvedPath) === 'package.json') {
    const pkg = JSON.parse(content);
    return pkg.codeComplexity || null;
  }

  return JSON.parse(content);
}

/**
 * 合并配置
 * @param {Object} base - 基础配置
 * @param {Object} override - 覆盖配置
 * @returns {Object} 合并后的配置
 */
function mergeConfig(base, override) {
  if (!override) return base;

  const result = { ...base };

  // 深度合并对象
  for (const key of Object.keys(override)) {
    if (
      override[key] !== null &&
      typeof override[key] === 'object' &&
      !Array.isArray(override[key])
    ) {
      result[key] = mergeConfig(base[key] || {}, override[key]);
    } else {
      result[key] = override[key];
    }
  }

  return result;
}

/**
 * 从环境变量加载部分配置
 * @returns {Object} 环境配置
 */
function loadEnvConfig() {
  const envConfig = {};

  if (process.env.CCP_INCLUDE_PATTERNS) {
    try {
      envConfig.includePatterns = JSON.parse(process.env.CCP_INCLUDE_PATTERNS);
    } catch (e) {
      envConfig.includePatterns = process.env.CCP_INCLUDE_PATTERNS.split(',').map(p => p.trim());
    }
  }

  if (process.env.CCP_EXCLUDE_PATTERNS) {
    try {
      envConfig.excludePatterns = JSON.parse(process.env.CCP_EXCLUDE_PATTERNS);
    } catch (e) {
      envConfig.excludePatterns = process.env.CCP_EXCLUDE_PATTERNS.split(',').map(p => p.trim());
    }
  }

  if (process.env.CCP_COMPLEXITY_WEIGHTS) {
    try {
      envConfig.complexityWeights = JSON.parse(process.env.CCP_COMPLEXITY_WEIGHTS);
    } catch (e) {
      // 忽略无效环境变量
    }
  }

  if (process.env.CCP_FORCE_CHARGE) {
    envConfig.forces = envConfig.forces || {};
    envConfig.forces.charge = parseFloat(process.env.CCP_FORCE_CHARGE);
  }

  if (process.env.CCP_FORCE_LINK_DISTANCE) {
    envConfig.forces = envConfig.forces || {};
    envConfig.forces.linkDistance = parseFloat(process.env.CCP_FORCE_LINK_DISTANCE);
  }

  return envConfig;
}

/**
 * 加载最终配置
 * 优先级：CLI 参数 > 环境变量 > 配置文件 > 默认配置
 * @param {Object} cliConfig - CLI 传入的配置覆盖
 * @returns {Promise<Object>} 最终配置
 */
async function loadConfig(cliConfig = {}) {
  // 1. 从配置文件加载（如果有 --config 参数）
  let fileConfig = null;
  if (cliConfig.configPath) {
    fileConfig = await loadConfigFile(cliConfig.configPath);
  } else {
    // 尝试在当前工作目录查找
    const cwd = process.cwd();
    const defaultConfigPath = path.join(cwd, '.code-complexity-rc.json');
    const exists = await fs.access(defaultConfigPath).then(() => true).catch(() => false);
    if (exists) {
      fileConfig = await loadConfigFile(defaultConfigPath);
    }
  }

  // 2. 从环境变量加载
  const envConfig = loadEnvConfig();

  // 3. 合并配置
  // CLI 参数已作为 cliConfig 传入，需要先取出 configPath
  const { configPath, ...cliOptions } = cliConfig;

  let merged = mergeConfig(defaultConfig, fileConfig);
  merged = mergeConfig(merged, envConfig);
  merged = mergeConfig(merged, cliOptions);

  return merged;
}

/**
 * 保存配置到文件
 * @param {string} configPath - 配置文件路径
 * @param {Object} config - 配置对象
 */
async function saveConfig(configPath, config) {
  const resolvedPath = path.resolve(configPath);
  await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
  await fs.writeFile(resolvedPath, JSON.stringify(config, null, 2));
}

/**
 * 创建示例配置文件内容
 * @returns {Object} 示例配置
 */
function createExampleConfig() {
  return {
    includePatterns: ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx', '**/*.py'],
    excludePatterns: [
      'node_modules/**',
      'dist/**',
      'build/**',
      '.git/**',
      'coverage/**',
      'vendor/**',
    ],
    complexityWeights: {
      cyclomatic: 1.0,
      halstead: 0.5,
      loc: 0.2,
      commentRatio: 0.1,
    },
    forces: {
      charge: -500,
      linkDistance: 100,
      collision: 20,
      gravity: 0.1,
      linkStrength: 1.0,
    },
    analyzer: {
      analyzeDependencies: true,
      calculateComplexity: true,
      maxFiles: 1000,
    },
    visualization: {
      nodeBaseSize: 5,
      nodeSizeScale: 2,
      theme: 'default',
    },
    report: {
      includeDetails: true,
      highComplexityThreshold: 20,
    },
  };
}

export {
  defaultConfig,
  loadConfig,
  saveConfig,
  createExampleConfig,
  loadConfigFile,
  mergeConfig,
  loadEnvConfig,
};
