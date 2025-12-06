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
  try {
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
      
      figma.notify('Created new shape with mesh gradient!');
    } else {
      // Apply to selected nodes
      let appliedCount = 0;
      for (const node of selection) {
        if ('fills' in node) {
          await applyMeshGradientToNode(node as any, gradientData);
          appliedCount++;
        }
      }
      
      if (appliedCount === 0) {
        figma.notify('No compatible nodes selected. Please select shapes that can have fills.', { error: true });
      } else {
        figma.notify(`Mesh gradient applied to ${appliedCount} node${appliedCount > 1 ? 's' : ''}!`);
      }
    }
  } catch (error) {
    console.error('Error in createMeshGradient:', error);
    figma.notify('Error creating mesh gradient: ' + error.message, { error: true });
  }
}

async function applyMeshGradientToNode(node: any, gradientData: GradientData) {
  try {
    let imageBytes: Uint8Array;
    
    // Check if we have actual PNG data from the UI
    if (gradientData.imageData && gradientData.imageData.length > 0) {
      // Use the PNG data directly from the UI
      imageBytes = gradientData.imageData;
      console.log('Using PNG data from UI, size:', imageBytes.length);
    } else {
      // Fallback: generate gradient from color data
      console.log('Generating gradient from color data');
      imageBytes = generateGradientImage(gradientData);
    }
    
    // Create an image from the image data
    const image = figma.createImage(imageBytes);
    
    // Create an image fill
    const imageFill = {
      type: 'IMAGE' as const,
      scaleMode: 'FILL' as const,
      imageHash: image.hash,
    };
    
    // Apply the fill to the node
    if ('fills' in node) {
      node.fills = [imageFill];
    }
    
    console.log('Mesh gradient applied successfully to node:', node.name);
  } catch (error) {
    console.error('Error applying mesh gradient:', error);
    figma.notify('Error applying mesh gradient: ' + error.message, { error: true });
    throw error;
  }
}

// Generate a proper image file that Figma can understand
function generateGradientImage(gradientData: GradientData): Uint8Array {
  const { width, height, baseColor, colors } = gradientData;
  
  // Create RGB pixel data (3 bytes per pixel)
  const pixelData = new Uint8Array(width * height * 3);
  
  // Initialize all pixels with base color
  for (let i = 0; i < pixelData.length; i += 3) {
    pixelData[i] = Math.round(baseColor.r * 255);     // R
    pixelData[i + 1] = Math.round(baseColor.g * 255); // G
    pixelData[i + 2] = Math.round(baseColor.b * 255); // B
  }

  // Apply each gradient color point
  for (const colorPoint of colors) {
    const centerX = (colorPoint.x / 100) * width;
    const centerY = (colorPoint.y / 100) * height;
    const radius = (colorPoint.radius / 100) * Math.min(width, height) * 2;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
        
        let influence = 0;
        if (distance < radius) {
          influence = Math.pow(1 - (distance / radius), 2);
        }
        
        if (influence > 0.01) {
          const pixelIndex = (y * width + x) * 3;
          
          const blend = influence * colorPoint.color.a * 0.3;
          
          const currentR = pixelData[pixelIndex] / 255;
          const currentG = pixelData[pixelIndex + 1] / 255;
          const currentB = pixelData[pixelIndex + 2] / 255;
          
          const newR = Math.min(1, currentR + colorPoint.color.r * blend);
          const newG = Math.min(1, currentG + colorPoint.color.g * blend);
          const newB = Math.min(1, currentB + colorPoint.color.b * blend);
          
          pixelData[pixelIndex] = Math.round(newR * 255);
          pixelData[pixelIndex + 1] = Math.round(newG * 255);
          pixelData[pixelIndex + 2] = Math.round(newB * 255);
        }
      }
    }
  }

  // Create a proper PNG file
  return createPNGFromPixelData(pixelData, width, height);
}

// Create a proper PNG file from RGB pixel data
function createPNGFromPixelData(pixelData: Uint8Array, width: number, height: number): Uint8Array {
  // PNG signature
  const signature = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  
  // Prepare image data with filter bytes
  const scanlineLength = width * 3 + 1; // 3 bytes per pixel + 1 filter byte
  const rawData = new Uint8Array(height * scanlineLength);
  
  for (let y = 0; y < height; y++) {
    const scanlineStart = y * scanlineLength;
    rawData[scanlineStart] = 0; // Filter type 0 (None)
    
    for (let x = 0; x < width; x++) {
      const srcIndex = (y * width + x) * 3;
      const dstIndex = scanlineStart + 1 + x * 3;
      rawData[dstIndex] = pixelData[srcIndex];     // R
      rawData[dstIndex + 1] = pixelData[srcIndex + 1]; // G
      rawData[dstIndex + 2] = pixelData[srcIndex + 2]; // B
    }
  }
  
  // Compress the data (simple deflate with no compression)
  const compressedData = deflateData(rawData);
  
  // Create IHDR chunk
  const ihdrData = new Uint8Array(13);
  const ihdrView = new DataView(ihdrData.buffer);
  ihdrView.setUint32(0, width);   // Width
  ihdrView.setUint32(4, height);  // Height
  ihdrData[8] = 8;   // Bit depth
  ihdrData[9] = 2;   // Color type (RGB)
  ihdrData[10] = 0;  // Compression
  ihdrData[11] = 0;  // Filter
  ihdrData[12] = 0;  // Interlace
  
  const ihdrChunk = createPNGChunk('IHDR', ihdrData);
  const idatChunk = createPNGChunk('IDAT', compressedData);
  const iendChunk = createPNGChunk('IEND', new Uint8Array(0));
  
  // Combine all parts
  const totalSize = signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length;
  const png = new Uint8Array(totalSize);
  
  let offset = 0;
  png.set(signature, offset); offset += signature.length;
  png.set(ihdrChunk, offset); offset += ihdrChunk.length;
  png.set(idatChunk, offset); offset += idatChunk.length;
  png.set(iendChunk, offset);
  
  return png;
}

function createPNGChunk(type: string, data: Uint8Array): Uint8Array {
  // Convert string to bytes manually (TextEncoder might not be available)
  const typeBytes = new Uint8Array(4);
  for (let i = 0; i < 4; i++) {
    typeBytes[i] = type.charCodeAt(i);
  }
  
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  
  // Length (4 bytes)
  view.setUint32(0, data.length);
  
  // Type (4 bytes)
  chunk.set(typeBytes, 4);
  
  // Data
  chunk.set(data, 8);
  
  // CRC (4 bytes)
  const crcData = new Uint8Array(4 + data.length);
  crcData.set(typeBytes, 0);
  crcData.set(data, 4);
  const crc = calculateCRC32(crcData);
  view.setUint32(8 + data.length, crc);
  
  return chunk;
}

function deflateData(data: Uint8Array): Uint8Array {
  // Simple deflate with no compression (fastest method)
  const blocks = Math.ceil(data.length / 65535);
  let compressedSize = 2; // Initial header
  
  for (let i = 0; i < blocks; i++) {
    const blockStart = i * 65535;
    const blockEnd = Math.min(blockStart + 65535, data.length);
    const blockSize = blockEnd - blockStart;
    compressedSize += 5 + blockSize; // 5 bytes header + data
  }
  
  compressedSize += 4; // Adler-32 checksum
  
  const compressed = new Uint8Array(compressedSize);
  const view = new DataView(compressed.buffer);
  
  // Deflate header
  compressed[0] = 0x78; // CMF
  compressed[1] = 0x01; // FLG
  
  let offset = 2;
  
  // Write uncompressed blocks
  for (let i = 0; i < blocks; i++) {
    const blockStart = i * 65535;
    const blockEnd = Math.min(blockStart + 65535, data.length);
    const blockSize = blockEnd - blockStart;
    const isLast = (i === blocks - 1) ? 1 : 0;
    
    // Block header
    compressed[offset] = isLast; // BFINAL and BTYPE
    view.setUint16(offset + 1, blockSize, true); // LEN
    view.setUint16(offset + 3, ~blockSize & 0xFFFF, true); // NLEN
    offset += 5;
    
    // Block data
    compressed.set(data.subarray(blockStart, blockEnd), offset);
    offset += blockSize;
  }
  
  // Adler-32 checksum
  const adler = calculateAdler32(data);
  view.setUint32(offset, adler);
  
  return compressed;
}

function calculateCRC32(data: Uint8Array): number {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0xEDB88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function calculateAdler32(data: Uint8Array): number {
  let a = 1, b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % 65521;
    b = (b + a) % 65521;
  }
  return (b << 16) | a;
}

// Initialize plugin
figma.ui.postMessage({ type: 'plugin-ready' });