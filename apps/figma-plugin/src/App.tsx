import React, { useState, useRef, useEffect } from 'react';
import MeshGradient, { NoiseType } from 'mesh-gradient';
import chroma from 'chroma-js';
import './App.css';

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

  // Dragging state for position thumbs
  const [dragging, setDragging] = useState<number | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const canvasParentRef = useRef<HTMLDivElement>(null);

  // Convert colors to the format expected by mesh-gradient
  const meshGradientColors = colors.map(color => ({
    color: chroma.hsl(color.color.h, color.color.s / 100, color.color.l / 100).hex(),
    x: color.x,
    y: color.y,
    radius: color.radius
  }));

  // Dragging handlers for position thumbs
  const startDragging = (index: number, event: React.MouseEvent) => {
    event.preventDefault();
    setDragging(index);
    setDragStart({ x: event.clientX, y: event.clientY });
  };

  const stopDragging = () => {
    setDragging(null);
    setDragStart(null);
  };

  const handleGradientDrag = (event: React.MouseEvent) => {
    if (dragging === null || dragStart === null) return;

    const container = canvasParentRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    setColors((prevColors) =>
      prevColors.map((color, index) =>
        index === dragging
          ? {
              ...color,
              x: Math.min(100, Math.max(0, x)),
              y: Math.min(100, Math.max(0, y)),
            }
          : color
      )
    );

    setDragStart({ x: event.clientX, y: event.clientY });
  };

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
    
    // Convert HSL colors to RGB values for Figma using chroma
    const rgbColors = colors.map(c => {
      const rgb = chroma.hsl(c.color.h, c.color.s / 100, c.color.l / 100).alpha(c.color.a).rgba();
      
      return {
        color: { r: rgb[0] / 255, g: rgb[1] / 255, b: rgb[2] / 255, a: rgb[3] },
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
        <div 
          ref={canvasParentRef} 
          className="mesh-gradient-container"
          onMouseMove={handleGradientDrag}
          onMouseUp={stopDragging}
          onMouseLeave={stopDragging}
        >
          <MeshGradient
            baseColor={baseColor}
            noiseType={NoiseType.PERLIN}
            noise={96}
            noiseIntensity={2}
            colors={meshGradientColors}
            animate={false}
            style={{ width: "100%", height: "200px" }}
          />
          {colors.map((color, index) => (
            <div
              key={color.id}
              className="mesh-gradient-position-thumb"
              style={{
                backgroundColor: chroma.hsl(color.color.h, color.color.s / 100, color.color.l / 100).alpha(color.color.a).css(),
                left: `${color.x}%`,
                top: `${color.y}%`,
              }}
              onMouseDown={(e) => {
                startDragging(index, e);
              }}
            />
          ))}
        </div>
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