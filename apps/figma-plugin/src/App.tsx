import React, { useState, useRef, useEffect } from 'react';
import MeshGradient, { NoiseType } from 'mesh-gradient';
import chroma from 'chroma-js';
import { DragDropContext, Droppable, Draggable, DropResult, DroppableProvided, DraggableProvided, DraggableStateSnapshot } from '@hello-pangea/dnd';
import ColorPicker from './ColorPicker';
import { generateAnalogousColors, generateAnalogousColor, getRandomInt, lerp, clamp, map } from './utils';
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
  const [colors, setColors] = useState<Color[]>([
    { id: "color-1", color: {h:0, s:100, l:50, a:1}, x: 0, y: 0, radius: 10 },
    { id: "color-2", color: {h:240, s:100, l:50, a:1}, x: 80, y: 20, radius: 10 },
    { id: "color-3", color: {h:120, s:100, l:50, a:1}, x: 50, y: 50, radius: 10 },
  ]);

  // Dragging state for position thumbs
  const [dragging, setDragging] = useState<number | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const canvasParentRef = useRef<HTMLDivElement>(null);
  const justSelectedThumb = useRef(false);
  const didDragThumb = useRef(false);

  // Color management state
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    colorId: string | null;
  }>({
    visible: false,
    x: 0,
    y: 0,
    colorId: null,
  });

  const [dragKey, setDragKey] = useState(0); // State to force re-render
  const [selectedColorIndex, setSelectedColorIndex] = useState<string | null>(null);
  const [baseColor, setBaseColor] = useState<ColorHslValue>({h:0, s:100, l:100, a:1});
  const [selectedThumbIndex, setSelectedThumbIndex] = useState<number | null>(null);
  const [noiseIntensity, setNoiseIntensity] = useState<number>(96);
  const noiseSliderRef = useRef<HTMLDivElement | null>(null);
  const [noiseThumbPosition, setNoiseThumbPosition] = useState(10);
  const [draggingRadius, setDraggingRadius] = useState<boolean>(false);
  const [radiusHandleAngle, setRadiusHandleAngle] = useState<number>(0); // radians

  // Calculate initial angle for radius handle; only redirect toward center
  // if the handle at the current angle would land outside the gradient bounds
  const calcInitialHandleAngle = (thumbX: number, thumbY: number, radius: number) => {
    const currentAngle = radiusHandleAngle;
    const ringRadiusX = radius * 8 / 2; // half of width in %
    const ringRadiusY = radius * 8 / 2;
    const handleX = thumbX + ringRadiusX * Math.cos(currentAngle);
    const handleY = thumbY + ringRadiusY * Math.sin(currentAngle);

    if (handleX < 0 || handleX > 100 || handleY < 0 || handleY > 100) {
      return Math.atan2(50 - thumbY, 50 - thumbX);
    }
    return currentAngle;
  };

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
    setTimeout(() => {
      setDraggingRadius(false);
    },100)
  };

  // Click on gradient background to reposition selected thumb
  const handleGradientClick = (event: React.MouseEvent) => {
    if (selectedThumbIndex === null) return;
    // Ignore if we just finished dragging
    if (dragging !== null) return;
    if (draggingRadius) return;
    
    const container = canvasParentRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    setColors((prevColors) =>
      prevColors.map((color, index) =>
        index === selectedThumbIndex
          ? { ...color, x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) }
          : color
      )
    );
  };

  // Handle radius drag on the ring handle
  const handleRadiusDrag = (event: React.MouseEvent) => {
    if (!draggingRadius || selectedThumbIndex === null) return;

    const container = canvasParentRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const color = colors[selectedThumbIndex];
    const centerX = (color.x / 100) * rect.width;
    const centerY = (color.y / 100) * rect.height;
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    // Update handle angle to follow mouse around the ring
    const angle = Math.atan2(mouseY - centerY, mouseX - centerX);
    setRadiusHandleAngle(angle);

    const distPx = Math.sqrt((mouseX - centerX) ** 2 + (mouseY - centerY) ** 2) / 4;
    const radiusPercent = Math.min(100, Math.max(1, (distPx / rect.width) * 100));

    setColors((prevColors) =>
      prevColors.map((c, i) =>
        i === selectedThumbIndex ? { ...c, radius: Math.round(radiusPercent) } : c
      )
    );
  };

  const handleGradientDrag = (event: React.MouseEvent) => {
    // Handle radius ring dragging
    if (draggingRadius) {
      handleRadiusDrag(event);
      return;
    }

    if (dragging === null || dragStart === null) return;

    didDragThumb.current = true;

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
    const randomBaseColor = { h:Math.floor(Math.random() * 360), s: 80, l: 50, a: 1 }; // Generate random vibrant base color
    const relatedColors = generateAnalogousColors(randomBaseColor, getRandomInt(3, 10)); // Generate 3-10 analogous colors
    const relatedColorsWithIds = relatedColors.map((c,i) => {
        return {
            id: `color-${Date.now()}-${i}`,
            color: { h: c.color.h, s: c.color.s, l: c.color.l, a: c.color.a },
            x: c.x,
            y: c.y,
            radius: c.radius
        }
    });
    setBaseColor(randomBaseColor);
    setColors(relatedColorsWithIds);
  };

  // Add color function
  const addColor = () => {
    const newColor = generateAnalogousColor({h:220, s:100, l:50, a:1}); // Base color can be customized
    setColors((prevColors) => [
      ...prevColors,
      {
        id: `color-${Date.now()}`, // Generate a unique ID using timestamp
        color: newColor.color,
        x: newColor.x,
        y: newColor.y,
        radius: newColor.radius,
      },
    ]);
  };

  // Function to handle drag end
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const reorderedColors = [...colors];
    const [movedItem] = reorderedColors.splice(result.source.index, 1);
    reorderedColors.splice(result.destination.index, 0, movedItem);
    setColors(reorderedColors);
  };

  const handleCloseColorPicker = () => {
    setSelectedColorIndex(null);
    setDragKey((prevKey) => prevKey + 1); // Update key to force re-render
  };

  // Handle right-click (context menu)
  const handleRightClick = (
    event: React.MouseEvent<HTMLDivElement>,
    colorId: string
  ) => {
    event.preventDefault();
    setContextMenu({
      visible: true,
      x: event.clientX,
      y: event.clientY,
      colorId,
    });
  };

  // Handle color duplication
  const duplicateColor = () => {
    setColors((prevColors) => {
      const colorToDuplicate = prevColors.find((color) => color.id === contextMenu.colorId);

      if (!colorToDuplicate) return prevColors; // Prevent errors if the color isn't found

      return [
        ...prevColors,
        {
          ...colorToDuplicate, // Copy all properties
          id: `color-${Date.now()}`, // Generate a new unique ID
        },
      ];
    });

    setContextMenu({ visible: false, x: 0, y: 0, colorId: null });
  };

  // Handle color removal
  const removeColor = () => {
    if (contextMenu.colorId) {
      setColors(colors.filter((color) => color.id !== contextMenu.colorId));
    }
    setContextMenu({ visible: false, x: 0, y: 0, colorId: null });
  };

  // Handle all color removal
  const removeAllColors = () => {
    setColors([]);
    setContextMenu({ visible: false, x: 0, y: 0, colorId: null });
  };

  // Close context menu on outside click
  const closeContextMenu = () => {
    setContextMenu({ visible: false, x: 0, y: 0, colorId: null });
  };

  const handleColorChange = (index: string, newColor: ColorHslValue) => {
    if(index === 'base-color') {
      setBaseColor({h:newColor.h, s:newColor.s, l:newColor.l, a:newColor.a});
      return;
    }

    setColors((prevColors) =>
      prevColors.map((color) =>
        color.id === index ? { ...color, color: {h:newColor.h, s:newColor.s, l:newColor.l, a:newColor.a} } : color
      )
    );
  };

  const handleColorEditing = (colorId: string) => {
    setSelectedColorIndex(colorId);
  };

  // Icon components
  const closeIcon = (
    <div title="Close" className="color-input-close" onClick={handleCloseColorPicker}>
      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">
        <path fill="transparent" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 2 2 8m0-6 6 6"></path>
      </svg>
    </div>
  );

  const renderCloseIcon = (colorId: string) => {
    return selectedColorIndex === colorId ? closeIcon : null;
  };

  const renderColorTabHandle = (colorId: string) => {
    const handleIcon = (
      <div title="Drag to reorder or remove" className="color-input-handle">
        <svg xmlns="http://www.w3.org/2000/svg" width="8" height="12">
          <g transform="translate(1 1)">
            <path d="M 1 0 C 1.552 0 2 0.448 2 1 C 2 1.552 1.552 2 1 2 C 0.448 2 0 1.552 0 1 C 0 0.448 0.448 0 1 0 Z" fill="currentColor"></path>
            <path d="M 5 0 C 5.552 0 6 0.448 6 1 C 6 1.552 5.552 2 5 2 C 4.448 2 4 1.552 4 1 C 4 0.448 4.448 0 5 0 Z" fill="currentColor"></path>
            <path d="M 1 4 C 1.552 4 2 4.448 2 5 C 2 5.552 1.552 6 1 6 C 0.448 6 0 5.552 0 5 C 0 4.448 0.448 4 1 4 Z" fill="currentColor"></path>
            <path d="M 5 4 C 5.552 4 6 4.448 6 5 C 6 5.552 5.552 6 5 6 C 4.448 6 4 5.552 4 5 C 4 4.448 4.448 4 5 4 Z" fill="currentColor"></path>
            <path d="M 1 8 C 1.552 8 2 8.448 2 9 C 2 9.552 1.552 10 1 10 C 0.448 10 0 9.552 0 9 C 0 8.448 0.448 8 1 8 Z" fill="currentColor"></path>
            <path d="M 5 8 C 5.552 8 6 8.448 6 9 C 6 9.552 5.552 10 5 10 C 4.448 10 4 9.552 4 9 C 4 8.448 4.448 8 5 8 Z" fill="currentColor"></path>
          </g>
        </svg>
      </div>
    )

    return selectedColorIndex === colorId ? closeIcon : handleIcon;
  };

  const selectedColor = colors.find((color) => color.id === selectedColorIndex);

  const applyGradient = async () => {
    console.log('Applying gradient...');
    
    try {
      // Create a temporary canvas to render the mesh gradient
      const canvas = document.createElement('canvas');
      const size = 512; // High resolution for better quality
      canvas.width = size;
      canvas.height = size;
      
      // Create a temporary container for the MeshGradient component
      const tempContainer = document.createElement('div');
      tempContainer.style.width = `${size}px`;
      tempContainer.style.height = `${size}px`;
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '-9999px';
      document.body.appendChild(tempContainer);
      
      // Create the MeshGradient component programmatically
      const { createRoot } = await import('react-dom/client');
      const React = await import('react');
      const meshGradientModule = await import('mesh-gradient');
      const chroma = await import('chroma-js');
      
      const MeshGradientComponent = meshGradientModule.default || meshGradientModule;
      const NoiseTypeEnum = meshGradientModule.NoiseType;
      
      const root = createRoot(tempContainer);
      
      // Render the gradient
      await new Promise<void>((resolve) => {
        root.render(
          React.createElement(MeshGradientComponent as any, {
            baseColor: chroma.default.hsl(baseColor.h, baseColor.s / 100, baseColor.l / 100).alpha(baseColor.a).hex(),
            noiseType: NoiseTypeEnum.PERLIN,
            noise: noiseIntensity,
            colors: meshGradientColors,
            animate: false,
            style: { width: "100%", height: "100%" }
          })
        );
        
        // Wait for render
        setTimeout(() => resolve(), 100);
      });
      
      // Convert the rendered gradient to canvas
      const meshGradientElement = tempContainer.querySelector('canvas') || tempContainer.querySelector('svg');
      
      if (meshGradientElement) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (meshGradientElement instanceof HTMLCanvasElement) {
            // If it's already a canvas, draw it directly
            ctx.drawImage(meshGradientElement, 0, 0, size, size);
          } else {
            // If it's SVG or other element, use html2canvas-like approach
            const svgData = new XMLSerializer().serializeToString(meshGradientElement);
            const img = new Image();
            img.onload = () => {
              ctx.drawImage(img, 0, 0, size, size);
            };
            img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
            await new Promise(resolve => img.onload = resolve);
          }
        }
      }
      
      // Convert canvas to blob and then to Uint8Array
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
        }, 'image/png');
      });
      
      const arrayBuffer = await blob!.arrayBuffer();
      const imageData = new Uint8Array(arrayBuffer);
      
      // Clean up
      root.unmount();
      document.body.removeChild(tempContainer);
      
      // Send to Figma
      parent.postMessage({
        pluginMessage: {
          type: 'create-mesh-gradient',
          gradientData: {
            baseColor: { r: 0, g: 0, b: 0, a: 1 }, // Not used since we have imageData
            colors: [], // Not used since we have imageData
            imageData: imageData,
            width: size,
            height: size
          }
        }
      }, '*');
      
    } catch (error) {
      console.error('Error capturing gradient:', error);
      // Fallback to the old method
      const rgbColors = colors.map(c => {
        const rgb = chroma.hsl(c.color.h, c.color.s / 100, c.color.l / 100).alpha(c.color.a).rgba();
        
        return {
          color: { r: rgb[0] / 255, g: rgb[1] / 255, b: rgb[2] / 255, a: rgb[3] },
          x: c.x,
          y: c.y,
          radius: c.radius
        };
      });

      const baseRgb = chroma.hsl(baseColor.h, baseColor.s / 100, baseColor.l / 100).alpha(baseColor.a).rgba();

      parent.postMessage({
        pluginMessage: {
          type: 'create-mesh-gradient',
          gradientData: {
            baseColor: { r: baseRgb[0] / 255, g: baseRgb[1] / 255, b: baseRgb[2] / 255, a: baseRgb[3] },
            colors: rgbColors,
            imageData: new Uint8Array(),
            width: 256,
            height: 256
          }
        }
      }, '*');
    }
  };

  useEffect(() => {
    if (!noiseSliderRef.current) return;
    const sliderRect = noiseSliderRef.current.getBoundingClientRect();
    setNoiseThumbPosition(lerp(5, sliderRect.width - 5, clamp(noiseIntensity / 100, 0, 1)));
  }, []);

  const handleNoiseSliderMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!noiseSliderRef.current) return;
    const sliderRect = noiseSliderRef.current.getBoundingClientRect();
    const handleMouseMove = (event: MouseEvent) => {
      const newLeft = lerp(5, sliderRect.width - 5, clamp((event.clientX - sliderRect.left) / sliderRect.width, 0, 1));
      const adjustedLeft = map(newLeft, 5, sliderRect.width - 5, 0, sliderRect.width);
      setNoiseThumbPosition(newLeft);
      setNoiseIntensity(Math.round((adjustedLeft / sliderRect.width) * 100));
    };
    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleNoiseSliderClick = (e: React.MouseEvent) => {
    if (!noiseSliderRef.current) return;
    const sliderRect = noiseSliderRef.current.getBoundingClientRect();
    const newLeft = lerp(5, sliderRect.width - 5, clamp((e.clientX - sliderRect.left) / sliderRect.width, 0, 1));
    const adjustedLeft = map(newLeft, 5, sliderRect.width - 5, 0, sliderRect.width);
    setNoiseThumbPosition(newLeft);
    setNoiseIntensity(Math.round((adjustedLeft / sliderRect.width) * 100));
  };

  return (
    <main onClick={closeContextMenu}>
      <div className='app'>
        <div>
          <div
            ref={canvasParentRef}
            className="mesh-gradient-container"
            onMouseMove={handleGradientDrag}
            onMouseUp={stopDragging}
            onMouseLeave={stopDragging}
          >
            <div className="mesh-gradient">
                <MeshGradient
                baseColor={chroma.hsl(baseColor.h, baseColor.s / 100, baseColor.l / 100).alpha(baseColor.a).hex()}
                noiseType={NoiseType.PERLIN}
                noise={noiseIntensity}
                colors={meshGradientColors}
                animate={false}
                style={{ width: "100%", height: "226px" }}
                />
            </div>
            {colors.map((color, index) => {
              const isSelected = selectedThumbIndex === index;
              const thumbColor = chroma.hsl(color.color.h, color.color.s / 100, color.color.l / 100).alpha(color.color.a).css();
              return (
                <React.Fragment key={color.id}>
                  {isSelected && (() => {
                    const ringSize = color.radius * 8; // % of container
                    const ringRadiusX = ringSize / 2;
                    const ringRadiusY = ringSize / 2;
                    const handleAbsX = color.x + ringRadiusX * Math.cos(radiusHandleAngle);
                    const handleAbsY = color.y + ringRadiusY * Math.sin(radiusHandleAngle);
                    return (
                      <>
                        <div
                          className="mesh-gradient-radius-ring"
                          style={{
                            left: `${color.x}%`,
                            top: `${color.y}%`,
                            width: `${ringSize}%`,
                            height: `${ringSize}%`,
                          }}
                        />
                        <div
                          className="mesh-gradient-radius-handle"
                          style={{
                            left: `${handleAbsX}%`,
                            top: `${handleAbsY}%`,
                          }}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDraggingRadius(true);
                          }}
                        />
                      </>
                    );
                  })()}
                  <div
                    className={`mesh-gradient-position-thumb${isSelected ? ' selected' : ''}`}
                    style={{
                      backgroundColor: thumbColor,
                      left: `${color.x}%`,
                      top: `${color.y}%`,
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      if (selectedThumbIndex !== index) {
                        setSelectedThumbIndex(index);
                        setRadiusHandleAngle(calcInitialHandleAngle(color.x, color.y, color.radius));
                        justSelectedThumb.current = true;
                      }
                      startDragging(index, e);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      
                      setRadiusHandleAngle(calcInitialHandleAngle(color.x, color.y, color.radius));
                      if (justSelectedThumb.current) {
                        justSelectedThumb.current = false;
                        return;
                      }
                      if (didDragThumb.current) {
                        didDragThumb.current = false;
                        return;
                      }
                      if (selectedThumbIndex === index) {
                        setSelectedThumbIndex(null);
                      }
                    }}
                  />
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <div className="scroll-container">
          <div className="color-input-container underline" style={{ marginBottom: '12px' }}>
            <div className="bottom-drawer-noise"
              style={{
                marginBottom: '8px',
              }}
            >
              <label style={{textWrap:"nowrap", fontSize: '12px', fontWeight: '400', margin: 0}}>Noise</label>
              <div
                className="opacity-slider slider"
                draggable={false}
                ref={noiseSliderRef}
                onClick={handleNoiseSliderClick}
                style={{ background: 'var(--figma-color-border)' }}
              >
                <div
                  className="thumb"
                  style={{ left: `${noiseThumbPosition}px` }}
                  onMouseDown={handleNoiseSliderMouseDown}
                />
              </div>
              <span style={{ fontSize: '10px', color: 'var(--figma-color-text-secondary)', minWidth: '24px', textAlign: 'right' }}>{noiseIntensity.toFixed(1)}</span>
            </div>
            <div style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              gap: "16px",
            }}>
              <p style={{textWrap:"nowrap", fontSize: '12px', fontWeight: '400', margin: 0}}>Base Color</p>
              <div
                className="color-input"
                onClick={() => {
                  if(selectedColorIndex === 'base-color') handleCloseColorPicker();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--figma-color-bg-secondary)',
                  border: '1px solid var(--figma-color-border)',
                  borderRadius: '4px',
                  padding: '6px',
                  cursor: 'pointer',
                  flex: 1
                }}
              >
                <div 
                  className="color-input-label" 
                  onClick={() => {handleColorEditing('base-color')}}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}
                >
                  <div 
                    className="color-swatch" 
                    style={{ 
                      backgroundColor: chroma.hsl(baseColor.h, baseColor.s / 100, baseColor.l / 100).alpha(baseColor.a).css(),
                      width: '20px',
                      height: '20px',
                      borderRadius: '3px',
                      border: '1px solid var(--figma-color-border)'
                    }}
                  />
                  <p style={{width:"64%", margin: 0, fontSize: '10px'}}>{chroma.hsl(baseColor.h, baseColor.s / 100, baseColor.l / 100).hex().toUpperCase()}</p>
                  {renderCloseIcon('base-color')}
                </div>
              </div>
            </div>
            {selectedColorIndex === 'base-color' && (
              <ColorPicker
                color={baseColor}
                onChange={(newColor) => handleColorChange(selectedColorIndex, {h:newColor.h,s:newColor.s,l:newColor.l,a:newColor.a})}
                onClose={handleCloseColorPicker}
              />
            )}
          </div>
          
          <h3 style={{ fontSize: '12px', fontWeight: '500', margin: '0 0 8px 0' }}>Colors</h3>
          <DragDropContext onBeforeDragStart={handleCloseColorPicker} onDragEnd={handleDragEnd}>
            <Droppable droppableId="colorList">
              {(provided: DroppableProvided) => (
                <div
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  style={{ width: "100%" }}
                >
                  {colors.map((color, index) => (
                    <Draggable key={`${color.id}-${dragKey}`} draggableId={color.id} index={index}>
                      {(provided: DraggableProvided, snapshot: DraggableStateSnapshot) => (
                        <div 
                          {...provided.draggableProps}
                          ref={provided.innerRef}
                          className="color-input-container"
                          style={{
                            display: "flex", 
                            flexDirection: "column",
                            marginBottom: '6px',
                            ...provided.draggableProps.style, // Add styles for dragging
                          }}
                        >
                          <div
                            {...provided.dragHandleProps}
                            className="color-input"
                            onClick={() => {
                              if(selectedColorIndex === color.id) handleCloseColorPicker();
                            }}
                            onContextMenu={(event) =>
                              handleRightClick(event, color.id)
                            }
                          >
                            <div 
                              className="color-input-label" 
                              onClick={() => {handleColorEditing(color.id)}}
                            >
                              <div 
                                className="color-swatch" 
                                style={{ 
                                  backgroundColor: chroma.hsl(color.color.h, color.color.s / 100, color.color.l / 100).alpha(color.color.a).css(),
                                }}
                              />
                              <p style={{ margin: 0, fontSize: '10px' }}>{color.x.toFixed(0)}, {color.y.toFixed(0)}</p>
                            </div>
                            {renderColorTabHandle(color.id)}
                          </div>
                          {selectedColorIndex === color.id && (
                            <ColorPicker
                              color={selectedColor?.color || {h:0,s:100,l:50,a:1}}
                              onChange={(newColor) => handleColorChange(selectedColorIndex, {h:newColor.h,s:newColor.s,l:newColor.l,a:newColor.a})}
                              onClose={handleCloseColorPicker}
                            />
                          )}
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
          
          {/* Context menu */}
          {contextMenu.visible && (
            <div 
              className="context-menu" 
              style={{ 
                top: `${contextMenu.y}px`, 
                left: `${contextMenu.x}px`
              }}
            >
              <button 
                onClick={duplicateColor} 
                className="context-menu-button"
              >
                Duplicate
              </button>
              <button 
                onClick={removeColor} 
                className="context-menu-button"
              >
                Remove
              </button>
              <button 
                onClick={removeAllColors} 
                className="context-menu-button"
                
              >
                Remove All
              </button>
            </div>
          )}
          
          <button 
            onClick={addColor}
            className='add-color-button'
          >
            Add Color
          </button>
        </div>

        <div className="bottom-drawer">
          <div className="bottom-drawer-buttons">
            <button
              onClick={setRandomColors}
              className='secondary-button'
              style={{
                
              }}
            >
              Randomize
            </button>
            <button
              onClick={applyGradient}
              className='primary-button'
            >
              Add Gradient
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}