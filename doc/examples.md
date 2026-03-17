# Code Complexity Physics Simulator - 使用示例

本文档包含使用 Code Complexity Physics Simulator 的示例项目和分析结果。

## 示例项目

### 1. small-example-project

**位置**: `data/examples/small-project/`

一个简单的 Node.js 项目，包含 3 个源文件，用于演示基本的代码复杂度分析功能。

**文件结构**：
```
small-project/
├── package.json
└── src/
    ├── index.js      # 主入口
    ├── utils.js      # 工具函数
    └── calculator.js # 计算器类
```

**分析结果**: `data/examples/small-project-analysis.json`

**运行分析**：
```bash
node analyze-small.js
```

### 2. medium-example-project

**位置**: `data/examples/medium-project/`

一个中等规模的项目，包含 15 个源文件，展示了更复杂的项目结构和依赖关系。

**文件结构**：
```
medium-project/
├── package.json
└── src/
    ├── main.js
    ├── core/         # 核心模块
    │   ├── index.js
    │   ├── application.js
    │   ├── config.js
    │   └── logger.js
    ├── services/     # 服务层
    │   ├── index.js
    │   ├── api.js
    │   ├── auth.js
    │   └── cache.js
    ├── ui/           # UI 组件
    │   ├── index.js
    │   ├── component.js
    │   ├── button.js
    │   ├── modal.js
    │   └── table.js
    └── utils/        # 工具函数
        ├── index.js
        ├── time.js
        ├── validation.js
        └── objects.js
```

**分析结果**: `data/examples/medium-project-analysis.json`

**运行分析**：
```bash
node analyze-medium.js
```

### 3. Vue 2 源码分析（简化版）

**位置**: `data/examples/vue2-analysis.json`

这是 Vue 2 源码的简化分析结果，展示了大型项目（250+ 文件）的复杂度分布。

**主要发现**：
- 总文件数: 250+
- 总函数数: 1500+
- 最高复杂度模块: `src/core/instance/index.js` (复杂度: 45)
- 平均复杂度: 5.2

## CLI 使用示例

```bash
# 分析小型项目
node src/index.js --path data/examples/small-project --format json

# 分析中型项目
node src/index.js --path data/examples/medium-project --format json

# 分析并生成报告
node src/index.js --path data/examples/small-project --report

# 在 Web 模式下可视化
node src/server.js
# 然后访问 http://localhost:3000
```

## JSON 输出格式

分析结果 JSON 包含以下结构：

```json
{
  "project": "项目名称",
  "version": "项目版本",
  "analysisDate": "分析日期",
  "summary": {
    "totalFiles": 10,
    "totalFunctions": 50,
    "totalClasses": 5,
    "averageComplexity": 4.5,
    "maxComplexity": 15
  },
  "files": [...],
  "dependencies": {
    "graph": [...]
  },
  "visualization": {
    "nodes": [...],
    "links": [...]
  }
}
```

## 可视化数据

分析结果中的 `visualization.nodes` 和 `visualization.links` 可以直接用于 D3.js forceSimulation：

```javascript
const nodes = analysisResult.visualization.nodes;
const links = analysisResult.visualization.links;

// 配置物理模拟
simulation
  .nodes(nodes)
  .links(links)
  .on('tick', () => {
    // 更新节点位置
  });
```

## 复杂度指标

### 环路复杂度 (Cyclomatic Complexity)

计算公式：`M = E - N + 2P`
- E: 图中的边数
- N: 图中的节点数
- P: 连通分量数

### 可维护性指数 (Maintainability Index)

简化计算：`MI = 171 - 5.2*log2(LOC) - 0.23*Cyclomatic - 16.2*log2(Comments)`

## 项目结构分析建议

1. **模块划分**: 保持模块职责单一，避免大而全的模块
2. **依赖管理**: 减少循环依赖，使用依赖注入
3. **复杂度控制**: 单个函数复杂度不超过 20，单个文件不超过 500 行
4. **文件大小**: 模块文件建议 100-300 行

## 报告生成

```bash
# 生成 Markdown 报告
node src/index.js --path ./my-project --report --format markdown

# 生成 JSON 报告
node src/index.js --path ./my-project --report --format json

# 生成 CSV 格式
node src/index.js --path ./my-project --report --format csv
```

## 在浏览器中查看

```bash
# 启动服务器
npm run dev

# 或
node src/server.js

# 然后访问
http://localhost:3000
```

Web 界面支持：
- 缩放和平移
- 节点拖拽
- 悬停显示详情
- 点击节点高亮显示依赖路径
