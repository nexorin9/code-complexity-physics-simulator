#!/usr/bin/env node
/**
 * Test script for Code Complexity Physics Simulator
 * 运行单元测试和集成测试
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '..');

const asyncExec = promisify(exec);

/**
 * 运行 vitest 测试
 */
async function runVitest() {
  console.log('Running vitest tests...');

  try {
    const { stdout, stderr } = await asyncExec('npx vitest run', {
      cwd: rootDir,
      stdio: 'pipe',
      env: {
        ...process.env,
        NODE_ENV: 'test',
      },
    });

    if (stdout) console.log(stdout);
    if (stderr) console.log(stderr);

    return true;
  } catch (error) {
    console.error('Vitest tests failed:', error.message);
    if (error.stdout) console.log(error.stdout);
    if (error.stderr) console.log(error.stderr);
    return false;
  }
}

/**
 * 运行所有测试
 */
async function runAllTests() {
  console.log('Code Complexity Physics Simulator - Test Script');
  console.log('=================================================\n');

  console.log('Test Configuration:');
  console.log(`  Root directory: ${rootDir}`);
  console.log(`  Test framework: Vitest`);
  console.log('');

  let allPassed = true;

  // 运行 vitest
  console.log('\n[1/1] Running unit tests...');
  const vitestPassed = await runVitest();

  if (!vitestPassed) {
    allPassed = false;
    console.log('\n  [FAILED] Unit tests failed');
  } else {
    console.log('\n  [PASSED] Unit tests passed');
  }

  console.log('\n=================================================');
  if (allPassed) {
    console.log('All tests passed!');
  } else {
    console.log('Some tests failed. Please fix the issues above.');
  }

  console.log('=================================================\n');

  process.exit(allPassed ? 0 : 1);
}

/**
 * 运行单个测试文件
 */
async function runSingleTest(testFile) {
  console.log(`Running test: ${testFile}`);

  try {
    const { stdout, stderr } = await asyncExec(`npx vitest run ${testFile}`, {
      cwd: rootDir,
      stdio: 'pipe',
    });

    if (stdout) console.log(stdout);
    if (stderr) console.log(stderr);

    return true;
  } catch (error) {
    console.error('Test failed:', error.message);
    return false;
  }
}

/**
 * 显示帮助信息
 */
function showHelp() {
  console.log(`
Code Complexity Physics Simulator - Test Script
================================================

Usage: node scripts/test.js [options] [test-file]

Options:
  --coverage          Generate coverage report
  --watch             Watch files for changes
  --help              Show this help message

Examples:
  node scripts/test.js              # Run all tests
  node scripts/test.js test/unit    # Run tests in directory
  node scripts/test.js --coverage   # Run with coverage
`);
}

/**
 * 解析命令行参数
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    coverage: false,
    watch: false,
    testFile: '',
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      showHelp();
      process.exit(0);
    } else if (arg === '--coverage') {
      options.coverage = true;
    } else if (arg === '--watch' || arg === '-w') {
      options.watch = true;
    } else if (!arg.startsWith('--')) {
      options.testFile = arg;
    }
  }

  return options;
}

/**
 * 主函数
 */
async function main() {
  const options = parseArgs();

  if (options.testFile) {
    const passed = await runSingleTest(options.testFile);
    process.exit(passed ? 0 : 1);
  } else {
    await runAllTests();
  }
}

main().catch((err) => {
  console.error('Test script failed:', err.message);
  process.exit(1);
});
