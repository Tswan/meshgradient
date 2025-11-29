// Plain JavaScript implementation of the mesh gradient UI (no external dependencies)
console.log('=== UI.TSX STARTING ===');

interface ColorHslValue {
  h: number;
  s: number;
  l: number;
  a: number;
}

interface Color {
  id: string;
  color: ColorHslValue;
  x: number;
  y: number;
  radius: number;
}

class MeshGradientUI {
  private colors: Color[] = [
    { id: "color-1", color: {h:0, s:100, l:50, a:1}, x: 0, y: 0, radius: 10 },
    { id: "color-2", color: {h:240, s:100, l:50, a:1}, x: 80, y: 20, radius: 10 },
    { id: "color-3", color: {h:120, s:100, l:50, a:1}, x: 50, y: 50, radius: 10 },
  ];

  constructor() {
    console.log('MeshGradientUI constructor');
    this.init();
  }

  private init() {
    console.log('Initializing mesh gradient UI...');
    const root = document.getElementById('root');
    if (root) {
      this.render(root);
      console.log('UI rendered successfully');
    } else {
      console.error('Root element not found!');
    }
  }

  private render(container: HTMLElement) {
    container.innerHTML = `
      <div style="
        padding: 12px; 
        background: var(--figma-color-bg); 
        color: var(--figma-color-text);
        height: 100vh;
        overflow: auto;
      ">
        <div style="margin-bottom: 12px;">
          <h2 style="margin: 0 0 12px 0; font-size: 14px;">Mesh Gradient Plugin</h2>
          <div id="gradient-preview" style="
            width: 100%;
            height: 200px;
            background: linear-gradient(45deg, #ff0000, #0000ff);
            border: 1px solid var(--figma-color-border);
            border-radius: 4px;
            margin-bottom: 12px;
          "></div>
        </div>

        <div style="margin-bottom: 12px;">
          <button id="randomize-btn" style="
            background: var(--figma-color-bg-secondary);
            color: var(--figma-color-text);
            border: 1px solid var(--figma-color-border);
            border-radius: 4px;
            padding: 6px 12px;
            font-size: 11px;
            cursor: pointer;
            margin-right: 8px;
            width: 48%;
          ">
            Randomize
          </button>
          <button id="apply-btn" style="
            background: var(--figma-color-bg-brand);
            color: var(--figma-color-text-onbrand);
            border: none;
            border-radius: 4px;
            padding: 6px 12px;
            font-size: 11px;
            cursor: pointer;
            width: 48%;
          ">
            Apply
          </button>
        </div>

        <div style="font-size: 11px; margin-bottom: 8px; font-weight: 500;">
          Colors (${this.colors.length})
        </div>

        <div id="colors-list" style="max-height: 200px; overflow-y: auto;">
          ${this.renderColorsList()}
        </div>
      </div>
    `;

    // Add event listeners
    this.attachEventListeners();

    // Notify Figma that UI is ready
    this.notifyFigmaReady();
  }

  private renderColorsList(): string {
    return this.colors.map((color, index) => `
      <div style="
        display: flex; 
        align-items: center; 
        margin-bottom: 6px;
        padding: 6px;
        background: var(--figma-color-bg-secondary);
        border-radius: 4px;
      ">
        <div style="
          width: 20px;
          height: 20px;
          border-radius: 3px;
          background: hsl(${color.color.h}, ${color.color.s}%, ${color.color.l}%);
          border: 1px solid var(--figma-color-border);
          cursor: pointer;
          margin-right: 8px;
        "></div>
        <div style="flex: 1; font-size: 10px;">
          x: ${Math.round(color.x)}, y: ${Math.round(color.y)}, r: ${Math.round(color.radius)}
        </div>
      </div>
    `).join('');
  }

  private attachEventListeners() {
    const randomizeBtn = document.getElementById('randomize-btn');
    const applyBtn = document.getElementById('apply-btn');

    if (randomizeBtn) {
      randomizeBtn.addEventListener('click', () => this.setRandomColors());
    }

    if (applyBtn) {
      applyBtn.addEventListener('click', () => this.applyGradient());
    }
  }

  private setRandomColors() {
    console.log('Setting random colors...');
    this.colors = this.colors.map(color => ({
      ...color,
      color: { ...color.color, h: Math.random() * 360 }
    }));
    this.updateColorsDisplay();
    this.updateGradientPreview();
  }

  private updateColorsDisplay() {
    const colorsList = document.getElementById('colors-list');
    if (colorsList) {
      colorsList.innerHTML = this.renderColorsList();
    }
  }

  private updateGradientPreview() {
    const preview = document.getElementById('gradient-preview');
    if (preview) {
      const gradientStops = this.colors.map(c => 
        `hsl(${c.color.h}, ${c.color.s}%, ${c.color.l}%)`
      ).join(', ');
      preview.style.background = `linear-gradient(45deg, ${gradientStops})`;
    }
  }

  private applyGradient() {
    console.log('Applying gradient...');
    try {
      parent.postMessage({
        pluginMessage: {
          type: 'create-mesh-gradient',
          gradientData: {
            baseColor: { r: 255, g: 255, b: 255, a: 1 },
            colors: this.colors.map(c => ({
              color: { 
                r: 255, 
                g: 0, 
                b: 0, 
                a: 1 
              },
              x: c.x,
              y: c.y,
              radius: c.radius
            })),
            imageData: new Uint8Array([]),
            width: 256,
            height: 256
          }
        }
      }, '*');
    } catch (error) {
      console.error('Error sending gradient data:', error);
    }
  }

  private notifyFigmaReady() {
    try {
      parent.postMessage({
        pluginMessage: {
          type: 'ui-ready',
          message: 'Mesh Gradient UI loaded and ready'
        }
      }, '*');
    } catch (error) {
      console.error('Error sending ready message:', error);
    }
  }
}

// Initialize the UI when DOM is ready
function initializeMeshGradientUI() {
  try {
    new MeshGradientUI();
  } catch (error) {
    console.error('Error initializing UI:', error);
  }
}

// Multiple initialization strategies
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeMeshGradientUI);
} else {
  initializeMeshGradientUI();
}

// Fallback
setTimeout(initializeMeshGradientUI, 100);