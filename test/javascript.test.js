import { describe, it, expect, beforeEach } from 'vitest';
import { JavaScriptAnalyzer } from '../src/analyzers/javascript.js';
import { getBaseName } from '../src/utils/fs.js';

const simpleCode = `
import { readFile } from 'fs';

export function add(a, b) {
  return a + b;
}

export class Calculator {
  constructor() {
    this.result = 0;
  }

  add(value) {
    this.result += value;
    return this;
  }

  multiply(value) {
    this.result *= value;
    return this;
  }
}

export const VERSION = '1.0.0';
`;

describe('JavaScriptAnalyzer', () => {
  let analyzer;

  beforeEach(() => {
    analyzer = new JavaScriptAnalyzer();
  });

  describe('analyzeFile', () => {
    it('should parse basic function declaration', () => {
      const result = analyzer.analyzeFile('test.js', simpleCode);

      expect(result.functions).toHaveLength(1);
      expect(result.functions[0].name).toBe('add');
      expect(result.functions[0].type).toBe('function');
    });

    it('should parse class declaration', () => {
      const result = analyzer.analyzeFile('test.js', simpleCode);

      expect(result.classes).toHaveLength(1);
      expect(result.classes[0].name).toBe('Calculator');
      expect(result.classes[0].type).toBe('class');
    });

    it('should extract imports', () => {
      const result = analyzer.analyzeFile('test.js', simpleCode);

      expect(result.imports).toHaveLength(1);
      expect(result.imports[0].source).toBe('fs');
    });

    it('should extract exports', () => {
      const result = analyzer.analyzeFile('test.js', simpleCode);

      expect(result.exports).toHaveLength(3);
      const exportNames = result.exports.map(e => e.exported?.[0]?.name).filter(Boolean);
      expect(exportNames).toContain('add');
      expect(exportNames).toContain('Calculator');
      expect(exportNames).toContain('VERSION');
    });

    it('should include file information', () => {
      const result = analyzer.analyzeFile('/path/to/file.js', simpleCode);

      expect(result.filePath).toBe('/path/to/file.js');
      const baseName = getBaseName(result.fileName);
      expect(baseName).toBe('file');
    });

    it('should track line numbers', () => {
      const result = analyzer.analyzeFile('test.js', simpleCode);

      const addFunc = result.functions.find(f => f.name === 'add');
      expect(addFunc.line).toBeGreaterThan(0);
    });

    it('should track parameter count', () => {
      const result = analyzer.analyzeFile('test.js', simpleCode);

      const addFunc = result.functions.find(f => f.name === 'add');
      expect(addFunc.parameters).toEqual(['a', 'b']);
    });

    it('should handle syntax error gracefully', () => {
      const analyzer = new JavaScriptAnalyzer();
      const result = analyzer.analyzeFile('error.js', 'function broken {');

      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toHaveProperty('message');
    });
  });

  describe('analyzeMultiple', () => {
    it('should analyze multiple files from fixture directory', async () => {
      const files = [
        'test/fixtures/minimal.js',
        'test/fixtures/simple-js.js'
      ];

      const result = await analyzer.analyze(files);

      expect(result.files).toHaveLength(2);
    });
  });

  describe('analyzeDirectory', () => {
    it('should scan directory for JS files', async () => {
      const result = await analyzer.analyzeDirectory('test/fixtures');

      expect(result.files).toBeInstanceOf(Array);
      expect(result.files.length).toBeGreaterThan(0);
    });
  });

  describe('symbol table', () => {
    it('should build symbol table for functions', () => {
      analyzer.analyzeFile('test.js', simpleCode);

      expect(analyzer.symbols).toHaveProperty('add');
      expect(analyzer.symbols.add[0].type).toBe('function');
    });

    it('should build symbol table for classes', () => {
      analyzer.analyzeFile('test.js', simpleCode);

      expect(analyzer.symbols).toHaveProperty('Calculator');
      expect(analyzer.symbols.Calculator[0].type).toBe('class');
    });
  });

  describe('dependencey graph', () => {
    it('should track dependencies', () => {
      analyzer.analyzeFile('test.js', simpleCode);

      expect(analyzer.dependencyGraph).toHaveProperty('test.js');
    });
  });
});
