// Code Complexity Physics Simulator - TypeScript 类型定义
// 此文件为所有主要模块提供类型定义
// @ts-nocheck

// =================== 配置类型 ===================

/** 默认配置 */
export interface DefaultConfig {
  includePatterns: string[];
  excludePatterns: string[];
  complexityWeights: ComplexityWeights;
  forces: PhysicsForces;
  analyzer: AnalyzerConfig;
  visualization: VisualizationConfig;
  report: ReportConfig;
}

/** 复杂度权重配置 */
export interface ComplexityWeights {
  cyclomatic: number;
  halstead: number;
  loc: number;
  commentRatio: number;
}

/** 物理力场配置 */
export interface PhysicsForces {
  charge: number;
  linkDistance: number;
  collision: number;
  gravity: number;
  linkStrength: number;
}

/** 分析器配置 */
export interface AnalyzerConfig {
  analyzeDependencies: boolean;
  calculateComplexity: boolean;
  maxFiles: number;
}

/** 可视化配置 */
export interface VisualizationConfig {
  nodeBaseSize: number;
  nodeSizeScale: number;
  theme: string;
}

/** 报告配置 */
export interface ReportConfig {
  includeDetails: boolean;
  highComplexityThreshold: number;
}

// =================== 分析器类型 ===================

/** 分析器基类 */
export abstract class DependencyGraphAnalyzer {
  name: string;
  dependencies: any[];
  nodes: any[];
  edges: any[];

  constructor();

  analyze(paths: string | string[]): Promise<any>;
  getGraph(): { nodes: any[]; links: any[]; metadata: { analyzer: string; nodeCount: number; edgeCount: number } };
  addNode(node: any): void;
  addEdge(edge: any): void;
}

/** 分析器选项 */
export interface AnalyzerOptions {
  baseDir?: string;
}

// =================== AST 类型 ===================

/** AST 函数信息 */
export interface ASTFunction {
  type: 'function';
  name: string;
  line: number;
  file: string;
  parameters: string[];
  bodyLength: number;
  isAsync: boolean;
  isGenerator: boolean;
  isArrow: boolean;
  lineCount?: number;
}

/** AST 类信息 */
export interface ASTClass {
  type: 'class';
  name: string;
  line: number;
  file: string;
  extends: string | null;
  methods: ASTMethod[];
}

/** AST 方法信息 */
export interface ASTMethod {
  name: string;
  type: string;
  static: boolean;
  line: number;
}

/** AST 导入信息 */
export interface ASTImport {
  type: 'import';
  source: string;
  specifiers: ASTSpecifier[];
  line: number;
  file: string;
}

/** AST 导出信息 */
export interface ASTExport {
  type: 'export';
  line: number;
  file: string;
  exported: ASTExported[];
}

/** AST 指定符 */
export interface ASTSpecifier {
  type: string;
  imported?: string | null;
  local?: string | null;
}

/** AST 导出项 */
export interface ASTExported {
  type: 'function' | 'class' | 'variable' | 're-export' | 'all';
  name?: string;
  local?: string | null;
  exported?: string | null;
}

/** AST 文件分析结果 */
export interface FileAnalysisResult {
  filePath: string;
  fileName: string;
  functions: ASTFunction[];
  classes: ASTClass[];
  imports: ASTImport[];
  exports: ASTExport[];
  errors: any[];
  ast: ASTStats;
}

/** AST 统计信息 */
export interface ASTStats {
  lineCount: number;
  tokenCount: number;
  functionCount: number;
  classCount: number;
}

// =================== 图数据类型 ===================

/** 节点类型常量 */
export enum NodeType {
  FILE = 'file',
  CLASS = 'class',
  FUNCTION = 'function',
  MODULE = 'module',
  IMPORT = 'import',
  DEPENDENCY = 'dependency',
  VARIABLE = 'variable',
}

/** 边类型常量 */
export enum EdgeType {
  IMPORTS = 'imports',
  DEPENDENCY = 'dependency',
  CONTAINS = 'contains',
}

/** 基础节点接口 */
export interface BaseNode {
  id: string;
  label: string;
  type: NodeType | string;
  size?: number;
  color?: string;
  [key: string]: any;
}

/** 基础边接口 */
export interface BaseEdge {
  source: string;
  target: string;
  type: EdgeType | string;
  strength?: number;
  [key: string]: any;
}

/** 物理模拟节点 */
export interface PhysicsNode extends BaseNode {
  x?: number;
  y?: number;
  fixed?: boolean;
  vx?: number;
  vy?: number;
  charge?: number;
}

/** 物理模拟边 */
export interface PhysicsEdge extends BaseEdge {
  length?: number;
  value?: number;
}

/** 图数据 */
export interface GraphData {
  nodes: PhysicsNode[];
  links: PhysicsEdge[];
  metadata: {
    nodeCount: number;
    edgeCount: number;
    analyzer: string;
  };
}

// =================== 复杂度指标类型 ===================

/** Cyclomatic Complexity 分析结果 */
export interface CyclomaticComplexityResult {
  complexity: number;
  decisionPoints: Record<string, number>;
}

/** Maintainability Index 结果 */
export interface MaintainabilityIndexResult {
  index: number;
  rating: 'very-high' | 'high' | 'medium' | 'low' | 'very-low';
}

/** Halstead Volume 结果 */
export interface HalsteadVolumeResult {
  uniqueOperators: number;
  uniqueOperands: number;
  totalOperators: number;
  totalOperands: number;
  volume: number;
  difficulty: number;
  effort: number;
  errors: number;
  level: number;
}

/** LOC 统计 */
export interface LOCResult {
  total: number;
  code: number;
  empty: number;
  comments: number;
  commentRatio: number;
}

/** 综合复杂度分数 */
export interface ComplexityScore {
  score: number;
 cyclomatic: CyclomaticComplexityResult;
  halstead: HalsteadVolumeResult;
  MaintainabilityIndex: number;
}

// =================== 报告器类型 ===================

/** 报告器选项 */
export interface ReporterOptions {
  summaryOnly?: boolean;
  maxFiles?: number;
  maxFunctions?: number;
}

/** Markdown 报告器 */
export class MarkdownReporter {
  constructor();
  generate(result: any, options?: ReporterOptions): string;
  write(result: any, outputPath: string, options?: ReporterOptions): Promise<string>;
}

/** JSON 报告器 */
export class JsonReporter {
  constructor();
  generate(result: any, options?: ReporterOptions): object;
  write(result: any, outputPath: string, options?: ReporterOptions): Promise<string>;
}

// =================== 格式化器类型 ===================

/** GraphML 格式化器 */
export class GraphMLFormatter {
  generate(graphData: GraphData): string;
  exportGraphML(graphData: GraphData): string;
}

/** CSV 格式化器 */
export class CSVFormatter {
  generate(graphData: GraphData): { nodesCSV: string; edgesCSV: string };
}

/** JSON-LD 格式化器 */
export class JSONLDFormatter {
  generateFormatted(graphData: GraphData): string;
}

// =================== 物理模拟器类型 ===================

/** 物理模拟器选项 */
export interface SimulatorOptions {
  width?: number;
  height?: number;
  charge?: number;
  linkDistance?: number;
  gravity?: number;
  collideRadius?: number;
}

/** 物理模拟器 */
export class PhysicsSimulator {
  constructor(options?: SimulatorOptions);

  width: number;
  height: number;
  charge: number;
  linkDistance: number;
  gravity: number;
  collideRadius: number;

  setNodes(nodes: PhysicsNode[]): this;
  setLinks(links: PhysicsEdge[]): this;
  configurePhysics(params: Partial<PhysicsForces>): this;
  initSimulation(): this;
  stop(): this;
  restart(): this;
  reset(): this;
  getState(): {
    nodes: PhysicsNode[];
    links: PhysicsEdge[];
    height: number;
    width: number;
    charge: number;
    linkDistance: number;
    gravity: number;
  };
  fixed(node: string | PhysicsNode, x: number, y: number): this;
  unfixed(node: string | PhysicsNode): this;
  applyForce(node: string | PhysicsNode, fx: number, fy: number): this;
  forceX(x: number, strength: number): this;
  forceY(y: number, strength: number): this;
  forceCollide(radius: number): this;
  forceLink(links: PhysicsEdge[], distance: number, strength: number): this;
  forceCharge(strength: number): this;
  onTick(callback: (nodes: PhysicsNode[], links: PhysicsEdge[]) => void): this;
  run(ticks?: number): Promise<void>;
}

// =================== 图映射器类型 ===================

/** 图映射器选项 */
export interface MapperOptions {
  baseDir?: string;
}

/** 图映射器 */
export class GraphMapper {
  constructor(options?: MapperOptions);

  baseDir: string;

  map(analysisResult: any): GraphData;
  getModuleGraph(graphData: GraphData): GraphData;
  applyLayeredLayout(graphData: GraphData): { nodes: any[]; links: any[]; layerMap: any; metadata: any };
}

// =================== CLI 类型 ===================

/** CLI 选项 */
export interface CLIOptions {
  path?: string;
  output?: string;
  format?: 'json' | 'text' | 'graphml' | 'csv' | 'jsonld';
  lang?: 'js' | 'ts' | 'py' | 'auto';
  mode?: 'full' | 'fast' | 'visual';
  report?: boolean;
  summaryOnly?: boolean;
  config?: string;
  watch?: boolean;
  profiling?: boolean;
  pretty?: boolean;
}

/** 分析结果 */
export interface AnalysisResult {
  files: FileAnalysisResult[];
  graph: { nodes: any[]; links: any[] };
  functions: ASTFunction[];
  classes: ASTClass[];
  imports: ASTImport[];
  exports: ASTExport[];
  symbols: Record<string, any[]>;
  dependencyGraph: Record<string, any>;
  metadata: {
    analyzer: string;
    timestamp: string;
    durationMs: number;
    fileCount: number;
    profiling?: object;
  };
}

// =================== 历史分析器类型 ===================

/** Commit 信息 */
export class CommitInfo {
  hash: string;
  subject: string;
  date: string;
  author: string;

  constructor(hash: string, subject: string, date: string, author: string);
  static fromGitLogLine(line: string): CommitInfo | null;
}

/** 历史分析器 */
export class HistoryAnalyzer {
  constructor(options?: AnalyzerOptions);

  baseDir: string;
  analyzer: any;

  getCommitHistory(limit?: number): Promise<CommitInfo[]>;
  analyzeFileVersion(filePath: string, commit1: string, commit2: string): Promise<any>;
  analyzeComplexityTrend(commits: string[], filePath: string): Promise<any>;
  analyzeProjectAtCommit(commit: string): Promise<any>;
  compareCommits(commit1: string, commit2: string): Promise<any>;
  generateTrendReport(filePath: string, commitCount?: number): Promise<any>;
}

// =================== 服务器类型 ===================

/** Express 服务器 */
export interface Server {
  createApp(options?: any): any;
  createServer(port?: number): any;
  closeServer(server: any): Promise<void>;
}

// =================== 导出的工具函数类型 ===================

/** 扫描文件 */
export declare function scanFiles(dir: string, extensions?: string[]): Promise<string[]>;
/** 读取文件 */
export declare function readFile(filePath: string): Promise<string>;
/** 写入文件 */
export declare function writeFile(filePath: string, content: string): Promise<void>;
/** 检查文件存在 */
export declare function exists(path: string): Promise<boolean>;
/** 确保目录存在 */
export declare function ensureDir(dir: string): Promise<void>;
/** 获取相对路径 */
export declare function getRelativePath(filePath: string, baseDir: string): string;
/** 获取文件基础名 */
export declare function getBaseName(filePath: string): string;

// =================== 主模块导出 ===================

/** 加载配置 */
export declare function loadConfig(cliConfig?: object): Promise<DefaultConfig>;
/** 保存配置 */
export declare function saveConfig(configPath: string, config: any): Promise<void>;
/** 创建示例配置 */
export declare function createExampleConfig(): DefaultConfig;
/** 加载配置文件 */
export declare function loadConfigFile(configPath: string): Promise<any | null>;
/** 合并配置 */
export declare function mergeConfig(base: any, override?: any): any;
/** 从环境变量加载配置 */
export declare function loadEnvConfig(): any;

// =================== 分析器类 ===================

export class JavaScriptAnalyzer extends DependencyGraphAnalyzer {
  constructor(options?: AnalyzerOptions);
  analyzeFile(filePath: string, content: string): Promise<FileAnalysisResult>;
  analyze(filePaths: string | string[]): Promise<any>;
  analyzeDirectory(dir: string): Promise<any>;
}

export class TypeScriptAnalyzer extends DependencyGraphAnalyzer {
  constructor(options?: AnalyzerOptions);
  analyzeFile(filePath: string, content: string): Promise<FileAnalysisResult>;
  analyze(filePaths: string | string[]): Promise<any>;
}

export class PythonAnalyzer extends DependencyGraphAnalyzer {
  constructor(options?: AnalyzerOptions);
  analyzeFile(filePath: string, content: string): Promise<FileAnalysisResult>;
  analyze(filePaths: string | string[]): Promise<any>;
  analyzeDirectory(dir: string): Promise<any>;
}

export class SimpleGraphAnalyzer extends DependencyGraphAnalyzer {
  constructor(options?: AnalyzerOptions);
  analyze(paths: string | string[]): Promise<any>;
}

// =================== 复杂度计算器 ===================

export class CyclomaticComplexity {
  static calculate(codeOrAst: string | any): number;
}

export class MaintainabilityIndex {
  static calculate(stats: {
    loc?: number;
    functionCount?: number;
    classCount?: number;
    cyclomaticComplexity?: number;
    parameterCount?: number;
  }): number;
  static getRating(mi: number): string;
}

export class HalsteadVolume {
  static calculate(code: string): HalsteadVolumeResult;
}

export class LoCCalculator {
  static calculate(code: string): LOCResult;
}

export class ComplexityAnalyzer {
  constructor();
  analyzeFile(filePath: string, code: string): any;
  analyzeMultiple(filePaths: string[], codes: string[]): any[];
}
