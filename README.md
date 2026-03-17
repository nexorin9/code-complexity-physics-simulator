# Code Complexity Physics Simulator

将代码结构（依赖图、AST）映射为物理系统，用物理模拟可视化代码复杂度。

![Code Complexity Physics](public/screenshot.png)

## 项目简介

每个代码组件被视为粒子，依赖关系视为物理力场，通过物理模拟探索架构优化路径。

- **节点大小** = 代码复杂度（函数行数、参数个数、环路复杂度）
- **节点颜色** = 模块类型（class、function、file）
- **边长度** = 依赖强度
- **物理力场** = 高复杂度节点相互排斥（暗示需要重构）

## 安装 (Installation)

```bash
# 克隆或进入项目目录
cd code-complexity-physics

# 安装依赖
npm install
```

### 系统要求

- Node.js >= 18.x
- npm >= 9.x

## 快速开始 (Quick Start)

```bash
# 安装依赖
npm install

# 分析当前目录的项目
npm start

# 或使用 CLI 分析指定路径
node src/cli.js --path ./your-project --format json

# 启动开发服务器
npm run dev

# 运行测试
npm test
```

## 使用说明 (Usage)

### 命令行工具

#### 基本分析

```bash
# 分析 JavaScript 项目
node src/cli.js --path ./my-project --format json

# 分析 TypeScript 项目
node src/cli.js --path ./my-project --lang ts

# 分析 Python 项目
node src/cli.js --path ./my-project --lang py
```

#### 分析模式

```bash
# 完整分析（默认，使用 AST 解析）
node src/cli.js --path ./my-project --mode full

# 快速扫描（使用简单正则匹配）
node src/cli.js --path ./my-project --mode fast

# 可视化模式（专注图可视化）
node src/cli.js --path ./my-project --mode visual
```

#### 生成报告

```bash
# 生成 Markdown 报告
node src/cli.js --path ./my-project --report

# 仅输出摘要
node src/cli.js --path ./my-project --report --summary-only
```

#### 可视化

```bash
# 启动可视化服务器
node src/cli.js visualize --path ./my-project --port 3000

# 或使用快捷命令
node src/cli.js visualize --path ./my-project
```

#### 文件监听

```bash
# 文件变化时自动重新分析
node src/cli.js --path ./my-project --watch
```

### 快捷命令

```bash
# 分析命令
node src/cli.js analyze ./my-project

# 可视化命令
node src/cli.js visualize ./my-project

# 报告命令
node src/cli.js report ./my-project

# 比较两个项目
node src/cli.js compare ./project1 ./project2

# 启动 API 服务器
node src/cli.js server --port 3000
```

### 全局选项

| 选项 | 说明 | 默认值 |
|------|------|--------|
| `--path <path>` | 要分析的项目路径 | `./` |
| `--format <format>` | 输出格式: json 或 text | `json` |
| `--lang <lang>` | 语言类型: js, ts, py, auto | `auto` |
| `--mode <mode>` | 分析模式: full, fast, visual | `full` |
| `--report` | 生成分析报告 | `false` |
| `--summary-only` | 仅输出摘要 | `false` |
| `--config <path>` | 配置文件路径 | - |
| `--watch` | 文件变化时自动重新分析 | `false` |
| `--profiling` | 输出性能分析数据 | `false` |

## 性能 (Performance)

### 基准测试结果

| 节点规模 | 边数量 | 初始化(ms) | 300 ticks | 平均帧率 |
|----------|--------|------------|-----------|----------|
| 50 节点 | 125 | 1.99 | 9323.91ms | 32.2 FPS |
| 100 节点 | 268 | 0.44 | 9321.17ms | 32.2 FPS |
| 200 节点 | 515 | 0.53 | 9327.21ms | 32.2 FPS |
| 500 节点 | 1262 | 1.15 | 9356.75ms | 32.1 FPS |

### 分析器性能（medium-project，20 个 JS 文件）

- **文件扫描**: ~3ms (18 个文件)
- **AST 解析**: ~40ms (主要瓶颈)
- **图映射**: ~2ms
- **性能优化**: <1ms

**主要瓶颈**: AST 解析占总耗时的 80%+，这是预期行为，因为需要完整解析每个文件。

### 优化特性

- **节点采样**: 默认显示复杂度最高的 100 个节点
- **图聚类**: 自动将紧密耦合的节点聚类
- **聚合模式**: module/file/summary 三级粒度
- **懒加载**: 大规模图（500+节点）启用惰性渲染

### 性能分析工具

使用 `--profiling` 参数获取详细性能数据：

```bash
# 输出性能分析报告
node src/cli.js --path ./my-project --mode full --profiling
```

输出包含各步骤的详细耗时统计。

### 大规模项目优化

对于 500+ 节点的大规模项目，推荐使用：

```bash
# 使用聚合模式
node src/cli.js visualize --path ./large-project --mode visual

# 或使用快速扫描
node src/cli.js --path ./large-project --mode fast
```

### 性能优化组件

- **NodeSampler**: 按复杂度排序，保留最重要的节点
- **GraphClustering**: 基于连通分量聚类紧密耦合的节点
- **GraphAggregator**: 提供 file/module/summary 三级聚合
- **PerformancePipeline**: 组合所有优化策略的管道

## API 文档 (API Docs)

### CLI 命令

#### `analyze [path]`

分析项目代码复杂度。

```bash
node src/cli.js analyze ./my-project --output ./analysis
```

#### `visualize [path]`

启动可视化服务器。

```bash
node src/cli.js visualize ./my-project --port 3000 --auto-open
```

#### `report [path]`

生成分析报告。

```bash
node src/cli.js report ./my-project --report-format markdown --output ./reports
```

#### `compare <path1> <path2>`

对比两个项目的复杂度。

```bash
node src/cli.js compare ./project-v1 ./project-v2
```

#### `server [path]`

启动 HTTP API 服务器。

```bash
node src/cli.js server --port 3000
```

### API 端点

#### `GET /api/graph`

返回指定路径的分析结果。

```bash
curl "http://localhost:3000/api/graph?path=./my-project"
```

响应格式：

```json
{
  "success": true,
  "data": {
    "files": [...],
    "functions": [...],
    "classes": [...],
    "imports": [...]
  },
  "path": "./my-project",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 功能特性

- **AST 解析**：JavaScript/TypeScript/Python 文件解析
- **依赖图构建**：自动提取 import/require 依赖关系
- **复杂度指标计算**：
  - 环路复杂度（Cyclomatic Complexity）
  - 可维护性指数（Maintainability Index）
  - Halstead 体积度量
  - LOC（Lines of Code）
- **D3.js 物理模拟可视化**：forceSimulation 物理引擎
- **交互式 Web 界面**：缩放、拖拽、悬停提示
- **报告输出**：JSON/Markdown 格式分析报告
- **历史版本对比**：Git commit 历史分析
- **性能优化**：大规模图（500+节点）支持

## 技术栈

| 类别 | 技术 |
|------|------|
| **分析器** | Acorn (AST 解析) |
| **可视化** | D3.js v7 (forceSimulation) |
| **CLI** | Commander.js |
| **前端** | Vanilla JS + CSS3 |
| **测试** | Vitest |
| **语言** | JavaScript (ES Modules) |

## 目录结构

```
code-complexity-physics/
├── src/
│   ├── cli.js                  # CLI 入口
│   ├── index.js                # 主入口
│   ├── server.js               # HTTP 服务器
│   ├── history.js              # 历史分析器
│   ├── analyzers/              # 代码分析器
│   │   ├── dependency-graph.js # 依赖图分析器基类
│   │   ├── javascript.js       # JavaScript 分析器
│   │   ├── typescript.js       # TypeScript 分析器
│   │   ├── python.js           # Python 分析器
│   │   ├── simple-graph.js     # 简单依赖分析器
│   │   └── complexity.js       # 复杂度计算器
│   ├── visualizers/            # 可视化模块
│   │   └── physics/
│   │       ├── simulator.js    # D3 物理模拟器
│   │       ├── mapper.js       # 图数据映射器
│   │       ├── forces.js       # 自定义力场
│   │       └── performance.js  # 性能优化
│   ├── reporters/              # 报告生成器
│   │   ├── index.js
│   │   ├── markdown.js         # Markdown 报告
│   │   └── json.js             # JSON 报告
│   ├── components/             # Web 组件
│   │   └── history-view.js     # 历史查看器
│   └── utils/                  # 工具函数
│       ├── fs.js               # 文件系统工具
│       └── index.js
├── public/                     # Web 可视化文件
│   ├── index.html              # 主页面
│   ├── style.css               # 样式文件
│   ├── app.js                  # 前端应用
│   └── data/                   # 分析数据（运行时生成）
├── doc/                        # 文档
│   ├── architecture.md         # 系统架构
│   ├── configuration.md        # 配置说明
│   └── api.md                  # API 参考
├── examples/                   # 示例项目
├── data/
│   └── examples/               # 示例数据
├── scripts/                    # 构建和开发脚本
├── tests/                      # 单元测试
├── README.md
├── package.json
└── .gitignore
```

## 配置文件

项目支持 `.code-complexity-rc.json` 配置文件：

```json
{
  "includePatterns": ["**/*.js", "**/*.ts"],
  "excludePatterns": ["node_modules/**", "dist/**"],
  "complexityWeights": {
    "loc": 0.4,
    "cyclomatic": 0.35,
    "halstead": 0.25
  },
  "forces": {
    "charge": -500,
    "linkDistance": 100,
    "collisionStrength": 0.7
  }
}
```

## Web 可视化界面

访问 `http://localhost:3000` 查看可视化界面。

### 功能

- **节点点击**：显示详细信息（名称、复杂度、行数等）
- **拖拽**：拖动节点调整位置
- **缩放**：鼠标滚轮或双指缩放
- **控制面板**：
  - 暂停/继续物理模拟
  - 重置布局
  - 适应窗口
  - 显示/隐藏标签
  - 切换视图模式（详细/模块/概览）
  - 聚合模式（性能/积极/采样/无）

### 图例

| 颜色 | 类型 |
|------|------|
| 蓝色 (#3498db) | 文件 (File) |
| 紫色 (#9b59b6) | 类 (Class) |
| 红色 (#e74c3c) | 函数 (Function) |
| 绿色 (#2ecc71) | 依赖 (Dependency) |

## 复杂度计算

### 环路复杂度（Cyclomatic Complexity）

基于McCabe公式，判定节点数 + 1：

- `if` / `else if` / `else`：+1
- `for` / `while` / `do-while`：+1
- `switch case`：+1
- `&&` / `||`：+1
- `try-catch`：+1

### 可维护性指数（Maintainability Index）

综合考虑代码行数、复杂度、函数数量、参数数量：

- MI >= 85：非常易维护
- MI >= 65：易维护
- MI >= 45：中等，建议优化
- MI < 45：难维护，建议重构

### Halstead 体积

基于操作数和运算符的数量：

- V = N × log₂(n)
- N = N₁ + N₂（所有操作数/运算符出现次数）
- n = n₁ + n₂（独特操作数/运算符数量）

## 相关项目

- [CodeClimate](https://github.com/codeclimate) - 代码质量分析
- [SonarQube](https://github.com/SonarSource/sonarqube) - 持续代码质量检测
- [D3.js](https://github.com/d3/d3) - 数据可视化库

## 贡献

欢迎提交 Issue 和 Pull Request！

## License

MIT License

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
