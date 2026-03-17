import { describe, it, expect, beforeEach } from 'vitest';
import { GraphMapper, NodeType, EdgeType } from '../src/visualizers/physics/mapper.js';

describe('GraphMapper', () => {
  let mapper;

  beforeEach(() => {
    mapper = new GraphMapper();
  });

  describe('map', () => {
    it('should return nodes and links arrays', () => {
      const analysisResult = {
        files: []
      };
      const result = mapper.map(analysisResult);

      expect(result).toHaveProperty('nodes');
      expect(result).toHaveProperty('links');
      expect(result).toHaveProperty('metadata');
    });

    it('should handle empty analysis result', () => {
      const analysisResult = {
        files: []
      };
      const result = mapper.map(analysisResult);

      expect(result.nodes).toEqual([]);
      expect(result.links).toEqual([]);
    });

    it('should map file nodes', () => {
      const analysisResult = {
        files: [{
          fileName: 'test.js',
          baseName: 'test',
          path: '/path/to/test.js',
          ast: { lineCount: 100 },
          imports: [],
          exports: [],
          functions: [],
          classes: []
        }]
      };
      const result = mapper.map(analysisResult);

      expect(result.nodes).toHaveLength(1);
      expect(result.nodes[0].id).toBe('test.js');
      expect(result.nodes[0].type).toBe(NodeType.FILE);
    });

    it('should map class nodes', () => {
      const analysisResult = {
        files: [{
          fileName: 'test.js',
          classes: [{
            name: 'TestClass',
            line: 10,
            methods: [],
            extends: null
          }]
        }]
      };
      const result = mapper.map(analysisResult);

      const classNode = result.nodes.find(n => n.type === NodeType.CLASS);
      expect(classNode).toBeDefined();
      expect(classNode.label).toBe('TestClass');
    });

    it('should map function nodes', () => {
      const analysisResult = {
        files: [{
          fileName: 'test.js',
          functions: [{
            name: 'testFunc',
            line: 5,
            parameters: ['a', 'b'],
            lineCount: 10
          }]
        }]
      };
      const result = mapper.map(analysisResult);

      const funcNode = result.nodes.find(n => n.type === NodeType.FUNCTION);
      expect(funcNode).toBeDefined();
      expect(funcNode.label).toBe('testFunc');
    });

    it('should map import edges', () => {
      const analysisResult = {
        files: [{
          fileName: 'test.js',
          imports: [{
            source: './utils',
            line: 2
          }]
        }]
      };
      const result = mapper.map(analysisResult);

      const importEdge = result.links.find(l => l.type === EdgeType.IMPORTS);
      expect(importEdge).toBeDefined();
      expect(importEdge.source).toBe('test.js');
      expect(importEdge.target).toBe('./utils');
    });

    it('should calculate node size based on properties', () => {
      const analysisResult = {
        files: [{
          fileName: 'big.js',
          baseName: 'big',
          path: 'big.js',
          ast: { lineCount: 500 },
          imports: [],
          exports: [],
          functions: [],
          classes: []
        }]
      };
      const result = mapper.map(analysisResult);

      const node = result.nodes[0];
      expect(node.size).toBeGreaterThan(10);
    });

    it('should set correct colors for node types', () => {
      const analysisResult = {
        files: [{
          fileName: 'test.js',
          baseName: 'test',
          path: 'test.js',
          ast: { lineCount: 10 },
          imports: [],
          exports: [],
          functions: [],
          classes: [{ name: 'MyClass', line: 10, methods: [] }]
        }]
      };
      const result = mapper.map(analysisResult);

      const fileNode = result.nodes.find(n => n.type === NodeType.FILE);
      const classNode = result.nodes.find(n => n.type === NodeType.CLASS);

      expect(fileNode.color).toBeDefined();
      expect(classNode.color).toBeDefined();
      expect(fileNode.color).not.toBe(classNode.color);
    });
  });

  describe('graph with existing graph nodes', () => {
    it('should merge graph nodes with file results', () => {
      const analysisResult = {
        files: [],
        graph: {
          nodes: [{ id: 'external', label: 'External', type: 'module' }],
          links: [{ source: 'external', target: 'test.js' }]
        }
      };
      const result = mapper.map(analysisResult);

      const externalNode = result.nodes.find(n => n.id === 'external');
      expect(externalNode).toBeDefined();
    });
  });

  describe('getModuleGraph', () => {
    it('should filter to file, import, and dependency nodes', () => {
      const fullGraph = {
        nodes: [
          { id: 'file.js', type: NodeType.FILE },
          { id: 'class', type: NodeType.CLASS },
          { id: 'func', type: NodeType.FUNCTION },
          { id: 'import', type: NodeType.IMPORT }
        ],
        links: [
          { source: 'file.js', target: 'class', type: EdgeType.CONTAINS },
          { source: 'file.js', target: 'import', type: EdgeType.IMPORTS }
        ],
        metadata: {}
      };
      const result = mapper.getModuleGraph(fullGraph);

      expect(result.nodes).toHaveLength(2);
      expect(result.nodes.every(n => n.type === NodeType.FILE || n.type === NodeType.IMPORT || n.type === NodeType.DEPENDENCY)).toBe(true);
    });
  });

  describe('applyLayeredLayout', () => {
    it('should add layer property to nodes', () => {
      const graphData = {
        nodes: [
          { id: 'a' },
          { id: 'b' },
          { id: 'c' }
        ],
        links: [
          { source: 'a', target: 'b' },
          { source: 'b', target: 'c' }
        ],
        metadata: {}
      };
      const result = mapper.applyLayeredLayout(graphData);

      expect(result.nodes[0]).toHaveProperty('layer');
      expect(result.layerMap).toBeDefined();
    });
  });
});

describe('GraphMapper constants', () => {
  it('should export NodeType constants', () => {
    expect(NodeType.FILE).toBe('file');
    expect(NodeType.CLASS).toBe('class');
    expect(NodeType.FUNCTION).toBe('function');
  });

  it('should export EdgeType constants', () => {
    expect(EdgeType.IMPORTS).toBe('imports');
    expect(EdgeType.DEPENDENCY).toBe('dependency');
    expect(EdgeType.CONTAINS).toBe('contains');
  });
});
