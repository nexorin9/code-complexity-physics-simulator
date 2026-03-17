import { describe, it, expect } from 'vitest';
import { DependencyGraphAnalyzer } from '../src/analyzers/dependency-graph.js';

describe('DependencyGraphAnalyzer', () => {
  describe('constructor', () => {
    it('should initialize with default properties', () => {
      const analyzer = new DependencyGraphAnalyzer();

      expect(analyzer.name).toBe('base-analyzer');
      expect(analyzer.dependencies).toEqual([]);
      expect(analyzer.nodes).toEqual([]);
      expect(analyzer.edges).toEqual([]);
    });
  });

  describe('getGraph', () => {
    it('should return a graph object with nodes, links and metadata', () => {
      const analyzer = new DependencyGraphAnalyzer();
      const graph = analyzer.getGraph();

      expect(graph).toHaveProperty('nodes');
      expect(graph).toHaveProperty('links');
      expect(graph).toHaveProperty('metadata');
      expect(graph.metadata).toHaveProperty('analyzer');
      expect(graph.metadata).toHaveProperty('nodeCount');
      expect(graph.metadata).toHaveProperty('edgeCount');
    });

    it('should have correct initial metadata', () => {
      const analyzer = new DependencyGraphAnalyzer();
      const graph = analyzer.getGraph();

      expect(graph.metadata.analyzer).toBe('base-analyzer');
      expect(graph.metadata.nodeCount).toBe(0);
      expect(graph.metadata.edgeCount).toBe(0);
    });
  });

  describe('addNode', () => {
    it('should add a node to the nodes array', () => {
      const analyzer = new DependencyGraphAnalyzer();

      analyzer.addNode({ id: 'test', label: 'Test Node' });

      expect(analyzer.nodes).toHaveLength(1);
      expect(analyzer.nodes[0]).toEqual({ id: 'test', label: 'Test Node' });
    });

    it('should allow multiple nodes', () => {
      const analyzer = new DependencyGraphAnalyzer();

      analyzer.addNode({ id: 'node1' });
      analyzer.addNode({ id: 'node2' });
      analyzer.addNode({ id: 'node3' });

      expect(analyzer.nodes).toHaveLength(3);
    });
  });

  describe('addEdge', () => {
    it('should add an edge to the edges array', () => {
      const analyzer = new DependencyGraphAnalyzer();

      analyzer.addEdge({ source: 'a', target: 'b' });

      expect(analyzer.edges).toHaveLength(1);
      expect(analyzer.edges[0]).toEqual({ source: 'a', target: 'b' });
    });

    it('should allow multiple edges', () => {
      const analyzer = new DependencyGraphAnalyzer();

      analyzer.addEdge({ source: 'a', target: 'b' });
      analyzer.addEdge({ source: 'b', target: 'c' });

      expect(analyzer.edges).toHaveLength(2);
    });
  });

  describe('getGraph with added nodes/edges', () => {
    it('should reflect added nodes and edges in metadata', () => {
      const analyzer = new DependencyGraphAnalyzer();

      analyzer.addNode({ id: 'n1' });
      analyzer.addNode({ id: 'n2' });
      analyzer.addEdge({ source: 'n1', target: 'n2' });

      const graph = analyzer.getGraph();

      expect(graph.metadata.nodeCount).toBe(2);
      expect(graph.metadata.edgeCount).toBe(1);
    });
  });
});
