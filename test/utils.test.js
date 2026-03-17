import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getRelativePath, getBaseName } from '../src/utils/fs.js';

describe('fs utils', () => {
  describe('getRelativePath', () => {
    it('should return relative path from base directory', () => {
      const result = getRelativePath('/home/user/project/src/file.js', '/home/user/project');
      expect(result.split(/[\\/]/).join('/')).toBe('src/file.js');
    });

    it('should handle Windows-style paths', () => {
      const result = getRelativePath('C:\\Users\\project\\src\\file.js', 'C:\\Users\\project');
      expect(result.split(/[\\/]/).join('/')).toBe('src/file.js');
    });

    it('should return empty string when file is in base directory', () => {
      const result = getRelativePath('/home/user/project/file.js', '/home/user/project');
      expect(result.split(/[\\/]/).join('/')).toBe('file.js');
    });

    it('should work with same file and base', () => {
      const result = getRelativePath('/home/user/project', '/home/user/project');
      expect(result).toBe('');
    });
  });

  describe('getBaseName', () => {
    it('should extract filename without extension', () => {
      const result = getBaseName('/path/to/file.js');
      expect(result).toBe('file');
    });

    it('should handle paths with backslashes', () => {
      const result = getBaseName('C:\\Users\\project\\src\\file.ts');
      expect(result).toBe('file');
    });

    it('should handle files without extension', () => {
      const result = getBaseName('/path/to/README');
      expect(result).toBe('README');
    });

    it('should handle filename with multiple dots', () => {
      const result = getBaseName('/path/to/file.min.js');
      expect(result).toBe('file.min');
    });

    it('should handle empty path', () => {
      const result = getBaseName('');
      expect(result).toBe('');
    });
  });
});
