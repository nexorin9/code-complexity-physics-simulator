// 文件系统工具函数
// 扫描目录、读取文件等

import { promises as fs } from 'fs';
import { join, extname, relative } from 'path';
import { glob } from 'glob';
import { profiler } from './profiler.js';

/**
 * 扫描目录中的文件
 * @param {string} dir - 要扫描的目录
 * @param {string[]} extensions - 要包含的文件扩展名
 * @returns {Promise<string[]>} 文件路径数组
 */
export async function scanFiles(dir, extensions = ['.js', '.ts', '.jsx', '.tsx']) {
  return await profiler.measureAsync('scan-files', async () => {
    const files = [];

    async function scan(currentDir) {
      try {
        const entries = await fs.opendir(currentDir);

        for await (const entry of entries) {
          const fullPath = join(currentDir, entry.name);

          if (entry.isDirectory() && !entry.name.startsWith('.')) {
            // 跳过 node_modules 和隐藏目录
            if (entry.name !== 'node_modules' && entry.name !== '.git') {
              await scan(fullPath);
            }
          } else if (entry.isFile()) {
            if (extensions.includes(extname(entry.name))) {
              files.push(fullPath);
            }
          }
        }
      } catch (error) {
        console.error(`扫描目录失败: ${currentDir}`, error.message);
      }
    }

    await scan(dir);
    return files;
  });
}

/**
 * 读取文件内容
 * @param {string} filePath - 文件路径
 * @returns {Promise<string>} 文件内容
 */
export async function readFile(filePath) {
  return await fs.readFile(filePath, 'utf-8');
}

/**
 * 写入文件
 * @param {string} filePath - 文件路径
 * @param {string} content - 写入内容
 */
export async function writeFile(filePath, content) {
  await fs.writeFile(filePath, content, 'utf-8');
}

/**
 * 检查文件或目录是否存在
 * @param {string} path - 路径
 * @returns {Promise<boolean>} 是否存在
 */
export async function exists(path) {
  try {
    await fs.access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * 创建目录（包括父目录）
 * @param {string} dir - 目录路径
 */
export async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

/**
 * 获取文件相对路径
 * @param {string} filePath - 文件路径
 * @param {string} baseDir - 基础目录
 * @returns {string} 相对路径
 */
export function getRelativePath(filePath, baseDir) {
  return relative(baseDir, filePath);
}

/**
 * 提取文件名（不含扩展名）
 * @param {string} filePath - 文件路径
 * @returns {string} 文件名
 */
export function getBaseName(filePath) {
  const name = filePath.split(/[\\/]/).pop() || '';
  return name.replace(extname(name), '');
}
