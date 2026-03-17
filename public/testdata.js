// 测试数据生成器
// 用于在浏览器中测试可视化效果

/**
 * 生成示例的代码复杂度图数据
 */
export function generateSampleGraph() {
  // 模拟文件节点
  const files = [
    { id: 'src/index.js', label: 'index.js', type: 'file', lineCount: 50 },
    { id: 'src/cli.js', label: 'cli.js', type: 'file', lineCount: 240 },
    { id: 'src/analyzers/javascript.js', label: 'javascript.js', type: 'file', lineCount: 436 },
    { id: 'src/analyzers/dependency-graph.js', label: 'dependency-graph.js', type: 'file', lineCount: 53 },
    { id: 'src/analyzers/simple-graph.js', label: 'simple-graph.js', type: 'file', lineCount: 120 },
    { id: 'src/visualizers/physics/simulator.js', label: 'simulator.js', type: 'file', lineCount: 356 },
    { id: 'src/visualizers/physics/mapper.js', label: 'mapper.js', type: 'file', lineCount: 460 },
  ];

  // 模拟类节点
  const classes = [
    { id: 'src/analyzers/javascript.js:JavaScriptAnalyzer', label: 'JavaScriptAnalyzer', type: 'class', line: 151, methodCount: 12, file: 'src/analyzers/javascript.js' },
    { id: 'src/visualizers/physics/simulator.js:PhysicsSimulator', label: 'PhysicsSimulator', type: 'class', line: 7, methodCount: 25, file: 'src/visualizers/physics/simulator.js' },
    { id: 'src/visualizers/physics/mapper.js:GraphMapper', label: 'GraphMapper', type: 'class', line: 127, methodCount: 15, file: 'src/visualizers/physics/mapper.js' },
  ];

  // 模拟函数节点
  const functions = [
    { id: 'src/cli.js:main', label: 'main', type: 'function', line: 10, parameters: [], lineCount: 10, file: 'src/cli.js' },
    { id: 'src/cli.js:parseArgs', label: 'parseArgs', type: 'function', line: 15, parameters: ['argv'], lineCount: 20, file: 'src/cli.js' },
    { id: 'src/analyzers/javascript.js:analyzeFile', label: 'analyzeFile', type: 'function', line: 170, parameters: ['filePath', 'content'], lineCount: 50, file: 'src/analyzers/javascript.js' },
    { id: 'src/visualizers/physics/simulator.js:tick', label: 'tick', type: 'function', line: 139, parameters: [], lineCount: 5, file: 'src/visualizers/physics/simulator.js' },
  ];

  // 模拟依赖边
  const dependencies = [
    { source: 'src/index.js', target: 'src/cli.js', type: 'contains' },
    { source: 'src/cli.js', target: 'commander', type: 'import' },
    { source: 'src/analyzers/javascript.js', target: 'acorn', type: 'import' },
    { source: 'src/analyzers/javascript.js', target: 'acorn-walk', type: 'import' },
    { source: 'src/visualizers/physics/simulator.js', target: 'd3', type: 'import' },
    { source: 'src/visualizers/physics/mapper.js', target: 'd3', type: 'import' },
    { source: 'src/visualizers/physics/simulator.js', target: '../analyzers/dependency-graph.js', type: 'imports' },
  ];

  // 组合节点
  const nodes = [...files, ...classes, ...functions];

  // 添加节点大小和复杂度属性
  nodes.forEach(node => {
    node.size = calculateNodeSize(node);
    node.complexity = calculateComplexity(node);
  });

  return { nodes, links: dependencies, metadata: { nodeCount: nodes.length, edgeCount: dependencies.length } };
}

/**
 * 计算节点大小
 */
function calculateNodeSize(node) {
  let size = 10;
  switch (node.type) {
    case 'file': size = 16; break;
    case 'class': size = 12; break;
    case 'function': size = 10; break;
    case 'import': size = 8; break;
  }
  size += Math.min((node.lineCount || 0) / 10, 10);
  return Math.min(size, 30);
}

/**
 * 计算节点复杂度 (1-10)
 */
function calculateComplexity(node) {
  let complexity = 1;
  if (node.type === 'class') complexity += 3;
  if (node.type === 'file') complexity += 2;
  complexity += Math.min((node.lineCount || 0) / 20, 3);
  complexity += Math.min((node.methodCount || 0), 3);
  return Math.min(Math.round(complexity), 10);
}

/**
 * 生成简单的测试图（用于快速测试）
 */
export function generateSimpleGraph() {
  return {
    nodes: [
      { id: 'file1.js', label: 'file1.js', type: 'file', lineCount: 100, size: 18 },
      { id: 'file2.js', label: 'file2.js', type: 'file', lineCount: 50, size: 14 },
      { id: 'file3.js', label: 'file3.js', type: 'file', lineCount: 200, size: 22 },
      { id: 'ClassA', label: 'ClassA', type: 'class', lineCount: 50, methodCount: 5, size: 14 },
      { id: 'func1', label: 'func1', type: 'function', lineCount: 10, parameters: [], size: 10 },
      { id: 'func2', label: 'func2', type: 'function', lineCount: 25, parameters: ['a', 'b'], size: 12 },
    ],
    links: [
      { source: 'file1.js', target: 'file2.js', type: 'imports' },
      { source: 'file1.js', target: 'file3.js', type: 'imports' },
      { source: 'file2.js', target: 'ClassA', type: 'contains' },
      { source: 'file3.js', target: 'func1', type: 'contains' },
      { source: 'file3.js', target: 'func2', type: 'contains' },
    ],
    metadata: {
      nodeCount: 6,
      edgeCount: 5,
    },
  };
}
