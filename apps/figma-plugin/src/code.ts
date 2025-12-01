// This file handles the main plugin logic and communicates with Figma's API

figma.showUI(__html__, { 
  width: 250, 
  height: 600,
  themeColors: true 
});

// Message handler for UI communication
figma.ui.onmessage = (msg: any) => {
  console.log('Message received from UI:', msg);
  
  if (msg.type === 'ui-ready') {
    figma.notify('UI loaded successfully!');
    figma.ui.postMessage({
      type: 'plugin-ready',
      message: 'Main thread is ready'
    });
  } else if (msg.type === 'create-mesh-gradient') {
    createMeshGradient(msg.gradientData);
  } else if (msg.type === 'get-selection') {
    // Send current selection info to UI
    const selection = figma.currentPage.selection;
    figma.ui.postMessage({
      type: 'selection-changed',
      selection: selection.map((node: any) => ({
        id: node.id,
        name: node.name,
        type: node.type,
        fills: 'fills' in node ? node.fills : []
      }))
    });
  }
};

// Listen for selection changes
figma.on('selectionchange', () => {
  const selection = figma.currentPage.selection;
  figma.ui.postMessage({
    type: 'selection-changed',
    selection: selection.map((node: any) => ({
      id: node.id,
      name: node.name,
      type: node.type,
      fills: 'fills' in node ? node.fills : []
    }))
  });
});

interface GradientData {
  baseColor: { r: number; g: number; b: number; a: number };
  colors: Array<{
    color: { r: number; g: number; b: number; a: number };
    x: number;
    y: number;
    radius: number;
  }>;
  imageData: Uint8Array;
  width: number;
  height: number;
}

async function createMeshGradient(gradientData: GradientData) {
  const selection = figma.currentPage.selection;
  
  if (selection.length === 0) {
    // Create a new rectangle if nothing is selected
    const rect = figma.createRectangle();
    rect.x = figma.viewport.center.x - 150;
    rect.y = figma.viewport.center.y - 150;
    rect.resize(300, 300);
    rect.name = "Mesh Gradient";
    
    await applyMeshGradientToNode(rect, gradientData);
    
    figma.currentPage.appendChild(rect);
    figma.currentPage.selection = [rect];
    figma.viewport.scrollAndZoomIntoView([rect]);
  } else {
    // Apply to selected nodes
    for (const node of selection) {
      if ('fills' in node) {
        await applyMeshGradientToNode(node as any, gradientData);
      }
    }
  }
}

async function applyMeshGradientToNode(node: any, gradientData: GradientData) {
  // Create an image from the generated gradient
  const image = figma.createImage(gradientData.imageData);
  
  // Create an image fill
  const imageFill = {
    type: 'IMAGE',
    scaleMode: 'FILL',
    imageHash: image.hash,
  };
  
  // Apply the fill to the node
  if ('fills' in node) {
    node.fills = [imageFill];
  }
}

// Initialize plugin
figma.ui.postMessage({ type: 'plugin-ready' });