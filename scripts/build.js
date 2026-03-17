#!/usr/bin/env node
/**
 * Build script for Code Complexity Physics Simulator
 * 构建项目：复制资源、压缩代码、生成生产版本
 */

import { unlink, mkdir, copyFile, readdir, readFile, writeFile, cp } from 'fs/promises';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import { promisify } from 'util';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '..');

const asyncExec = promisify(exec);

/**
 * 复制public目录到dist
 */
async function copyPublicToDist() {
  console.log('Copying public directory to dist...');
  const distPublicDir = join(rootDir, 'dist', 'public');
  await mkdir(distPublicDir, { recursive: true });

  const publicDir = join(rootDir, 'public');
  const files = await readdir(publicDir, { recursive: true });

  for (const file of files) {
    const src = join(publicDir, file);
    const dest = join(distPublicDir, file);
    await copyFile(src, dest);
  }

  console.log('Public directory copied successfully.');
}

/**
 * 创建简单的构建版本（不压缩，用于快速构建）
 */
async function createBuild() {
  console.log('Creating build...');

  const appEntry = join(rootDir, 'src', 'index.js');
  const outputDir = join(rootDir, 'dist');

  await mkdir(outputDir, { recursive: true });

  // 复制 src 目录到 dist
  console.log('Copying src directory to dist...');
  await cp(join(rootDir, 'src'), join(outputDir, 'src'), { recursive: true });

  // 创建 package.json
  const pkg = {
    name: 'code-complexity-physics',
    version: '0.1.0',
    description: 'Code Complexity Physics Simulator - Production Build',
    main: 'src/index.js',
    type: 'module',
    scripts: {
      start: 'node src/index.js',
    },
    keywords: ['code-analysis', 'physics-simulation', 'visualization'],
    author: 'ChaosForge',
    license: 'MIT',
  };

  await writeFile(
    join(outputDir, 'package.json'),
    JSON.stringify(pkg, null, 2)
  );

  console.log('Build created successfully.');
}

/**
 * 清理旧的构建文件
 */
async function clean() {
  console.log('Cleaning build artifacts...');

  const distDir = join(rootDir, 'dist');

  try {
    await unlink(distDir);
  } catch (e) {
    // 如果 dist 不存在或不是文件，忽略
  }

  try {
    await readdir(distDir)
      .then(async (files) => {
        for (const file of files) {
          await unlink(join(distDir, file));
        }
      })
      .catch(() => {
        // 如果 dist 不存在，忽略
      });
  } catch (e) {
    // 如果 dist 不存在，忽略
  }

  console.log('Clean completed.');
}

/**
 * 验证构建
 */
async function verifyBuild() {
  console.log('Verifying build...');

  const distDir = join(rootDir, 'dist');

  const requiredFiles = ['package.json', 'src/index.js'];
  const missingFiles = [];

  for (const file of requiredFiles) {
    try {
      await readFile(join(distDir, file));
      console.log(`  [OK] ${file}`);
    } catch (e) {
      missingFiles.push(file);
      console.log(`  [MISSING] ${file}`);
    }
  }

  if (missingFiles.length > 0) {
    console.log(`\nWarning: Missing files: ${missingFiles.join(', ')}`);
    return false;
  }

  console.log('Build verification passed.');
  return true;
}

/**
 * 主构建流程
 */
async function main() {
  console.log('Code Complexity Physics Simulator - Build Script');
  console.log('==================================================\n');

  // 步骤 1: 清理
  await clean();

  // 步骤 2: 创建构建
  await createBuild();

  // 步骤 3: 复制 public 目录
  await copyPublicToDist();

  // 步骤 4: 验证
  const success = await verifyBuild();

  console.log('\n==================================================');
  if (success) {
    console.log('Build completed successfully!');
    console.log('Run: npm pack to create package');
  } else {
    console.log('Build completed with warnings.');
  }

  process.exit(success ? 0 : 1);
}

main().catch((err) => {
  console.error('Build failed:', err.message);
  process.exit(1);
});
