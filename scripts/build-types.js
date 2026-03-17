#!/usr/bin/env node

/**
 * Type Definition Builder for Code Complexity Physics Simulator
 * 构建 TypeScript 类型定义文件
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

/**
 * 构建类型定义文件
 */
async function buildTypes() {
  console.log('Building TypeScript type definitions...');

  // 读取源类型定义
  const typesPath = path.join(projectRoot, 'src', 'types.ts');
  const typesContent = await fs.readFile(typesPath, 'utf-8');

  // 简单验证：检查文件是否包含必要的类型定义
  const requiredTypes = [
    'DependencyGraphAnalyzer',
    'JavaScriptAnalyzer',
    'TypeScriptAnalyzer',
    'PythonAnalyzer',
    'PhysicsSimulator',
    'GraphMapper',
    'MarkdownReporter',
    'GraphMLFormatter',
    'CyclomaticComplexity',
    'MaintainabilityIndex',
    'HalsteadVolume',
    'LoCCalculator',
    'HistoryAnalyzer',
    'CommitInfo',
  ];

  const missingTypes = requiredTypes.filter(type => !typesContent.includes(type));
  if (missingTypes.length > 0) {
    console.warn('Warning: Some expected types are missing:', missingTypes);
  }

  // 复制类型定义到根目录（用于 npm 发布）
  const distTypesPath = path.join(projectRoot, 'types.ts');
  await fs.copyFile(typesPath, distTypesPath);

  // 创建 package.json 中的 types 字段
  const packageJsonPath = path.join(projectRoot, 'package.json');
  const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'));

  // 确保 types 字段存在
  if (!packageJson.types) {
    packageJson.types = 'types.ts';
    await fs.writeFile(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n');
  }

  console.log('Type definitions built successfully!');
  console.log('  Source:', typesPath);
  console.log('  Distribution:', distTypesPath);
  console.log('  Types field in package.json:', packageJson.types);

  return true;
}

// 运行构建
buildTypes().catch((error) => {
  console.error('Failed to build types:', error);
  process.exit(1);
});
