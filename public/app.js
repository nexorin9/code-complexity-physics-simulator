// D3.js Web Visualization Core
// 将依赖图转换为 D3 forceSimulation 可视化
// 包含性能优化：节点采样、图聚类、聚合模式

import { PhysicsSimulator } from '../visualizers/physics/simulator.js';
import { GraphMapper, NodeSampler, GraphClustering, GraphAggregator, PerformancePipeline } from '../visualizers/physics/performance.js';

// DOM Elements
const svg = document.getElementById('svg-graph');
const nodesLayer = document.getElementById('nodes-layer');
const linksLayer = document.getElementById('links-layer');
const infoPanel = document.getElementById('info-panel');
const btnCloseInfo = document.getElementById('btn-close-info');
const btnPause = document.getElementById('btn-pause');
const btnRestart = document.getElementById('btn-restart');
const btnZoomFit = document.getElementById('btn-zoom-fit');
const chkShowLabels = document.getElementById('chk-show-labels');
const chkInteractive = document.getElementById('chk-interactive');
const chkCollision = document.getElementById('chk-collision');
const selectGranularity = document.getElementById('select-granularity');
const selectMode = document.getElementById('select-mode');
const selectAggregation = document.getElementById('select-aggregation');
const statNodes = document.getElementById('stat-nodes');
const statEdges = document.getElementById('stat-edges');
const statSimulation = document.getElementById('stat-simulation');
const statOriginal = document.getElementById('stat-original');
const modeIndicator = document.getElementById('mode-indicator');

// 确保 selectMode 和 selectAggregation 元素存在
if (!selectMode) {
  console.warn('select-mode element not found');
}
if (!selectAggregation) {
  console.warn('select-aggregation element not found');
}

// Visualization State
let simulation = null;
let nodes = [];
let links = [];
let originalNodes = []; // 保存原始节点用于模式切换
let originalLinks = [];
let selectedNode = null;
let isPaused = false;
let showLabels = true;
let interactive = true;
let currentZoom = 1;
let currentTransform = { x: 0, y: 0, k: 1 };

// Performance Optimization Pipeline
let performancePipeline = new PerformancePipeline();

// Color mapping based on node type
const NODE_COLORS = {
  file: '#3498db',
  class: '#9b59b6',
  function: '#e74c3c',
  import: '#2ecc71',
  dependency: '#95a5a6',
  variable: '#f1c40f',
  module: '#34495e',
};

// Node size based on type and complexity
function getNodeSize(node) {
  const baseSizes = {
    file: 16,
    class: 12,
    function: 10,
    import: 8,
    dependency: 6,
    variable: 8,
    module: 14,
  };
  const size = baseSizes[node.type] || 10;
  // Adjust based on complexity properties
  const complexityFactor = Math.min(
    (node.lineCount || 0) / 50 +
    (node.parameterCount || node.parameters?.length || 0) / 4 +
    (node.methodCount || 0) / 3 +
    (node.importCount || 0) / 5,
    8
  );
  return size + complexityFactor;
}

// Color picker based on node type
function getNodeColor(node) {
  return NODE_COLORS[node.type] || '#7f8c8d';
}

// Initialize the visualization
function initVisualization() {
  const width = svg.clientWidth;
  const height = svg.clientHeight;

  // Create D3 simulation
  simulation = d3.forceSimulation()
    .force('link', d3.forceLink().id(d => d.id).distance(100))
    .force('charge', d3.forceManyBody().strength(-300))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collide', d3.forceCollide().radius(d => getNodeSize(d) + 5));

  // Zoom behavior
  const zoom = d3.zoom()
    .scaleExtent([0.1, 4])
    .on('zoom', (event) => {
      currentZoom = event.transform.k;
      currentTransform = event.transform;
      svg.select('.graph-content').attr('transform', event.transform);
    });

  svg.call(zoom);

  // Fit to screen button
  btnZoomFit.addEventListener('click', () => {
    svg.call(zoom.transform, d3.zoomIdentity);
  });

  // Update functions
  const updateGraph = () => {
    if (!nodes.length) return;
    renderGraph();
  };

  // Event handlers
  btnPause.addEventListener('click', togglePause);
  btnRestart.addEventListener('click', restartSimulation);
  btnCloseInfo.addEventListener('click', closeInfoPanel);
  chkShowLabels.addEventListener('change', (e) => {
    showLabels = e.target.checked;
    updateLabelVisibility();
  });
  chkCollision.addEventListener('change', (e) => {
    if (simulation.force('collide')) {
      simulation.force('collide', d3.forceCollide().radius(d => getNodeSize(d) + (e.target.checked ? 5 : 0)));
    }
    simulation.alpha(0.3).restart();
  });
  selectMode.addEventListener('change', (e) => {
    updateMode(e.target.value);
  });
  selectAggregation.addEventListener('change', (e) => {
    updateAggregation(e.target.value);
  });

  // Drag behavior for interactive mode
  if (interactive) {
    dragNodes();
  }

  // Initial render
  updateGraph();

  return {
    setNodes,
    setLinks,
    renderGraph,
    togglePause,
    restartSimulation,
    hoverNode,
    selectNode,
    getNodeColor,
    getNodeSize,
  };
}

// Set nodes for visualization with performance optimization
function setNodes(newNodes, options = {}) {
  const { skipOptimization = false } = options;

  // 保存原始数据
  originalNodes = [...newNodes];
  originalLinks = [...links]; // 保存原始链接

  if (skipOptimization) {
    nodes = newNodes.map((node, index) => ({
      ...node,
      x: Math.random() * 800,
      y: Math.random() * 600,
      vx: 0,
      vy: 0,
    }));
  } else {
    // 应用性能优化管道
    const graphData = { nodes: newNodes, links };
    const optimized = performancePipeline.process(graphData);

    nodes = optimized.nodes.map((node, index) => ({
      ...node,
      x: Math.random() * 800,
      y: Math.random() * 600,
      vx: 0,
      vy: 0,
    }));

    // 如果链接被过滤，需要重新映射
    const nodeIds = new Set(nodes.map(n => n.id));
    links = optimized.links.filter(l => nodeIds.has(l.source) && nodeIds.has(l.target));
  }

  statNodes.textContent = nodes.length;
  statOriginal.textContent = originalNodes.length;
  modeIndicator.textContent = `模式: ${performancePipeline.aggregator.config.level}`;

  return this;
}

// Set links for visualization
function setLinks(newLinks) {
  links = newLinks;
  statEdges.textContent = links.length;

  // 更新原始链接
  if (originalLinks.length === 0) {
    originalLinks = [...newLinks];
  }
  return this;
}

// Update visualization mode
function updateMode(mode) {
  performancePipeline.setMode(mode);

  // 如果已有数据，重新应用优化
  if (originalNodes.length > 0) {
    setNodes(originalNodes, { skipOptimization: false });
  }
}

// Update aggregation mode
function updateAggregation(mode) {
  // 根据选择更新性能配置
  if (mode === 'none') {
    performancePipeline.sampler.config.enabled = false;
    performancePipeline.cluster.config.enabled = false;
  } else if (mode === 'sampling') {
    performancePipeline.sampler.config.enabled = true;
    performancePipeline.cluster.config.enabled = false;
    performancePipeline.sampler.setMaxNodes(50);
  } else if (mode === 'aggressive') {
    performancePipeline.sampler.config.enabled = true;
    performancePipeline.cluster.config.enabled = true;
    performancePipeline.cluster.config.maxClusterSize = 10;
    performancePipeline.sampler.setMaxNodes(30);
  } else {
    // performance mode (default)
    performancePipeline.sampler.config.enabled = true;
    performancePipeline.cluster.config.enabled = true;
    performancePipeline.sampler.setMaxNodes(100);
    performancePipeline.cluster.config.maxClusterSize = 20;
  }

  // 重新应用优化
  if (originalNodes.length > 0) {
    setNodes(originalNodes, { skipOptimization: false });
  }
}

// Toggle pause/resume
function togglePause() {
  isPaused = !isPaused;
  if (isPaused) {
    btnPause.textContent = '继续';
    btnPause.classList.add('btn-primary');
    simulation.alpha(0);
    statSimulation.textContent = '已暂停';
    statSimulation.style.color = '#e74c3c';
  } else {
    btnPause.textContent = '暂停';
    btnPause.classList.remove('btn-primary');
    simulation.alpha(1).restart();
    statSimulation.textContent = '运行中';
    statSimulation.style.color = '#2ecc71';
  }
}

// Restart simulation
function restartSimulation() {
  // Reset node positions
  nodes.forEach(node => {
    node.x = Math.random() * 800;
    node.y = Math.random() * 600;
    node.vx = 0;
    node.vy = 0;
  });
  simulation.alpha(1).restart();
  statSimulation.textContent = '重置中';
  setTimeout(() => {
    statSimulation.textContent = '运行中';
    statSimulation.style.color = '#2ecc71';
  }, 2000);
}

// Update label visibility
function updateLabelVisibility() {
  svg.selectAll('.node-label')
    .style('display', showLabels ? 'block' : 'none');
}

// Drag behavior for interactive mode
function dragNodes() {
  // 已在 renderGraph 中通过 d3.drag 实现
}

// Render the graph
function renderGraph() {
  if (!nodes.length) return;

  // Draw links (edges)
  const linkSelection = svg.select('#links-layer')
    .selectAll('line.link')
    .data(links, d => `${d.source}-${d.target}`);

  // Enter new links
  const linkEnter = linkSelection.enter()
    .append('line')
    .attr('class', 'link')
    .attr('stroke', d => {
      // Color links based on type
      if (d.type === 'contains') return '#5d4037';
      if (d.type === 'imports' || d.type === 'imports') return '#2ecc71';
      return '#95a5a6';
    })
    .attr('stroke-width', 1.5)
    .attr('opacity', 0.6);

  // Add hover effects for links
  linkEnter
    .on('mouseover', function(event, d) {
      // Highlight the link
      d3.select(this)
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 3)
        .attr('opacity', 1);

      // Get connected nodes and highlight them
      const sourceNode = nodes.find(n => n.id === d.source);
      const targetNode = nodes.find(n => n.id === d.target);

      if (sourceNode) {
        svg.select(`.node[data-id="${sourceNode.id}"] circle`)
          .attr('stroke', '#f1c40f')
          .attr('stroke-width', 3);
      }
      if (targetNode) {
        svg.select(`.node[data-id="${targetNode.id}"] circle`)
          .attr('stroke', '#f1c40f')
          .attr('stroke-width', 3);
      }

      // Show tooltip with link info
      showLinkTooltip(event, d);
    })
    .on('mouseout', function(event, d) {
      // Restore link style
      d3.select(this)
        .attr('stroke', getLinkColor(d))
        .attr('stroke-width', 1.5)
        .attr('opacity', 0.6);

      // Restore node styles
      const sourceNode = nodes.find(n => n.id === d.source);
      const targetNode = nodes.find(n => n.id === d.target);

      if (sourceNode) {
        svg.select(`.node[data-id="${sourceNode.id}"] circle`)
          .attr('stroke', '#fff')
          .attr('stroke-width', selectedNode?.id === sourceNode.id ? 3 : 2);
      }
      if (targetNode) {
        svg.select(`.node[data-id="${targetNode.id}"] circle`)
          .attr('stroke', '#fff')
          .attr('stroke-width', selectedNode?.id === targetNode.id ? 3 : 2);
      }

      hideLinkTooltip();
    });

  // Update existing links with hover handlers
  linkSelection
    .attr('stroke-opacity', 0.6)
    .on('mouseover', function(event, d) {
      d3.select(this)
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 3)
        .attr('opacity', 1);
    })
    .on('mouseout', function(event, d) {
      d3.select(this)
        .attr('stroke', getLinkColor(d))
        .attr('stroke-width', 1.5)
        .attr('opacity', 0.6);
    });

  // Exit old links
  linkSelection.exit().remove();

  // Draw nodes
  const nodeSelection = svg.select('#nodes-layer')
    .selectAll('g.node')
    .data(nodes, d => d.id);

  // Enter new nodes
  const nodeEnter = nodeSelection.enter()
    .append('g')
    .attr('class', d => `node node-${d.type || 'default'}`)
    .attr('data-id', d => d.id)
    .call(d3.drag()
      .on('start', (event, d) => {
        if (!interactive) return;
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        if (!interactive) return;
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!interactive) return;
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      }));

  // Add circle to nodes
  nodeEnter.append('circle')
    .attr('r', d => getNodeSize(d))
    .attr('fill', d => getNodeColor(d))
    .attr('stroke', '#fff')
    .attr('stroke-width', 2)
    .on('mouseover', function(event, d) {
      if (selectedNode?.id !== d.id) {
        d3.select(this).attr('stroke', '#f1c40f').attr('stroke-width', 3);
      }
      showTooltip(event, d);
    })
    .on('mouseout', function(event, d) {
      d3.select(this).attr('stroke', '#fff').attr('stroke-width', 2);
      hideTooltip();
    })
    .on('click', (event, d) => {
      selectNode(d);
    });

  // Add labels to nodes
  nodeEnter.append('text')
    .attr('class', 'node-label')
    .attr('text-anchor', 'middle')
    .attr('dy', d => getNodeSize(d) + 12)
    .text(d => d.label || d.id)
    .style('display', showLabels ? 'block' : 'none')
    .style('fill', '#e0e0e0')
    .style('font-size', '10px')
    .style('pointer-events', 'none');

  // Merge enter and update
  const nodeUpdate = nodeEnter.merge(nodeSelection);

  // Update existing nodes
  nodeUpdate
    .attr('class', d => `node node-${d.type || 'default'}`);

  // Remove old nodes
  nodeSelection.exit().remove();

  // Simulation tick handler
  simulation.on('tick', () => {
    // Update link positions
    svg.select('#links-layer')
      .selectAll('line.link')
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);

    // Update node positions
    svg.select('#nodes-layer')
      .selectAll('g.node')
      .attr('transform', d => `translate(${d.x},${d.y})`);
  });

  // Update simulation with new data
  simulation.nodes(nodes);
  simulation.force('link').links(links);
  simulation.alpha(1).restart();
}

// Create tooltip element
function createTooltip() {
  let tooltip = document.getElementById('node-tooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'node-tooltip';
    tooltip.className = 'tooltip';
    tooltip.style.position = 'absolute';
    tooltip.style.background = 'rgba(22, 33, 62, 0.95)';
    tooltip.style.border = '1px solid #2a2a4a';
    tooltip.style.borderRadius = '4px';
    tooltip.style.padding = '8px 12px';
    tooltip.style.fontSize = '12px';
    tooltip.style.color = '#e0e0e0';
    tooltip.style.pointerEvents = 'none';
    tooltip.style.zIndex = '1000';
    tooltip.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
    tooltip.style.transition = 'opacity 0.2s';
    document.body.appendChild(tooltip);
  }
  return tooltip;
}

// Show node tooltip on hover
function showTooltip(event, node) {
  const tooltip = createTooltip();
  const content = `
    <div style="font-weight:600;margin-bottom:4px;">${escapeHtml(node.label || node.id)}</div>
    <div style="color:#888;font-size:11px;margin-bottom:2px;">${node.type || 'unknown'}</div>
    ${node.complexity ? `<div style="color:#f1c40f;">复杂度: ${node.complexity}</div>` : ''}
    ${node.lineCount ? `<div style="color:#888;">行数: ${node.lineCount}</div>` : ''}
    ${node.methodCount ? `<div style="color:#888;">方法数: ${node.methodCount}</div>` : ''}
    ${node.dependencyCount ? `<div style="color:#888;">依赖数: ${node.dependencyCount}</div>` : ''}
  `;
  tooltip.innerHTML = content;

  // Position tooltip near cursor
  const x = event.pageX + 15;
  const y = event.pageY + 15;

  // Calculate position with viewport bounds
  const rect = tooltip.getBoundingClientRect();
  const tooltipWidth = rect.width || 150;
  const tooltipHeight = rect.height || 60;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  tooltip.style.left = (x + tooltipWidth > viewportWidth ? x - tooltipWidth - 15 : x) + 'px';
  tooltip.style.top = (y + tooltipHeight > viewportHeight ? y - tooltipHeight - 15 : y) + 'px';
  tooltip.style.opacity = '1';
}

// Hide tooltip
function hideTooltip() {
  const tooltip = document.getElementById('node-tooltip');
  if (tooltip) {
    tooltip.style.opacity = '0';
    setTimeout(() => {
      if (tooltip.parentNode) {
        tooltip.parentNode.removeChild(tooltip);
      }
    }, 200);
  }
}

// Get link color based on type
function getLinkColor(link) {
  if (link.type === 'contains') return '#5d4037';
  if (link.type === 'imports') return '#2ecc71';
  return '#95a5a6';
}

// Create link tooltip element
function createLinkTooltip() {
  let tooltip = document.getElementById('link-tooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'link-tooltip';
    tooltip.className = 'tooltip';
    tooltip.style.position = 'absolute';
    tooltip.style.background = 'rgba(22, 33, 62, 0.95)';
    tooltip.style.border = '1px solid #2a2a4a';
    tooltip.style.borderRadius = '4px';
    tooltip.style.padding = '8px 12px';
    tooltip.style.fontSize = '12px';
    tooltip.style.color = '#e0e0e0';
    tooltip.style.pointerEvents = 'none';
    tooltip.style.zIndex = '1000';
    tooltip.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
    tooltip.style.transition = 'opacity 0.2s';
    tooltip.style.whiteSpace = 'nowrap';
    document.body.appendChild(tooltip);
  }
  return tooltip;
}

// Show link tooltip on hover
function showLinkTooltip(event, link) {
  const tooltip = createLinkTooltip();
  const content = `
    <div style="font-weight:600;margin-bottom:4px;">连接</div>
    <div style="color:#888;font-size:11px;">${link.type || 'dependency'}</div>
  `;
  tooltip.innerHTML = content;

  // Position tooltip near cursor
  const x = event.pageX + 15;
  const y = event.pageY + 15;

  // Calculate position with viewport bounds
  const rect = tooltip.getBoundingClientRect();
  const tooltipWidth = rect.width || 100;
  const tooltipHeight = rect.height || 50;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  tooltip.style.left = (x + tooltipWidth > viewportWidth ? x - tooltipWidth - 15 : x) + 'px';
  tooltip.style.top = (y + tooltipHeight > viewportHeight ? y - tooltipHeight - 15 : y) + 'px';
  tooltip.style.opacity = '1';
}

// Hide link tooltip
function hideLinkTooltip() {
  const tooltip = document.getElementById('link-tooltip');
  if (tooltip) {
    tooltip.style.opacity = '0';
    setTimeout(() => {
      if (tooltip.parentNode) {
        tooltip.parentNode.removeChild(tooltip);
      }
    }, 200);
  }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Select a node
function selectNode(node) {
  selectedNode = node;

  // Highlight selected node
  svg.selectAll('circle')
    .attr('stroke', d => d.id === node.id ? '#f1c40f' : '#fff')
    .attr('stroke-width', d => d.id === node.id ? 3 : 2);

  // Update info panel
  updateInfoPanel(node);
  infoPanel.classList.add('active');
}

// Close info panel
function closeInfoPanel() {
  infoPanel.classList.remove('active');
  selectedNode = null;
  svg.selectAll('circle').attr('stroke-width', 2);
}

// Update info panel content
function updateInfoPanel(node) {
  document.getElementById('info-title').textContent = node.label || node.id;
  document.getElementById('info-id').textContent = node.id;
  document.getElementById('info-type').textContent = node.type || 'unknown';
  document.getElementById('info-complexity').textContent = node.complexity || '-';

  const fileDisplay = node.file || node.path || '-';
  document.getElementById('info-file').textContent = fileDisplay;

  const lineCount = node.lineCount || node.ast?.lineCount || '-';
  document.getElementById('info-linecount').textContent = lineCount;

  const dependencyCount = node.dependencyCount || node.importCount || '-';
  document.getElementById('info-dependencies').textContent = dependencyCount;
}

// Hover a node (for highlighting connections)
function hoverNode(nodeId) {
  if (!selectedNode) return;

  // Highlight related nodes and links
  svg.selectAll('.node-label').style('opacity', 0.3);
  svg.selectAll('line.link').style('opacity', 0.2);

  // Highlight selected and related
  svg.selectAll(`.node[data-id="${nodeId}"] text`)
    .style('opacity', 1);

  // Highlight connected links
  const connectedLinks = links.filter(
    l => l.source === nodeId || l.target === nodeId
  );

  svg.selectAll('line.link').filter(l => connectedLinks.includes(l))
    .style('opacity', 1)
    .style('stroke', '#f1c40f');
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const visualization = initVisualization();

  // Expose for external use
  window.codeComplexityVis = {
    loadGraph: (graphData) => {
      const mapper = new GraphMapper();
      const result = mapper.map(graphData);
      // 保存原始数据用于模式切换
      originalNodes = result.nodes;
      originalLinks = result.links;
      // 使用性能优化显示节点
      visualization.setNodes(result.nodes);
      visualization.setLinks(result.links);
      visualization.renderGraph();
    },
    pause: () => visualization.togglePause(),
    restart: () => visualization.restartSimulation(),
    // 切换模式
    setMode: (mode) => {
      updateMode(mode);
    },
    setAggregation: (mode) => {
      updateAggregation(mode);
    },
    // 重置为原始数据
    reset: () => {
      if (originalNodes.length > 0) {
        visualization.setNodes(originalNodes, { skipOptimization: true });
        visualization.setLinks(originalLinks);
        visualization.renderGraph();
      }
    },
  };

  // Hide loading indicator
  const loading = document.getElementById('loading');
  if (loading) {
    loading.style.display = 'none';
  }
});

// Export for module usage
export { initVisualization };
