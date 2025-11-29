import React, { useState, useRef, useEffect } from 'react';
import MeshGradient, { NoiseType } from 'mesh-gradient';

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

export function App() {
  console.log('App component rendering...');
  
  const [baseColor, setBaseColor] = useState('rgb(255, 255, 255)');
  const [colors, setColors] = useState<Color[]>([
    { id: "color-1", color: {h:0, s:100, l:50, a:1}, x: 0, y: 0, radius: 10 },
    { id: "color-2", color: {h:240, s:100, l:50, a:1}, x: 80, y: 20, radius: 10 },
    { id: "color-3", color: {h:120, s:100, l:50, a:1}, x: 50, y: 50, radius: 10 },
  ]);

  // Convert HSL colors to RGB format for the mesh gradient component
  const hslToRgb = (h: number, s: number, l: number) => {
    h /= 360;
    s /= 100;
    l /= 100;
    
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    
    const r = Math.round(hue2rgb(p, q, h + 1/3) * 255);
    const g = Math.round(hue2rgb(p, q, h) * 255);
    const b = Math.round(hue2rgb(p, q, h - 1/3) * 255);
    
    return `rgb(${r}, ${g}, ${b})`;
  };

  // Convert colors to the format expected by mesh-gradient
  const meshGradientColors = colors.map(color => ({
    color: hslToRgb(color.color.h, color.color.s, color.color.l),
    x: color.x,
    y: color.y,
    radius: color.radius
  }));

  const setRandomColors = () => {
    console.log('Setting random colors...');
    const newColors = colors.map(color => ({
      ...color,
      color: { ...color.color, h: Math.random() * 360 }
    }));
    setColors(newColors);
  };

  const applyGradient = () => {
    console.log('Applying gradient...');
    
    // Convert HSL colors to RGB values for Figma
    const rgbColors = colors.map(c => {
      const h = c.color.h / 360;
      const s = c.color.s / 100;
      const l = c.color.l / 100;
      
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
      };

      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      
      const r = Math.round(hue2rgb(p, q, h + 1/3) * 255) / 255;
      const g = Math.round(hue2rgb(p, q, h) * 255) / 255;
      const b = Math.round(hue2rgb(p, q, h - 1/3) * 255) / 255;
      
      return {
        color: { r, g, b, a: c.color.a },
        x: c.x,
        y: c.y,
        radius: c.radius
      };
    });

    parent.postMessage({
      pluginMessage: {
        type: 'create-mesh-gradient',
        gradientData: {
          baseColor: { r: 1, g: 1, b: 1, a: 1 },
          colors: rgbColors,
          imageData: new Uint8Array(),
          width: 256,
          height: 256
        }
      }
    }, '*');
  };

  console.log('App component about to return JSX');

  return (
    <div style={{ 
      padding: '12px', 
      background: 'var(--figma-color-bg)', 
      color: 'var(--figma-color-text)',
      height: '100vh',
      overflow: 'auto'
    }}>
      <div style={{ marginBottom: '12px' }}>
        <h2 style={{ margin: '0 0 12px 0', fontSize: '14px' }}>Mesh Gradient Plugin</h2>
        <MeshGradient
            baseColor={baseColor}
            noiseType={NoiseType.PERLIN}
            noise={96}
            noiseIntensity={2}
            colors={meshGradientColors}
            animate={false}
            style={{ width: "100%", height: "200px" }}
          />
      </div>

      <div style={{ marginBottom: '12px' }}>
        <button 
          onClick={setRandomColors}
          style={{
            background: 'var(--figma-color-bg-secondary)',
            color: 'var(--figma-color-text)',
            border: '1px solid var(--figma-color-border)',
            borderRadius: '4px',
            padding: '6px 12px',
            fontSize: '11px',
            cursor: 'pointer',
            marginRight: '8px',
            width: '48%'
          }}
        >
          Randomize
        </button>
        <button 
          onClick={applyGradient}
          style={{
            background: 'var(--figma-color-bg-brand)',
            color: 'var(--figma-color-text-onbrand)',
            border: 'none',
            borderRadius: '4px',
            padding: '6px 12px',
            fontSize: '11px',
            cursor: 'pointer',
            width: '48%'
          }}
        >
          Apply
        </button>
      </div>

      <div style={{ fontSize: '11px', marginBottom: '8px', fontWeight: 500 }}>
        Colors ({colors.length})
      </div>

      <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
        {colors.map((color, index) => (
          <div key={color.id} style={{ 
            display: 'flex', 
            alignItems: 'center', 
            marginBottom: '6px',
            padding: '6px',
            background: 'var(--figma-color-bg-secondary)',
            borderRadius: '4px'
          }}>
            <div
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '3px',
                background: `hsl(${color.color.h}, ${color.color.s}%, ${color.color.l}%)`,
                border: '1px solid var(--figma-color-border)',
                cursor: 'pointer',
                marginRight: '8px'
              }}
            />
            <div style={{ flex: 1, fontSize: '10px' }}>
              x: {Math.round(color.x)}, y: {Math.round(color.y)}, r: {Math.round(color.radius)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}