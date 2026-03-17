// Code Complexity Physics Simulator - CLI
// 使用 commander 设置 CLI 入口

import { Command, createOption } from 'commander';
import { JavaScriptAnalyzer } from './analyzers/javascript.js';
import { TypeScriptAnalyzer } from './analyzers/typescript.js';
import { PythonAnalyzer } from './analyzers/python.js';
import { SimpleGraphAnalyzer } from './analyzers/simple-graph.js';
import { GraphMapper } from './visualizers/physics/mapper.js';
import { scanFiles } from './utils/fs.js';
import { createServer, closeServer } from './server.js';
import { MarkdownReporter, JsonReporter } from './reporters/index.js';
import { HistoryAnalyzer, addHistoryCommands } from './history.js';
import { loadConfig, createExampleConfig } from './config.js';
import { profiler, measureAsync } from './utils/profiler.js';
import { GraphMLFormatter, CSVFormatter, JSONLDFormatter } from './formatters/index.js';

const program = new Command();

/**
 * 获取最终配置
 * @param {Object} cliOptions - CLI 选项
 * @returns {Promise<Object>} 配置对象
 */
async function getConfig(cliOptions = {}) {
  return await loadConfig(cliOptions);
}

// 全局选项
program
  .name('code-complexity-physics')
  .description('将代码结构映射为物理系统，用物理模拟可视化代码复杂度')
  .version('0.1.0')
  .addOption(createOption('--path <path>', '要分析的项目路径'))
  .addOption(createOption('--format <format>', '输出格式: json, text, graphml, csv, jsonld').argParser((v) => v).default('json'))
  .addOption(createOption('--pretty', 'JSON 格式化输出（美化）').default(false))
  .addOption(createOption('--lang <lang>', '语言类型: js, ts, py, auto').argParser((v) => v).default('auto'))
  .addOption(createOption('--mode <mode>', '分析模式: full, fast, visual').argParser((v) => v).default('full'))
  .addOption(createOption('--report', '生成分析报告'))
  .addOption(createOption('--summary-only', '仅输出摘要'))
  .addOption(createOption('--config <path>', '配置文件路径 (.code-complexity-rc.json 或 package.json)')
    .argParser((v) => v))
  .addOption(createOption('--watch', '文件变化时自动重新分析'))
  .addOption(createOption('--profiling', '输出性能分析数据'));

/**
 * 执行分析
 * @param {string} path - 分析路径
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 分析结果
 */
async function analyzePath(path, options) {
  const profilerEnabled = options.profiling || program.opts().profiling;
  const startTime = process.hrtime.bigint();

  // 选择分析器
  let AnalyzerClass;
  if (options.mode === 'fast') {
    AnalyzerClass = SimpleGraphAnalyzer;
  } else if (options.lang === 'py' || (options.lang === 'auto' && path.endsWith('.py'))) {
    AnalyzerClass = PythonAnalyzer;
  } else if (options.lang === 'ts' || (options.lang === 'auto' && path.endsWith('.ts'))) {
    AnalyzerClass = TypeScriptAnalyzer;
  } else {
    AnalyzerClass = JavaScriptAnalyzer;
  }
  const analyzer = new AnalyzerClass({ baseDir: path });

  // 根据语言选择文件扩展名
  let extensions;
  if (options.lang === 'py') {
    extensions = ['.py'];
  } else if (options.lang === 'ts') {
    extensions = ['.ts', '.tsx'];
  } else if (options.lang === 'js') {
    extensions = ['.js', '.jsx', '.mjs', '.cjs'];
  } else {
    // auto 模式：检测所有常见扩展名
    extensions = ['.py', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
  }

  // 扫描文件
  console.log(`扫描目录: ${path}`);
  const allFiles = await scanFiles(path, extensions);
  const pyFiles = allFiles.filter(f => f.endsWith('.py'));
  const tsFiles = allFiles.filter(f => f.endsWith('.ts') || f.endsWith('.tsx'));
  const jsFiles = allFiles.filter(f => f.endsWith('.js') || f.endsWith('.jsx') || f.endsWith('.mjs') || f.endsWith('.cjs'));

  // 根据分析器类型过滤文件
  let files = [];
  if (AnalyzerClass === PythonAnalyzer) {
    files = pyFiles;
  } else if (AnalyzerClass === TypeScriptAnalyzer) {
    files = tsFiles;
  } else {
    // JavaScriptAnalyzer 或 SimpleGraphAnalyzer 分析 JS 文件
    files = jsFiles;
  }

  const pyCount = pyFiles.length;
  const tsCount = tsFiles.length;
  const jsCount = jsFiles.length;
  const analyzerLang = AnalyzerClass === PythonAnalyzer ? 'Python' : AnalyzerClass === TypeScriptAnalyzer ? 'TypeScript' : 'JavaScript';
  console.log(`使用 ${analyzerLang} 分析器: ${files.length} 个文件 (${pyCount} Python, ${tsCount} TypeScript, ${jsCount} JavaScript)`);

  // 执行分析
  const result = await analyzer.analyze(files);

  const endTime = process.hrtime.bigint();
  const duration = Number(endTime - startTime) / 1e6; // 转换为毫秒

  result.metadata = {
    analyzer: analyzer.name || 'unknown',
    timestamp: new Date().toISOString(),
    durationMs: duration,
    fileCount: files.length,
    profiling: profilerEnabled ? profiler.toJSON() : null
  };

  // 如果启用性能分析，输出详细报告
  if (profilerEnabled) {
    console.log('\n--- 性能分析报告 ---');
    console.log(profiler.toString());
  }

  return result;
}

/**
 * 将分析结果映射为图数据
 * @param {Object} result - 分析结果
 * @returns {Object} 图数据
 */
function mapToGraph(result) {
  const mapper = new GraphMapper();
  return mapper.map(result);
}

/**
 * 输出分析结果
 * @param {Object} result - 分析结果
 * @param {string} format - 输出格式: json 或 text
 * @param {string} outputDir - 输出目录
 * @param {boolean} useReporters - 是否使用报告生成器
 * @param {boolean} pretty - 是否美化 JSON 输出
 */
async function outputResult(result, format, outputDir, useReporters = false, pretty = false) {
  const graphData = mapToGraph(result);

  if (outputDir) {
    // 输出到文件
    const fs = await import('fs/promises');
    const path = await import('path');

    const outputDirPath = path.resolve(outputDir);
    await fs.mkdir(outputDirPath, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `analysis-${timestamp}`;

    if (format === 'json') {
      if (useReporters) {
        // 使用 JSON 报告生成器
        const reporter = new JsonReporter();
        const outputPath = path.join(outputDirPath, `${fileName}.json`);
        await reporter.write(result, outputPath);
        console.log(`JSON 报告已保存到: ${outputPath}`);
      } else {
        // 传统的 JSON 格式
        const output = {
          nodes: graphData.nodes,
          links: graphData.links,
          metadata: graphData.metadata,
          original: result,
        };
        const outputPath = path.join(outputDirPath, `${fileName}.json`);
        await fs.writeFile(outputPath, JSON.stringify(output, null, 2));
        console.log(`结果已保存到: ${outputPath}`);
      }
    } else if (format === 'graphml') {
      // GraphML 格式
      const formatter = new GraphMLFormatter();
      const graphml = formatter.generate(graphData);
      const outputPath = path.join(outputDirPath, `${fileName}.graphml`);
      await fs.writeFile(outputPath, graphml);
      console.log(`GraphML 结果已保存到: ${outputPath}`);
    } else if (format === 'csv') {
      // CSV 格式
      const formatter = new CSVFormatter();
      const csvData = formatter.generate(graphData);
      const nodesPath = path.join(outputDirPath, `${fileName}-nodes.csv`);
      const edgesPath = path.join(outputDirPath, `${fileName}-edges.csv`);
      await fs.writeFile(nodesPath, csvData.nodesCSV);
      await fs.writeFile(edgesPath, csvData.edgesCSV);
      console.log(`CSV 结果已保存到: ${nodesPath} 和 ${edgesPath}`);
    } else if (format === 'jsonld') {
      // JSON-LD 格式
      const formatter = new JSONLDFormatter();
      const jsonld = formatter.generateFormatted(graphData);
      const outputPath = path.join(outputDirPath, `${fileName}.jsonld`);
      await fs.writeFile(outputPath, jsonld);
      console.log(`JSON-LD 结果已保存到: ${outputPath}`);
    } else {
      // text 格式
      let text = 'Code Complexity Analysis Result\n';
      text += '================================\n\n';
      text += `Total Nodes: ${graphData.nodes.length}\n`;
      text += `Total Links: ${graphData.links.length}\n`;
      text += `Analyzer: ${graphData.metadata?.analyzer}\n`;
      text += `Duration: ${result.metadata?.durationMs}ms\n\n`;
      text += 'Nodes:\n';
      graphData.nodes.forEach(node => {
        text += `  - ${node.id} (${node.type})\n`;
      });
      text += '\nLinks:\n';
      graphData.links.forEach(link => {
        text += `  - ${link.source} -> ${link.target} (${link.type})\n`;
      });
      const outputPath = path.join(outputDirPath, `${fileName}.txt`);
      await fs.writeFile(outputPath, text);
      console.log(`结果已保存到: ${outputPath}`);
    }
  } else {
    // 输出到 stdout
    if (format === 'json') {
      if (useReporters) {
        // 使用 JSON 报告生成器
        const reporter = new JsonReporter();
        const report = reporter.generate(result);
        console.log(JSON.stringify(report, null, pretty ? 2 : null));
      } else {
        const output = {
          nodes: graphData.nodes,
          links: graphData.links,
          metadata: graphData.metadata,
          original: result,
        };
        console.log(JSON.stringify(output, null, pretty ? 2 : null));
      }
    } else if (format === 'graphml') {
      // GraphML 格式
      const formatter = new GraphMLFormatter();
      console.log(formatter.generate(graphData));
    } else if (format === 'csv') {
      // CSV 格式
      const formatter = new CSVFormatter();
      const csvData = formatter.generate(graphData);
      console.log('=== Nodes ===\n');
      console.log(csvData.nodesCSV);
      console.log('\n=== Edges ===\n');
      console.log(csvData.edgesCSV);
    } else if (format === 'jsonld') {
      // JSON-LD 格式
      const formatter = new JSONLDFormatter();
      console.log(formatter.generateFormatted(graphData));
    } else {
      console.log('Analysis Result:');
      console.log(JSON.stringify(graphData, null, 2));
    }
  }
}

/**
 * 启动文件监听模式
 * @param {string} path - 要监听的路径
 * @param {Object} options - 选项
 */
async function startWatcher(path, options) {
  const fs = await import('fs');
  const chokidar = await import('chokidar');

  console.log(`开始监听: ${path}`);

  const watcher = chokidar.watch(path, {
    ignored: /([/\\]\\.|node_modules)/,
    persistent: true,
  });

  watcher.on('ready', () => {
    console.log('监听已就绪');
  });

  watcher.on('all', async (event, filePath) => {
    console.log(`\n文件变化: ${event} - ${filePath}`);
    try {
      const result = await analyzePath(path, options);
      await outputResult(result, options.format, options.output);
    } catch (error) {
      console.error('分析失败:', error.message);
    }
  });

  // 处理退出信号
  process.on('SIGINT', () => {
    console.log('\n停止监听');
    watcher.close();
    process.exit(0);
  });
}

// 分析命令
const analyzeCmd = program
  .command('analyze')
  .description('分析项目代码复杂度')
  .argument('[path]', '要分析的项目路径')
  .option('--output <dir>', '输出目录')
  .option('--watch', '文件变化时自动重新分析')
  .option('--pretty', 'JSON 格式化输出（美化）')
  .action(async (cmdPath, options) => {
    // 使用全局选项的值
    const targetPath = options.path || cmdPath || program.opts().path || './';
    const lang = program.opts().lang;
    const mode = program.opts().mode;
    const format = program.opts().format;
    const output = options.output;
    const configPath = program.opts().config;

    // 加载配置
    let config = {};
    if (configPath) {
      try {
        config = await getConfig({ config: configPath });
        console.log(`已加载配置文件: ${configPath}`);
      } catch (error) {
        console.warn(`无法加载配置文件: ${error.message}`);
      }
    }

    if (options.watch || program.opts().watch) {
      await startWatcher(targetPath, { lang, mode, format, output });
    } else {
      const result = await analyzePath(targetPath, { lang, mode, format, output });
      await outputResult(result, format, output, false, options.pretty || program.opts().pretty);
    }
  });

// 可视化命令 - 启动服务器
program
  .command('visualize')
  .description('启动可视化服务器')
  .option('--path <path>', '要分析的项目路径')
  .option('--port <port>', '服务器端口', '3000')
  .option('--auto-open', '自动打开浏览器')
  .option('--config <path>', '配置文件路径')
  .action(async (options) => {
    const server = createServer(parseInt(options.port, 10));

    // 如果指定了路径，自动分析并输出 JSON
    if (options.path) {
      console.log('正在分析项目...');
      try {
        const lang = program.opts().lang;
        const mode = program.opts().mode;
        const configPath = options.config || program.opts().config;
        let config = {};
        if (configPath) {
          try {
            config = await getConfig({ config: configPath });
            console.log(`已加载配置文件: ${configPath}`);
          } catch (error) {
            console.warn(`无法加载配置文件: ${error.message}`);
          }
        }
        const result = await analyzePath(options.path, { lang, mode });
        const graphData = mapToGraph(result);

        // 保存分析结果到 public/data/
        const fs = await import('fs/promises');
        const path = await import('path');
        const publicDir = path.join(process.cwd(), 'public');
        await fs.mkdir(publicDir, { recursive: true });

        const dataDir = path.join(publicDir, 'data');
        await fs.mkdir(dataDir, { recursive: true });

        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filePath = path.join(dataDir, `analysis-${timestamp}.json`);
        await fs.writeFile(filePath, JSON.stringify(graphData, null, 2));

        console.log(`分析完成: ${filePath}`);
        console.log('访问 http://localhost:' + options.port + '?data=' + encodeURIComponent(filePath));
      } catch (error) {
        console.error('分析失败:', error.message);
      }
    }

    // 保存服务器实例以便关闭
    program.server = server;
  });

// 报告命令
program
  .command('report')
  .description('生成分析报告')
  .argument('[path]', '要分析的项目路径')
  .option('--path <path>', '要分析的项目路径')
  .option('--report-format <format>', '报告格式: markdown, json', 'markdown')
  .option('--output <dir>', '输出目录')
  .option('--summary-only', '仅输出摘要')
  .option('--config <path>', '配置文件路径')
  .action(async (path, options) => {
    const targetPath = options.path || path || './';
    const reportFormat = options.reportFormat;
    const configPath = options.config || program.opts().config;
    let config = {};
    if (configPath) {
      try {
        config = await getConfig({ config: configPath });
        console.log(`已加载配置文件: ${configPath}`);
      } catch (error) {
        console.warn(`无法加载配置文件: ${error.message}`);
      }
    }
    // 使用全局选项而不是 options 对象
    const result = await analyzePath(targetPath, {
      lang: program.opts().lang,
      mode: program.opts().mode
    });

    // 生成图数据
    const graphData = mapToGraph(result);
    // 将图数据添加到结果中
    result.graph = graphData;

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputDir = options.output || process.cwd();

    if (reportFormat === 'markdown') {
      const reporter = new MarkdownReporter();
      const optionsObj = { summaryOnly: options.summaryOnly };

      if (options.output) {
        const fs = await import('fs/promises');
        const outputPath = `${outputDir}/report-${timestamp}.md`;
        await reporter.write(result, outputPath, optionsObj);
        console.log(`Markdown 报告已保存到: ${outputPath}`);
      } else {
        const report = reporter.generate(result, optionsObj);
        console.log(report);
      }
    } else if (reportFormat === 'json') {
      const reporter = new JsonReporter();
      const optionsObj = { summaryOnly: options.summaryOnly };

      if (options.output) {
        const fs = await import('fs/promises');
        const outputPath = `${outputDir}/report-${timestamp}.json`;
        await reporter.write(result, outputPath, optionsObj);
        console.log(`JSON 报告已保存到: ${outputPath}`);
      } else {
        const report = reporter.generate(result, optionsObj);
        console.log(JSON.stringify(report, null, 2));
      }
    }
  });

// 比较命令
program
  .command('compare')
  .description('对比两个项目')
  .argument('<path1>', '第一个项目路径')
  .argument('<path2>', '第二个项目路径')
  .option('--config <path>', '配置文件路径')
  .action(async (path1, path2, options) => {
    console.log('比较项目:');
    console.log(`  ${path1}`);
    console.log(`  ${path2}`);

    const configPath = options.config || program.opts().config;
    let config = {};
    if (configPath) {
      try {
        config = await getConfig({ config: configPath });
        console.log(`已加载配置文件: ${configPath}`);
      } catch (error) {
        console.warn(`无法加载配置文件: ${error.message}`);
      }
    }

    // 使用全局选项
    const result1 = await analyzePath(path1, { lang: program.opts().lang, mode: program.opts().mode });
    const result2 = await analyzePath(path2, { lang: program.opts().lang, mode: program.opts().mode });

    const graph1 = mapToGraph(result1);
    const graph2 = mapToGraph(result2);

    console.log('');
    console.log('结果对比:');
    console.log(`  项目1 - 节点: ${graph1.nodes.length}, 连接: ${graph1.links.length}`);
    console.log(`  项目2 - 节点: ${graph2.nodes.length}, 连接: ${graph2.links.length}`);

    // 简单的差异分析
    const nodeDiff = Math.abs(graph1.nodes.length - graph2.nodes.length);
    const edgeDiff = Math.abs(graph1.links.length - graph2.links.length);
    console.log(`  差异 - 节点: ${nodeDiff}, 连接: ${edgeDiff}`);
  });

// API 命令 - 启动带分析功能的服务器
program
  .command('server')
  .description('启动 HTTP API 服务器')
  .option('--port <port>', '服务器端口', '3000')
  .option('--path <path>', '默认分析路径')
  .action(async (options) => {
    console.log('启动 API 服务器...');
    const server = createServer(parseInt(options.port, 10));

    // 保存服务器实例
    program.server = server;
  });

// 默认命令 - 如果没有指定命令，执行 analyze
program
  .argument('[path]', '要分析的项目路径')
  .action(async (path) => {
    // 如果没有指定命令，执行 analyze
    const options = {
      path: path || './',
      format: program.opts().format,
      mode: program.opts().mode,
      output: program.opts().output,
      config: program.opts().config,
    };

    // 加载配置
    let config = {};
    if (options.config) {
      try {
        config = await getConfig({ config: options.config });
        console.log(`已加载配置文件: ${options.config}`);
      } catch (error) {
        console.warn(`无法加载配置文件: ${error.message}`);
      }
    }

    if (program.opts().watch) {
      await startWatcher(options.path, options);
    } else {
      const result = await analyzePath(options.path, options);
      await outputResult(result, options.format, options.output, false, program.opts().pretty);
    }
  });

// 添加历史命令
addHistoryCommands(program);

// 处理 --config 但不带参数的情况（创建示例配置）
program
  .argument('[path]', '要分析的项目路径')
  .action(async (path) => {
    const configPath = program.opts().config;
    if (configPath && !program.args.length) {
      // 创建示例配置文件
      try {
        const fs = await import('fs/promises');
        const exampleConfig = createExampleConfig();
        await fs.writeFile(configPath, JSON.stringify(exampleConfig, null, 2));
        console.log(`示例配置文件已创建: ${configPath}`);
        console.log('请编辑该文件以自定义配置');
        process.exit(0);
      } catch (error) {
        console.error(`无法创建配置文件: ${error.message}`);
        process.exit(1);
      }
    }
  });

program.parse();

// 清理函数
process.on('SIGINT', async () => {
  if (program.server) {
    await closeServer(program.server);
  }
  process.exit(0);
});
