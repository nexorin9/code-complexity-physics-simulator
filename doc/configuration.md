# 配置说明 (Configuration)

## 配置文件

### .code-complexity-rc.json

项目根目录的 JSON 格式配置文件，支持以下选项：

```json
{
  "includePatterns": ["**/*.js", "**/*.ts"],
  "excludePatterns": ["node_modules/**", "dist/**", "build/**"],
  "complexityWeights": {
    "loc": 0.4,
    "cyclomatic": 0.35,
    "halstead": 0.25
  },
  "forces": {
    "charge": -500,
    "linkDistance": 100,
    "collisionStrength": 0.7,
    "gravity": 0.05
  },
  "thresholds": {
    "highComplexity": 75,
    "mediumComplexity": 50,
    "largeFile": 500
  },
  "visualization": {
    "showLabels": true,
    "maxNodes": 500,
    "aggregationMode": "none"
  }
}
```

### package.json 中的配置

也可以在 `package.json` 中添加 `codeComplexity` 字段：

```json
{
  "name": "my-project",
  "codeComplexity": {
    "includePatterns": ["src/**/*.js"],
    "excludePatterns": ["node_modules/**"]
  }
}
```

## 配置项参考

### includePatterns

**类型**：`string[]`
**默认值**：`["**/*.js", "**/*.ts", "**/*.py"]`

匹配要分析的文件模式（glob 格式）。

```json
{
  "includePatterns": [
    "**/*.js",
    "**/*.ts",
    "src/**/*",
    "!src/tests/**/*"
  ]
}
```

### excludePatterns

**类型**：`string[]`
**默认值**：`["node_modules/**", "dist/**", "build/**", "*.min.js"]`

匹配要排除的文件模式。

### complexityWeights

**类型**：`object`
**默认值**：
```json
{
  "loc": 0.4,
  "cyclomatic": 0.35,
  "halstead": 0.25
}
```

各复杂度指标的权重（总和应为 1.0）。

- `loc`: Lines of Code（行数）权重
- `cyclomatic`: 环路复杂度权重
- `halstead`: Halstead 体积度量权重

### forces

**类型**：`object`
**默认值**：
```json
{
  "charge": -500,
  "linkDistance": 100,
  "collisionStrength": 0.7,
  "gravity": 0.05
}
```

D3 forceSimulation 物理参数：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `charge` | -500 | 节点间电荷力（负值为排斥） |
| `linkDistance` | 100 | 边的目标长度 |
| `collisionStrength` | 0.7 | 碰撞阻尼 |
| `gravity` | 0.05 | 中心引力，将节点拉向中心 |

### thresholds

**类型**：`object`
**默认值**：
```json
{
  "highComplexity": 75,
  "mediumComplexity": 50,
  "largeFile": 500
}
```

阈值设置：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `highComplexity` | 75 | 高复杂度阈值（建议重构） |
| `mediumComplexity` | 50 | 中等复杂度阈值 |
| `largeFile` | 500 | 大文件阈值（行数） |

### visualization

**类型**：`object`
**默认值**：
```json
{
  "showLabels": true,
  "maxNodes": 500,
  "aggregationMode": "none"
}
```

可视化设置：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `showLabels` | true | 是否显示节点标签 |
| `maxNodes` | 500 | 最大显示节点数 |
| `aggregationMode` | "none" | 聚合模式：`none` \| `performance` \| `aggressive` \| `sampling` |

## 命令行参数

命令行参数会覆盖配置文件中的设置。

### 基本参数

| 参数 | 类型 | 说明 | 示例 |
|------|------|------|------|
| `--path <path>` | string | 要分析的路径 | `--path ./src` |
| `--output <dir>` | string | 输出目录 | `--output ./results` |
| `--format <format>` | string | 输出格式：`json` \| `text` | `--format json` |
| `--lang <lang>` | string | 语言类型：`js` \| `ts` \| `py` \| `auto` | `--lang ts` |
| `--mode <mode>` | string | 分析模式：`full` \| `fast` \| `visual` | `--mode full` |
| `--config <path>` | string | 配置文件路径 | `--config my-config.json` |

### 控制参数

| 参数 | 说明 |
|------|------|
| `--report` | 生成分析报告 |
| `--summary-only` | 仅输出摘要 |
| `--watch` | 文件变化时自动重新分析 |
| `--profiling` | 输出性能分析数据 |

### 可视化参数

| 参数 | 说明 |
|------|------|
| `--port <port>` | 服务器端口 |
| `--auto-open` | 自动打开浏览器 |

## 环境变量

```bash
# 服务器端口
NODE_PORT=3000

# 默认分析路径
DEFAULT_PATH=./src

# 语言（自动检测或指定）
AUTO_LANG=auto
```

## 示例配置

### 严格模式（大型项目）

```json
{
  "includePatterns": ["src/**/*.js", "src/**/*.ts"],
  "excludePatterns": ["node_modules/**", "dist/**", "src/tests/**/*", "**/*.test.js"],
  "complexityWeights": {
    "loc": 0.3,
    "cyclomatic": 0.4,
    "halstead": 0.3
  },
  "thresholds": {
    "highComplexity": 60,
    "mediumComplexity": 40
  },
  "visualization": {
    "maxNodes": 200,
    "aggregationMode": "performance"
  }
}
```

### 宽松模式（小型项目）

```json
{
  "includePatterns": ["**/*.js"],
  "excludePatterns": ["node_modules/**"],
  "complexityWeights": {
    "loc": 0.5,
    "cyclomatic": 0.3,
    "halstead": 0.2
  },
  "visualization": {
    "showLabels": true,
    "maxNodes": 1000
  }
}
```

### Python 项目

```json
{
  "includePatterns": ["src/**/*.py"],
  "excludePatterns": ["venv/**", "node_modules/**"],
  "complexityWeights": {
    "loc": 0.4,
    "cyclomatic": 0.4,
    "halstead": 0.2
  },
  "thresholds": {
    "highComplexity": 70,
    "largeFile": 300
  }
}
```

## 配置加载优先级

1. 命令行参数（最高优先级）
2. 指定的配置文件（`--config`）
3. `.code-complexity-rc.json`
4. `package.json` 中的 `codeComplexity`
5. 内置默认值（最低优先级）

## 动态配置

在代码中使用配置：

```javascript
import { loadConfig } from './config.js';

const config = await loadConfig({
  // 覆盖默认配置
  includePatterns: ['src/**/*.js']
});
```
