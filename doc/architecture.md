# 系统架构 (Architecture)

## 概述

Code Complexity Physics Simulator 采用模块化设计，将代码分析、物理模拟和可视化分离为独立模块。

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Interface                           │
│                    (CLI / Web Browser)                           │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Command Layer (CLI)                           │
│              - commander.js parse arguments                      │
│              - route to appropriate analyzer                     │
└─────────────────────────────────────────────────────────────────┘
                                    │
         ┌──────────────────────────┴──────────────────────────┐
         ▼                                                      ▼
┌──────────────────────┐                              ┌──────────────────────┐
│   Analyzer Layer     │                              │  Visualizer Layer    │
│                      │                              │                      │
│  - JavaScript        │        Graph Data            │  - Physics           │
│  - TypeScript        │       ──────────►            │    - Simulator       │
│  - Python            │                              │    - Force Field     │
│  - Simple (regex)    │                              │    - Performance     │
│                      │                              │  - Mapper            │
│  Key responsibilities:                               │                      │
│  - Parse AST/scan    │                              │  Key responsibilities: │
│  - Extract functions │                              │  - Map graph data    │
│  - Build dependencies│                              │    to physics nodes  │
│  - Calculate         │                              │  - Configure         │
│    complexity        │                              │    simulation params │
└──────────────────────┘                              └──────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Data Storage Layer                            │
│              - Files array (analysis results)                    │
│              - Functions array (function details)                │
│              - Classes array (class details)                     │
│              - Imports array (dependencies)                      │
│              - Graph (nodes + links)                             │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Output Layer                                 │
│  - JSON output    - Markdown report   - Web visualization       │
└─────────────────────────────────────────────────────────────────┘
```

## 核心模块详解

### 1. Analyzers（分析器）

#### DependencyGraphAnalyzer（基类）

```javascript
class DependencyGraphAnalyzer {
  - addNode(node)         // 添加图节点
  - addDependency(a, b)   // 添加依赖关系
  - getGraph()            // 获取完整图数据
  - analyze(filePaths)    // 分析入口
}
```

**职责**：
- 维护图数据结构（邻接表 + 节点列表）
- 提供标准分析接口

#### JavaScriptAnalyzer

**依赖**：`acorn` + `acorn-walk`

**分析流程**：

```
1. 读取文件内容
   │
   ▼
2. Acorn 解析为 AST
   │
   ▼
3. walkSimple 遍历 AST
   │
   ├─ FunctionDeclaration ──► 提取函数信息
   ├─ ClassDeclaration ─────► 提取类信息
   ├─ ImportDeclaration ────► 提取依赖关系
   ├─ ExportNamedDeclaration► 提取导出
   └─ ExportAllDeclaration ─► 提取全部导出
   │
   ▼
4. 构建依赖图（邻接表）
   │
   ▼
5. 添加节点到图
   ├─ File nodes（文件）
   ├─ Function nodes（函数）
   └─ Class nodes（类）
   │
   ▼
6. 返回分析结果
```

**输出结构**：

```json
{
  "files": [
    {
      "filePath": "...",
      "fileName": "...",
      "functions": [...],
      "classes": [...],
      "imports": [...],
      "exports": [...],
      "ast": { "lineCount": 100, "functionCount": 5 }
    }
  ],
  "functions": [...],
  "classes": [...],
  "imports": [...],
  "exports": [...],
  "symbols": { "FunctionName": [{ "type": "function", "file": "...", "line": 10 }] },
  "dependencyGraph": { "fileA.js": ["fileB.js", "fileC.js"] }
}
```

#### TypeScriptAnalyzer

**依赖**：`@typescript-eslint/parser`

**扩展功能**：
- 识别 `interface`、`type`、`generics`
- 识别 `enum`、`namespace`
- TS 特有修饰符：`public`/`private`/`protected`/`readonly`

#### PythonAnalyzer

**实现方式**：基于正则表达式（无需外部 Python 依赖）

**匹配规则**：

```javascript
// Class definition
const classRegex = /^class\s+(\w+)(?:\s*\(([^)]+)\))?\s*:/;

// Function definition
const functionRegex = /^def\s+(\w+)\s*\(([^)]*)\)\s*:/;

// Import statements
const importRegex = /^(?:import|from)\s+(\S+)/;
```

#### SimpleGraphAnalyzer

**目的**：快速预览，不进行 AST 解析

**特征**：
- 仅扫描 import/require 语句
- 简单的 class/function 关键字匹配
- 较低的准确率，但速度更快

### 2. Visualizers（可视化器）

#### Physics Simulator

**依赖**：`d3-force`

**物理参数**：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `charge` | -500 | 节点间排斥力 |
| `linkDistance` | 100 | 边的目标长度 |
| `collisionStrength` | 0.7 | 碰撞阻尼 |
| `gravity` | 0.05 | 中心引力 |

**自定义力场**（forces.js）：

```javascript
// 高复杂度节点更难移动（重力效果）
const heavyNodes = nodes.filter(n => n.complexity > 70);
heavyNodes.forEach(n => n.fixed = true);

// 高复杂度节点相互排斥（暗示需要重构）
highComplexityNodes.forEach(a => {
  highComplexityNodes.forEach(b => {
    if (a !== b) {
      applyRepulsion(a, b, strength: 2.0);
    }
  });
});

// 紧密耦合节点形成集群
tightCoupledClusters.forEach(cluster => {
  applyClusterForce(cluster, strength: 0.5);
});
```

#### Graph Mapper

**职责**：将分析结果转换为 D3.js 可视化格式

**转换规则**：

```javascript
// 文件 → 圆形节点
{
  id: "src/utils/fs.js",
  label: "fs",
  type: "file",
  size: 40,
  color: "#3498db"
}

// 函数 → 较小的圆形节点
{
  id: "src/utils/fs.js:getContent",
  label: "getContent",
  type: "function",
  size: 25,
  color: "#e74c3c",
  parent: "src/utils/fs.js"
}

// 类 → 稍大的圆形节点
{
  id: "src/analyzers/js.js:Analyzer",
  label: "Analyzer",
  type: "class",
  size: 35,
  color: "#9b59b6",
  extends: "DependencyGraphAnalyzer"
}

// 依赖 → 连接线
{
  source: "src/cli.js",
  target: "src/analyzers/javascript.js",
  type: "dependency",
  strength: 0.8
}
```

### 3. Reporters（报告生成器）

#### MarkdownReporter

**报告结构**：

```
# 代码复杂度分析报告

## 概述
- 分析时间: 2024-01-01T00:00:00.000Z
- 分析路径: ./my-project
- 分析器: javascript-analyzer
- 分析耗时: 123ms

## 项目概览
| 指标 | 数值 |
|------|------|
| 文件总数 | 50 |
| 函数总数 | 200 |
| 类总数 | 20 |

## 统计信息
### 文件统计
| 文件数 | 函数数 | 类数 |
|--------|--------|------|
| 50 | 200 | 20 |

### 复杂度分布
| 级别 | 数量 | 说明 |
|------|------|------|
| 低 (0-25) | 40 | 简单文件，易于维护 |
| 中 (26-50) | 7 | 一般复杂度 |
| 高 (51-75) | 2 | 较高复杂度，建议关注 |
| 严重 (76-100) | 1 | 高复杂度，建议重构 |

## 文件详情（Top 10）
## 函数详情（Top 20）
## 高复杂度文件分析
## 依赖关系分析
## 优化建议
```

#### JsonReporter

**输出结构**：与 CLI JSON 输出格式一致

### 4. CLI（命令行接口）

**Commander.js 配置**：

```javascript
program
  .name('code-complexity-physics')
  .description('将代码结构映射为物理系统，用物理模拟可视化代码复杂度')
  .version('0.1.0')

// 全局选项
program
  .option('--path <path>')
  .option('--format <format>')
  .option('--lang <lang>')
  .option('--mode <mode>')
  .option('--report')
  .option('--summary-only')
  .option('--config <path>')
  .option('--watch')

// 命令
program.command('analyze', '分析项目')
program.command('visualize', '启动可视化服务器')
program.command('report', '生成分析报告')
program.command('compare', '对比两个项目')
```

## 数据流

### 分析流程

```
用户输入路径
    │
    ▼
选择分析器（根据 --lang 和文件扩展名）
    │
    ▼
扫描文件（glob 模式）
    │
    ├─ JavaScript Analyzer
    │   ├─ Acorn 解析 AST
    │   ├─ Walker 提取符号
    │   └─ 构建依赖图
    │
    ├─ TypeScript Analyzer
    │   ├─ @typescript-eslint 解析
    │   └─ 提取 TS 特有语法
    │
    └─ Python Analyzer
        └─ 正则匹配定义
    │
    ▼
复杂度计算（环路复杂度、LOC、Halstead）
    │
    ▼
图数据映射（节点 + 边）
    │
    ▼
物理模拟（D3 forceSimulation）
    │
    ▼
输出结果（JSON / Markdown / Web）
```

### Web 可视化流程

```
HTML 加载
    │
    ▼
D3.js 初始化
    │
    ▼
获取数据（/api/graph 或 加载 JSON 文件）
    │
    ▼
创建 SVG 画布
    │
    ▼
创建力模拟器
    │
    ├─ nodes: 创建 circle 元素
    ├─ links: 创建 line 元素
    └─ simulation.on('tick'): 更新位置
    │
    ▼
添加交互
    ├─ Zoom behavior
    ├─ Drag behavior
    └─ Tooltip on hover
    │
    ▼
渲染完成
```

## 扩展点

### 添加新的语言分析器

1. 创建 `src/analyzers/your-lang.js`

```javascript
import { DependencyGraphAnalyzer } from './dependency-graph.js';

export class YourLangAnalyzer extends DependencyGraphAnalyzer {
  constructor(options) {
    super();
    this.name = 'your-lang-analyzer';
  }

  analyzeFile(filePath, content) {
    // 实现分析逻辑
    return result;
  }
}
```

2. 在 `src/analyzers/index.js` 中导出

```javascript
export { YourLangAnalyzer } from './your-lang.js';
```

3. 在 CLI 中添加语言识别

```javascript
// src/cli.js
if (lang === 'your-lang') {
  AnalyzerClass = YourLangAnalyzer;
}
```

### 添加新的力场

1. 创建 `src/visualizers/physics/custom-force.js`

```javascript
export function customForce(nodes) {
  return (alpha) => {
    // 自定义力计算
  };
}
```

2. 在 simulator.js 中注册

```javascript
import { customForce } from './custom-force.js';

simulation.force('custom', customForce(nodes));
```

## 性能优化

### 大规模图优化策略

| 策略 | 描述 | 效果 |
|------|------|------|
|节点采样|仅显示复杂度最高的 N 个节点|减少渲染压力|
|图聚类|聚合低复杂度节点为组|简化布局|
|聚合模式|显示模块级概览|减少节点数 90%+|
|Canvas 渲染|SVG → Canvas|提升 500+ 节点性能|

### 复杂度计算优化

- 使用缓存避免重复计算
- 异步文件读取并行执行
- Web Worker 处理_large_文件分析

## 错误处理

```javascript
// 分析错误级别
ERROR_LEVELS = {
  WARNING: 0,  // 分析继续，输出警告
  ERROR: 1,    // 跳过当前文件
  CRITICAL: 2  // 停止分析
}
```
