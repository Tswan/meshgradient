import React, { useState, useRef, useEffect } from 'react';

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
  
  const [colors, setColors] = useState<Color[]>([
    { id: "color-1", color: {h:0, s:100, l:50, a:1}, x: 0, y: 0, radius: 10 },
    { id: "color-2", color: {h:240, s:100, l:50, a:1}, x: 80, y: 20, radius: 10 },
    { id: "color-3", color: {h:120, s:100, l:50, a:1}, x: 50, y: 50, radius: 10 },
  ]);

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
    parent.postMessage({
      pluginMessage: {
        type: 'create-mesh-gradient',
        gradientData: {
          baseColor: { r: 255, g: 255, b: 255, a: 1 },
          colors: colors.map(c => ({
            color: { r: 255, g: 0, b: 0, a: 1 },
            x: c.x,
            y: c.y,
            radius: c.radius
          })),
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
        <div style={{
          width: '100%',
          height: '200px',
          background: 'linear-gradient(45deg, #ff0000, #0000ff)',
          border: '1px solid var(--figma-color-border)',
          borderRadius: '4px',
          marginBottom: '12px'
        }} />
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