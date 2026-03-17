# Code Complexity Physics Simulator

Map code structure (dependency graph, AST) to a physical system and visualize code complexity through physical simulation.

![Code Complexity Physics](public/screenshot.png)

## Project Introduction

Each code component is treated as a particle, and dependencies are viewed as physical force fields, exploring architecture optimization paths through physical simulation.

- **Node Size** = Code complexity (function line count, parameter count, cyclomatic complexity)
- **Node Color** = Module type (class, function, file)
- **Edge Length** = Dependence strength
- **Physical Force Field** = High-complexity nodes repel each other (indicating need for refactoring)

## Installation

```bash
# Clone or enter project directory
cd code-complexity-physics

# Install dependencies
npm install
```

### System Requirements

- Node.js >= 18.x
- npm >= 9.x

## Quick Start

```bash
# Install dependencies
npm install

# Analyze project in current directory
npm start

# Or use CLI to analyze specified path
node src/cli.js --path ./your-project --format json

# Start development server
npm run dev

# Run tests
npm test
```

## Usage

### Command Line Tool

#### Basic Analysis

```bash
# Analyze JavaScript project
node src/cli.js --path ./my-project --format json

# Analyze TypeScript project
node src/cli.js --path ./my-project --lang ts

# Analyze Python project
node src/cli.js --path ./my-project --lang py
```

#### Analysis Modes

```bash
# Full analysis (default, using AST parsing)
node src/cli.js --path ./my-project --mode full

# Fast scan (using simple regex matching)
node src/cli.js --path ./my-project --mode fast

# Visualization mode (focused on graph visualization)
node src/cli.js --path ./my-project --mode visual
```

#### Report Generation

```bash
# Generate Markdown report
node src/cli.js --path ./my-project --report

# Output summary only
node src/cli.js --path ./my-project --report --summary-only
```

#### Visualization

```bash
# Start visualization server
node src/cli.js visualize --path ./my-project --port 3000

# Or use shortcut command
node src/cli.js visualize --path ./my-project
```

#### File Watching

```bash
# Automatically re-analyze on file changes
node src/cli.js --path ./my-project --watch
```

### Shortcut Commands

```bash
# Analyze command
node src/cli.js analyze ./my-project

# Visualization command
node src/cli.js visualize ./my-project

# Report command
node src/cli.js report ./my-project

# Compare two projects
node src/cli.js compare ./project1 ./project2

# Start API server
node src/cli.js server --port 3000
```

### Global Options

| Option | Description | Default |
|--------|-------------|---------|
| `--path <path>` | Project path to analyze | `./` |
| `--format <format>` | Output format: json or text | `json` |
| `--lang <lang>` | Language type: js, ts, py, auto | `auto` |
| `--mode <mode>` | Analysis mode: full, fast, visual | `full` |
| `--report` | Generate analysis report | `false` |
| `--summary-only` | Output summary only | `false` |
| `--config <path>` | Configuration file path | - |
| `--watch` | Auto-reanalyze on file changes | `false` |
| `--profiling` | Output performance profiling data | `false` |

## Performance

### Benchmark Results

| Node Count | Edge Count | Initialization (ms) | 300 ticks | Avg FPS |
|------------|------------|---------------------|-----------|---------|
| 50 nodes | 125 | 1.99 | 9323.91ms | 32.2 FPS |
| 100 nodes | 268 | 0.44 | 9321.17ms | 32.2 FPS |
| 200 nodes | 515 | 0.53 | 9327.21ms | 32.2 FPS |
| 500 nodes | 1262 | 1.15 | 9356.75ms | 32.1 FPS |

### Analyzer Performance (medium-project, 20 JS files)

- **File Scanning**: ~3ms (18 files)
- **AST Parsing**: ~40ms (main bottleneck)
- **Graph Mapping**: ~2ms
- **Performance Optimization**: <1ms

**Main Bottleneck**: AST parsing accounts for 80%+ of total execution time, which is expected as each file requires full parsing.

### Optimization Features

- **Node Sampling**: Displays top 100 most complex nodes by default
- **Graph Clustering**: Automatically clusters tightly coupled nodes
- **Aggregation Mode**: Three-level granularity - module/file/summary
- **Lazy Loading**: Enables lazy rendering for large graphs (500+ nodes)

### Profiling Tool

Use `--profiling` flag to get detailed performance data:

```bash
# Output performance profiling report
node src/cli.js --path ./my-project --mode full --profiling
```

Output includes detailed timing statistics for each step.

### Large Project Optimization

For large projects with 500+ nodes, use:

```bash
# Use aggregation mode
node src/cli.js visualize --path ./large-project --mode visual

# Or use fast scan
node src/cli.js --path ./large-project --mode fast
```

### Performance Optimization Components

- **NodeSampler**: Sorts by complexity, keeps most important nodes
- **GraphClustering**: Clusters tightly coupled nodes based on connected components
- **GraphAggregator**: Provides file/module/summary aggregation levels
- **PerformancePipeline**: Pipeline combining all optimization strategies

## API Documentation

### CLI Commands

#### `analyze [path]`

Analyze project code complexity.

```bash
node src/cli.js analyze ./my-project --output ./analysis
```

#### `visualize [path]`

Start visualization server.

```bash
node src/cli.js visualize ./my-project --port 3000 --auto-open
```

#### `report [path]`

Generate analysis report.

```bash
node src/cli.js report ./my-project --report-format markdown --output ./reports
```

#### `compare <path1> <path2>`

Compare complexity of two projects.

```bash
node src/cli.js compare ./project-v1 ./project-v2
```

#### `server [path]`

Start HTTP API server.

```bash
node src/cli.js server --port 3000
```

### API Endpoints

#### `GET /api/graph`

Returns analysis results for specified path.

```bash
curl "http://localhost:3000/api/graph?path=./my-project"
```

Response format:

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

## Features

- **AST Parsing**: JavaScript/TypeScript/Python file parsing
- **Dependency Graph Construction**: Automatic extraction of import/require dependencies
- **Complexity Metrics Calculation**:
  - Cyclomatic Complexity
  - Maintainability Index
  - Halstead Volume Metrics
  - LOC (Lines of Code)
- **D3.js Physics Simulation Visualization**: forceSimulation physics engine
- **Interactive Web Interface**: Zoom, drag, hover tooltips
- **Report Output**: JSON/Markdown format analysis reports
- **Historical Version Comparison**: Git commit history analysis
- **Performance Optimization**: Large graph (500+ nodes) support

## Technology Stack

| Category | Technology |
|----------|------------|
| **Analyzers** | Acorn (AST parsing) |
| **Visualization** | D3.js v7 (forceSimulation) |
| **CLI** | Commander.js |
| **Frontend** | Vanilla JS + CSS3 |
| **Testing** | Vitest |
| **Language** | JavaScript (ES Modules) |

## Directory Structure

```
code-complexity-physics/
├── src/
│   ├── cli.js                  # CLI entry point
│   ├── index.js                # Main entry point
│   ├── server.js               # HTTP server
│   ├── history.js              # History analyzer
│   ├── analyzers/              # Code analyzers
│   │   ├── dependency-graph.js # Dependency graph analyzer base
│   │   ├── javascript.js       # JavaScript analyzer
│   │   ├── typescript.js       # TypeScript analyzer
│   │   ├── python.js           # Python analyzer
│   │   ├── simple-graph.js     # Simple dependency analyzer
│   │   └── complexity.js       # Complexity calculator
│   ├── visualizers/            # Visualization modules
│   │   └── physics/
│   │       ├── simulator.js    # D3 physics simulator
│   │       ├── mapper.js       # Graph data mapper
│   │       ├── forces.js       # Custom force fields
│   │       └── performance.js  # Performance optimization
│   ├── reporters/              # Report generators
│   │   ├── index.js
│   │   ├── markdown.js         # Markdown report
│   │   └── json.js             # JSON report
│   ├── components/             # Web components
│   │   └── history-view.js     # History viewer
│   └── utils/                  # Utility functions
│       ├── fs.js               # File system utils
│       └── index.js
├── public/                     # Web visualization files
│   ├── index.html              # Main page
│   ├── style.css               # Style file
│   ├── app.js                  # Frontend app
│   └── data/                   # Analysis data (runtime generated)
├── doc/                        # Documentation
│   ├── architecture.md         # System architecture
│   ├── configuration.md        # Configuration guide
│   └── api.md                  # API reference
├── examples/                   # Example projects
├── data/
│   └── examples/               # Example data
├── scripts/                    # Build and development scripts
├── tests/                      # Unit tests
├── README.md
├── package.json
└── .gitignore
```

## Configuration

The project supports `.code-complexity-rc.json` configuration file:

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

## Web Visualization Interface

Visit `http://localhost:3000` to view the visualization interface.

### Features

- **Node Click**: Show detailed info (name, complexity, line count, etc.)
- **Drag**: Drag nodes to adjust positions
- **Zoom**: Mouse wheel or two-finger zoom
- **Control Panel**:
  - Pause/Resume physics simulation
  - Reset layout
  - Fit to window
  - Show/Hide labels
  - View mode toggle (Detailed/Module/Overview)
  - Aggregation mode (Performance/Aggressive/Sampling/None)

### Legend

| Color | Type |
|-------|------|
| Blue (#3498db) | File |
| Purple (#9b59b6) | Class |
| Red (#e74c3c) | Function |
| Green (#2ecc71) | Dependency |

## Complexity Calculation

### Cyclomatic Complexity

Based on McCabe formula: Decision nodes + 1

- `if` / `else if` / `else`: +1
- `for` / `while` / `do-while`: +1
- `switch case`: +1
- `&&` / `||`: +1
- `try-catch`: +1

### Maintainability Index

Comprehensive consideration of code lines, complexity, function count, and parameter count:

- MI >= 85: Very maintainable
- MI >= 65: Maintainable
- MI >= 45: Moderate, optimization recommended
- MI < 45: Hard to maintain, refactoring recommended

### Halstead Volume

Based on number of operands and operators:

- V = N × log₂(n)
- N = N₁ + N₂ (total operand/operator occurrences)
- n = n₁ + n₂ (unique operand/operator count)

## Related Projects

- [CodeClimate](https://github.com/codeclimate) - Code quality analysis
- [SonarQube](https://github.com/SonarSource/sonarqube) - Continuous code quality inspection
- [D3.js](https://github.com/d3/d3) - Data visualization library

## Contributing

Issues and Pull Requests are welcome!

## License

MIT License

---

*Buy Me a Coffee / Support Author section is automatically maintained in English.*

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
