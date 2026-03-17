# API 参考 (API Reference)

## CLI 命令

### 命令列表

```bash
code-complexity-physics --help
code-complexity-physics analyze --help
code-complexity-physics visualize --help
code-complexity-physics report --help
code-complexity-physics compare --help
code-complexity-physics server --help
```

### analyze

分析项目代码复杂度。

```bash
code-complexity-physics analyze [path] [options]
```

**位置参数**

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `path` | 要分析的项目路径 | `./` |

**选项**

| 选项 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `--output <dir>` | 输出目录 | string | - |
| `--watch` | 文件变化时自动重新分析 | boolean | false |

**示例**

```bash
# 分析当前目录
code-complexity-physics analyze

# 分析指定目录
code-complexity-physics analyze ./src --output ./results

# 文件监听模式
code-complexity-physics analyze ./src --watch
```

### visualize

启动可视化服务器。

```bash
code-complexity-physics visualize [options]
```

**选项**

| 选项 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `--path <path>` | 要分析的项目路径 | string | - |
| `--port <port>` | 服务器端口 | number | 3000 |
| `--auto-open` | 自动打开浏览器 | boolean | false |

**示例**

```bash
# 启动服务器（3000 端口）
code-complexity-physics visualize

# 指定端口
code-complexity-physics visualize --port 8080

# 分析并自动打开
code-complexity-physics visualize --path ./src --auto-open
```

### report

生成分析报告。

```bash
code-complexity-physics report [path] [options]
```

**位置参数**

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `path` | 要分析的项目路径 | `./` |

**选项**

| 选项 | 说明 | 类型 | 可选值 | 默认值 |
|------|------|------|--------|--------|
| `--report-format <format>` | 报告格式 | string | `markdown` \| `json` | `markdown` |
| `--output <dir>` | 输出目录 | string | - | - |
| `--summary-only` | 仅输出摘要 | boolean | - | false |

**示例**

```bash
# 生成 Markdown 报告到 stdout
code-complexity-physics report

# 生成 JSON 报告到文件
code-complexity-physics report ./src --report-format json --output ./reports

# 仅输出摘要
code-complexity-physics report --summary-only
```

### compare

对比两个项目的复杂度。

```bash
code-complexity-physics compare <path1> <path2>
```

**位置参数**

| 参数 | 说明 |
|------|------|
| `path1` | 第一个项目的路径 |
| `path2` | 第二个项目路径 |

**示例**

```bash
# 对比两个版本
code-complexity-physics compare ./v1 ./v2

# 对比不同目录
code-complexity-physics compare ./src ./lib
```

### server

启动 HTTP API 服务器。

```bash
code-complexity-physics server [options]
```

**选项**

| 选项 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `--port <port>` | 服务器端口 | number | 3000 |
| `--path <path>` | 默认分析路径 | string | `process.cwd()` |

**示例**

```bash
# 启动 API 服务器
code-complexity-physics server --port 3000

# 指定默认路径
code-complexity-physics server --path ./src
```

## 全局选项

以下选项可在任何命令中使用：

| 选项 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `--path <path>` | 要分析的项目路径 | string | `./` |
| `--format <format>` | 输出格式 | string | `json` |
| `--lang <lang>` | 语言类型 | string | `auto` |
| `--mode <mode>` | 分析模式 | string | `full` |
| `--report` | 生成分析报告 | boolean | false |
| `--summary-only` | 仅输出摘要 | boolean | false |
| `--config <path>` | 配置文件路径 | string | - |
| `--watch` | 文件变化时自动重新分析 | boolean | false |
| `--profiling` | 输出性能分析数据 | boolean | false |

### format 可选值

- `json`：JSON 格式输出
- `text`：文本格式输出

### lang 可选值

- `auto`：自动检测（默认）
- `js`：JavaScript
- `ts`：TypeScript
- `py`：Python

### mode 可选值

- `full`：完整分析（AST 解析）
- `fast`：快速扫描（正则匹配）
- `visual`：可视化模式（专注图生成）

## HTTP API

### 端点列表

服务器启动后可访问以下端点：

```
GET  /                    # Web 可视化页面
GET  /style.css           # 样式文件
GET  /app.js              # 前端应用
GET  /api/graph           # 分析结果 API
GET  /api/health          # 健康检查
POST /api/analyze         # 分析请求
```

### GET /api/graph

获取分析结果。

**查询参数**

| 参数 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `path` | 要分析的路径 | string | `process.cwd()` |
| `lang` | 语言类型 | string | `auto` |
| `mode` | 分析模式 | string | `full` |

**响应**

成功（200）：

```json
{
  "success": true,
  "data": {
    "files": [
      {
        "filePath": "/path/to/file.js",
        "fileName": "file.js",
        "functions": [
          {
            "type": "function",
            "name": "myFunction",
            "line": 10,
            "file": "file.js",
            "parameters": ["a", "b"],
            "bodyLength": 5,
            "isAsync": false,
            "isGenerator": false,
            "isArrow": false,
            "lineCount": 15
          }
        ],
        "classes": [...],
        "imports": [...],
        "exports": [...],
        "ast": {
          "lineCount": 100,
          "tokenCount": 50,
          "functionCount": 5,
          "classCount": 2
        }
      }
    ],
    "functions": [...],
    "classes": [...],
    "imports": [
      {
        "type": "import",
        "source": "lodash",
        "specifiers": [
          {
            "type": "ImportDefaultSpecifier",
            "imported": null,
            "local": "_"
          }
        ],
        "line": 1,
        "file": "file.js"
      }
    ],
    "exports": [...],
    "symbols": {
      "FunctionName": [
        {
          "type": "function",
          "file": "file.js",
          "line": 10,
          "name": "FunctionName"
        }
      ]
    },
    "metadata": {
      "analyzer": "javascript-analyzer",
      "timestamp": "2024-01-01T00:00:00.000Z",
      "durationMs": 45,
      "fileCount": 10
    }
  },
  "graph": {
    "nodes": [
      {
        "id": "file.js",
        "label": "file",
        "type": "file",
        "size": 40,
        "color": "#3498db",
        "importCount": 3
      }
    ],
    "links": [
      {
        "source": "fileA.js",
        "target": "fileB.js",
        "type": "dependency"
      }
    ],
    "metadata": {
      "analyzer": "javascript-analyzer",
      "timestamp": "2024-01-01T00:00:00.000Z",
      "durationMs": 45,
      "fileCount": 10
    }
  },
  "path": "/path/to/project",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

失败（500）：

```json
{
  "success": false,
  "error": "File not found or analysis failed",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### POST /api/analyze

提交分析请求（验证端点）。

**请求体**

```json
{
  "path": "/path/to/project",
  "lang": "js",
  "mode": "full"
}
```

**响应**

```json
{
  "success": true,
  "taskId": "task-123",
  "message": "Analysis started"
}
```

### GET /api/health

健康检查端点。

**响应**

```json
{
  "status": "ok",
  "version": "0.1.0",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## JavaScript API

### 分析器 API

```javascript
import { JavaScriptAnalyzer } from './src/analyzers/javascript.js';
import { TypeScriptAnalyzer } from './src/analyzers/typescript.js';
import { PythonAnalyzer } from './src/analyzers/python.js';
import { SimpleGraphAnalyzer } from './src/analyzers/simple-graph.js';
import { ComplexityAnalyzer } from './src/analyzers/complexity.js';

// 创建分析器
const analyzer = new JavaScriptAnalyzer({
  baseDir: './my-project'
});

// 分析文件
const result = await analyzer.analyze(['file1.js', 'file2.js']);

// 分析目录
const dirResult = await analyzer.analyzeDirectory('./src');

// 分析单个文件
const fileResult = await analyzer.analyzeFileAsync('./my-file.js');

// 获取图数据
const graph = analyzer.getGraph();
```

**分析结果结构**

```javascript
{
  // 文件分析结果数组
  files: [
    {
      filePath: string,
      fileName: string,
      functions: Array,
      classes: Array,
      imports: Array,
      exports: Array,
      errors: Array,
      ast: {
        lineCount: number,
        tokenCount: number,
        functionCount: number,
        classCount: number
      }
    }
  ],

  // 统一的函数列表
  functions: [
    {
      type: 'function',
      name: string,
      line: number,
      file: string,
      parameters: Array<string>,
      bodyLength: number,
      isAsync: boolean,
      isGenerator: boolean,
      isArrow: boolean,
      lineCount: number,
      complexity: {
        cyclomatic: number,
        score: number
      }
    }
  ],

  // 统一的类列表
  classes: [
    {
      type: 'class',
      name: string,
      line: number,
      file: string,
      extends: string | null,
      methods: Array
    }
  ],

  // 导入语句列表
  imports: [
    {
      type: 'import',
      source: string,
      specifiers: Array,
      line: number,
      file: string
    }
  ],

  // 导出语句列表
  exports: Array,

  // 符号表
  symbols: {
    [symbolName: string]: Array<{
      type: 'function' | 'class',
      file: string,
      line: number,
      name: string
    }>
  },

  // 依赖图
  dependencyGraph: {
    [fromFile: string]: Set<string>
  },

  // 图数据
  graph: {
    nodes: Array,
    links: Array,
    metadata: Object
  }
}
```

### 复杂度计算 API

```javascript
import {
  CyclomaticComplexity,
  MaintainabilityIndex,
  HalsteadVolume,
  LoCCalculator,
  ComplexityAnalyzer
} from './src/analyzers/complexity.js';

// 环路复杂度
const cc = CyclomaticComplexity.calculate(codeString);

// 可维护性指数
const mi = MaintainabilityIndex.calculate({
  loc: 100,
  cyclomaticComplexity: 10,
  parameterCount: 5
});

// Halstead 体积
const halstead = HalsteadVolume.calculate(codeString);
// {
//   uniqueOperators: number,
//   uniqueOperands: number,
//   totalOperators: number,
//   totalOperands: number,
//   volume: number,
//   difficulty: number,
//   effort: number,
//   errors: number,
//   level: number
// }

// LOC 计算
const loc = LoCCalculator.calculate(codeString);
// {
//   total: number,
//   code: number,
//   empty: number,
//   comments: number,
//   commentRatio: number
// }

// 综合复杂度分析
const analyzer = new ComplexityAnalyzer();
const result = analyzer.analyzeFile('./file.js', codeString);
// {
//   filePath: string,
//   complexity: {
//     score: number,
//     cyclomatic: number,
//     halstead: object,
//     MaintainabilityIndex: number
//   },
//   metrics: {
//     loc: object,
//     halstead: object
//   }
// }
```

### 图映射 API

```javascript
import { GraphMapper } from './src/visualizers/physics/mapper.js';

const mapper = new GraphMapper();

// 将分析结果映射为图数据
const graphData = mapper.map(analysisResult);
// {
//   nodes: Array,
//   links: Array,
//   metadata: Object
// }
```

### 报告生成 API

```javascript
import { MarkdownReporter, JsonReporter } from './src/reporters/index.js';

const mdReporter = new MarkdownReporter();
const jsonReporter = new JsonReporter();

// 生成报告
const mdReport = mdReporter.generate(analysisResult, {
  summaryOnly: false,
  maxFiles: 10,
  maxFunctions: 20
});

const jsonReport = jsonReporter.generate(analysisResult, {
  summaryOnly: false
});

// 写入文件
await mdReporter.write(analysisResult, './report.md');
await jsonReporter.write(analysisResult, './report.json');
```

## 示例

### Node.js 脚本

```javascript
import { JavaScriptAnalyzer } from './src/analyzers/javascript.js';
import { GraphMapper } from './src/visualizers/physics/mapper.js';
import { MarkdownReporter } from './src/reporters/markdown.js';

async function analyzeProject() {
  const analyzer = new JavaScriptAnalyzer({ baseDir: './my-project' });
  const result = await analyzer.analyzeDirectory('./src');

  const mapper = new GraphMapper();
  const graph = mapper.map(result);

  const reporter = new MarkdownReporter();
  await reporter.write(result, './analysis-report.md');

  console.log(`Analysis complete: ${graph.nodes.length} nodes, ${graph.links.length} links`);
}

analyzeProject().catch(console.error);
```

### HTTP 客户端示例

```javascript
// 使用 fetch 获取分析结果
const response = await fetch('http://localhost:3000/api/graph?path=./my-project');
const data = await response.json();

if (data.success) {
  console.log(`Found ${data.data.graph.nodes.length} nodes`);
}
```

### 命令行调用

```javascript
// 使用 child_process 调用 CLI
import { exec } from 'child_process';

exec('code-complexity-physics analyze ./src --format json', (error, stdout, stderr) => {
  if (error) {
    console.error(`Error: ${error.message}`);
    return;
  }
  const result = JSON.parse(stdout);
  console.log(`Analysis: ${result.graph.nodes.length} nodes`);
});
```

## 错误代码

| 代码 | 说明 |
|------|------|
| `ENOENT` | 指定路径不存在 |
| `EACCES` | 没有权限访问指定路径 |
| `EISDIR` | 指定路径是目录（需要文件） |
| `PARSE_ERROR` | 文件解析失败 |
| `NO_FILES_FOUND` | 未找到可分析的文件 |

## 类型定义

```typescript
// 分析模式
type AnalysisMode = 'full' | 'fast' | 'visual';

// 语言类型
type Language = 'js' | 'ts' | 'py' | 'auto';

// 输出格式
type OutputFormat = 'json' | 'text';

// 节点类型
type NodeType = 'file' | 'function' | 'class' | 'variable';

// 链接类型
type LinkType = 'dependency' | 'contains' | 'extends' | 'calls';

// 复杂度级别
type ComplexityLevel = 'low' | 'medium' | 'high' | 'critical';

// 配置接口
interface Config {
  includePatterns: string[];
  excludePatterns: string[];
  complexityWeights: {
    loc: number;
    cyclomatic: number;
    halstead: number;
  };
  forces: {
    charge: number;
    linkDistance: number;
    collisionStrength: number;
    gravity: number;
  };
  thresholds: {
    highComplexity: number;
    mediumComplexity: number;
    largeFile: number;
  };
  visualization: {
    showLabels: boolean;
    maxNodes: number;
    aggregationMode: 'none' | 'performance' | 'aggressive' | 'sampling';
  };
}
```
