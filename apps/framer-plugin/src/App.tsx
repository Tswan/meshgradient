import { framer, CanvasNode, ComponentInstanceNode, isComponentInstanceNode } from "framer-plugin"
import { useState, useRef, useEffect } from "react"
import ColorPicker from "./ColorPicker"
import "./App.css"
import {
    createBufferInfoFromArrays,
    createProgramInfo,
    drawBufferInfo,
    resizeCanvasToDisplaySize,
    setBuffersAndAttributes,
    setUniforms,
} from "twgl.js"
import { getRandomInt, hslToHex, hslToRgbaString, rgbToHsla, parseRgbaString } from "./util";
import vertexShaderSource from './shaders/vertexShader.glsl';
import fragmentShaderSource from './shaders/fragmentShader.glsl';

import { DragDropContext, Droppable, Draggable, DropResult, DroppableProvided, DraggableProvided, DraggableStateSnapshot } from "@hello-pangea/dnd";

// Import Mixpanel SDK
import mixpanel from "mixpanel-browser";

// Create an instance of the Mixpanel object
mixpanel.init('fb7146dc74efa5efb23ee1251ffcee12', {
    debug: false,
    autocapture: true,
    record_sessions_percent: 100,
});

framer.showUI({
    position: "top right",
    width: 260,
    height: 550,
})

interface ColorHlsaValue {
    h: number;
    s: number;
    l: number;
    a: number;
}

interface Color {
    id: string; // Unique ID for each color
    color: ColorHlsaValue;
    x: number;
    y: number;
    radius: number;
}

function useSelection() {
    const [selection, setSelection] = useState<CanvasNode[]>([])

    useEffect(() => {
        return framer.subscribeToSelection(setSelection)
    }, [])

    return selection
}

// Generate analogous colors
function generateAnalogousColors(baseColor: ColorHlsaValue, numColors: number): Array<{ color: ColorHlsaValue; x: number; y: number, radius: number }> {
    const colors = []

    for (let i = 0; i < numColors; i++) {
        const hueShift = (i + 1) * 30 // Shift hue by 30 degrees for each color
        const newHue = (baseColor.h + hueShift) % 360
        const newColor = { h: newHue, s: baseColor.s, l: baseColor.l, a: 1 }
        colors.push({
            color: newColor,
            x: Math.floor(Math.random() * 101), // Random x coordinate (0-100)
            y: Math.floor(Math.random() * 101), // Random y coordinate (0-100)
            radius: Math.floor((Math.random() * 18) + 5), // Random y coordinate (0-100)
        })
    }

    return colors
}

// Generate analogous colors
function generateAnalogousColor(baseColor: ColorHlsaValue): { color: ColorHlsaValue; x: number; y: number; radius: number } {
    // const baseHsl = hexToHsl(baseColor)
    const hueShift = Math.random() * 60 - 30 // Shift hue by a random value between -30 and 30 degrees
    const newHue = (baseColor.h + hueShift + 360) % 360
    const newColor = {h:newHue, s:baseColor.s, l:baseColor.l, a:baseColor.a}

    return {
        color: newColor,
        x: Math.random() * 100, // Random x coordinate (0-100)
        y: Math.random() * 100, // Random y coordinate (0-100)
        radius: Math.random() * 15 + 5, // Random radius (5-20)
    }
}

export function App() {
    const selection = useSelection()
    const layer = selection.length === 1 ? "layer" : "layers";
    const noise = 0;
    const animate = false;

    const [colors, setColors] = useState<Color[]>([
        { id: "color-1", color: {h:0, s:100, l:50, a:1}, x: 0, y: 0, radius: 10 },
        { id: "color-2", color: {h:240, s:100, l:50, a:1}, x: 80, y: 20, radius: 10 },
        { id: "color-3", color: {h:120, s:100, l:50, a:1}, x: 50, y: 50, radius: 10 },
    ])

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
    const [dragging, setDragging] = useState<number | null>(null); // Index of the currently dragging item
    const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null); // Starting position of the drag
    const [selectedColorIndex, setSelectedColorIndex] = useState<string | null>(null);
    const [baseColor, setBaseColor] = useState<ColorHlsaValue>({h:0,s:100,l:100,a:1});

    const addMeshGradientComponent = async () => {
        const colorsWithoutId = colors.map(c => ({
            color: hslToRgbaString(c.color.h, c.color.s, c.color.l, c.color.a),
            x: c.x,
            y: c.y,
            radius: c.radius
        }));

        const instance = await framer.addComponentInstance({
            url: "https://framer.com/m/MeshGradient-l2Dz.js",
            attributes: {
                width: "300px",
                height: "300px",
                controls: {
                    colors: colorsWithoutId, // Use the filtered colors array
                    baseColor: hslToRgbaString(baseColor.h, baseColor.s, baseColor.l, baseColor.a),
                    noise: noise,
                }
            }
        });

        // Track gradient addition
        mixpanel.track('Gradient Added', {
            colorCount: colors.length,
        });
    };

    // Inside your App component
    useEffect(() => {
        if (selection.length !== 1 || !isComponentInstanceNode(selection[0])) return;

        const selectedNode = selection[0] as ComponentInstanceNode;

        // Check if the selected component is a MeshGradient
        if (selectedNode.componentName === "MeshGradient") {
            // Extract the colors attribute from the selected MeshGradient component
            const meshGradientColors = selectedNode?.controls?.colors;
            const meshGradientBaseColor = selectedNode?.controls?.baseColor;

            if (meshGradientBaseColor) {
                const rgbColor = parseRgbaString(meshGradientBaseColor as any);
                setBaseColor(rgbToHsla(rgbColor.r, rgbColor.g, rgbColor.b, rgbColor.a));
            }
            // If colors exist, update the state
            if (Array.isArray(meshGradientColors)) {
                setColors(
                    meshGradientColors.map((color: any, index: number) => {
                        const rgbColor = parseRgbaString(color.color as any);
                        return {
                            id: `color-${index}`, // Generate a unique ID for each color
                            color: rgbToHsla(rgbColor.r,rgbColor.g,rgbColor.b,rgbColor.a),
                            x: color.x,
                            y: color.y,
                            radius: color.radius,
                        };
                    })
                );
            }
        }
    }, [selection]);

    const setRandomColors = () => {
        const randomBaseColor = { h:Math.floor(Math.random() * 360), s: 80, l: 50, a: 1 }; // Generate random vibrant base color
        const relatedColors: Array<{ color: ColorHlsaValue; x: number; y: number, radius: number }> = generateAnalogousColors(randomBaseColor, getRandomInt(3, 10)); // Generate 3-10 analogous colors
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

        // Track randomize action
        mixpanel.track('Gradient Randomized', {
            colorCount: relatedColorsWithIds.length,
        });
    }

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

        setColors((prevColors) =>
            prevColors.map((color, index) =>
                index === dragging
                    ? {
                          ...color,
                          x: Math.min(
                              100,
                              Math.max(
                                  0, ((event.clientX - 16) / (canvasParentRef.current?.offsetWidth || 1)) * 100
                              )
                          ),
                          y: Math.min(
                              100,
                              Math.max(
                                  0,
                                  ((event.clientY - 7) / (canvasParentRef.current?.offsetHeight || 1)) * 100
                              )
                          ),
                      }
                    : color
            )
        );

        setDragStart({ x: event.clientX, y: event.clientY });
    };

    const canvasParentRef = useRef<HTMLDivElement>(null);

    const canvasRef = (element: HTMLCanvasElement) => {
        if (!element) return

        const gl = element.getContext("webgl")
        if (!gl) {
            console.error("WebGL not supported.")
            return
        }

        const processedFragmentShaderSource = fragmentShaderSource.replace(/NUM_COLORS/g, Math.max(1, colors.length).toString());

        const programInfo = createProgramInfo(gl, [
            vertexShaderSource,
            processedFragmentShaderSource,
        ]);

        const arrays = {
            position: [
                -1, -1, 0, 1, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, 1, 0,
            ],
        }
        const bufferInfo = createBufferInfoFromArrays(gl, arrays)

        function render(time: number) {
            if (!gl?.canvas) return

            // Resize canvas
            resizeCanvasToDisplaySize(gl.canvas as HTMLCanvasElement)
            gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)

            const uBaseColor = parseRgbaString(hslToRgbaString(baseColor.h,baseColor.s,baseColor.l,baseColor.a))

            // Parse gradient colors
            const colorArray = colors.map((c) => {
                const rgba = parseRgbaString(hslToRgbaString(c.color.h,c.color.s,c.color.l,c.color.a))
                return [rgba.r / 255, rgba.g / 255, rgba.b / 255, rgba.a]
            })
            const flattenedColors = colorArray.flat()

            // Animate positions over time
            const positions = colors.map((c, i) => {
                const offset = !animate ? 0 : Math.sin(time * 0.001 + i) * 0.1 // Add oscillation
                return [c.x / 100 + offset, 1 - c.y / 100 + offset]
            })
            const flattenedPositions = positions.flat()

            const radii = colors.map((c) => {
                return c.radius / 10
            })
            const flattenedRadii = radii.flat()

            const uniforms = {
                u_resolution: [gl.canvas.width, gl.canvas.height],
                u_baseColor: [
                    uBaseColor.r / 255,
                    uBaseColor.g / 255,
                    uBaseColor.b / 255,
                    uBaseColor.a,
                ],
                u_noise: noise,
                u_colors: new Float32Array(flattenedColors),
                u_positions: new Float32Array(flattenedPositions),
                u_radius: new Float32Array(flattenedRadii),
            }

            gl.useProgram(programInfo.program)
            setBuffersAndAttributes(gl, programInfo, bufferInfo)
            setUniforms(programInfo, uniforms)
            drawBufferInfo(gl, bufferInfo)
            const pixels = new Uint8Array(
                gl.canvas.width * gl.canvas.height * 4
            )

            requestAnimationFrame(render)
        }

        requestAnimationFrame(render)
    }

    const addColor = () => {
        const newColor = generateAnalogousColor({h:0,s:100,l:50,a:1}); // Base color can be customized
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

        // Track color addition
        mixpanel.track('Color Added');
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
    }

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

        // Track color duplication
        mixpanel.track('Color Duplicated');
    };
    

    // Handle color removal
    const removeColor = () => {
        if (contextMenu.colorId) {
        setColors(colors.filter((color) => color.id !== contextMenu.colorId));
        }
        setContextMenu({ visible: false, x: 0, y: 0, colorId: null });

        // Track color removal
        mixpanel.track('Color Removed');
    };

    // Handle all color removal
    const removeAllColors = () => {
        setColors([]);
        setContextMenu({ visible: false, x: 0, y: 0, colorId: null });

        // Track remove all colors action
        mixpanel.track('All Colors Removed');
    }

    // Close context menu on outside click
    const closeContextMenu = () => {
        setContextMenu({ visible: false, x: 0, y: 0, colorId: null });
    };

    const handleColorChange = (index: string, newColor: ColorHlsaValue) => {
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

    const handleColorEditing = (
        colorId: string
    ) => {
        setSelectedColorIndex(colorId);

        // Track color picker opened
        mixpanel.track('Color Picker Opened', {
            colorType: colorId === 'base-color' ? 'base' : 'gradient',
        });
    }

    const closeIcon = (
        <div title="Close" className="color-input-close" onClick={handleCloseColorPicker}>
            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">
            <path fill="transparent" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 2 2 8m0-6 6 6"></path>
            </svg>
        </div>
    );
    
    const renderCloseIcon = (colorId:string) => {
        return selectedColorIndex === colorId ? closeIcon : null;
    } 

    const renderColorTabHandle = (colorId:string) => {

        const handleIcon = (
            <div title="Drag to reorder or remove" className="color-input-handle">
                <svg xmlns="http://www.w3.org/2000/svg" width="8" height="12">
                    <g transform="translate(1 1)">
                    <path
                        d="M 1 0 C 1.552 0 2 0.448 2 1 C 2 1.552 1.552 2 1 2 C 0.448 2 0 1.552 0 1 C 0 0.448 0.448 0 1 0 Z"
                        fill="currentColor"
                    ></path>
                    <path
                        d="M 5 0 C 5.552 0 6 0.448 6 1 C 6 1.552 5.552 2 5 2 C 4.448 2 4 1.552 4 1 C 4 0.448 4.448 0 5 0 Z"
                        fill="currentColor"
                    ></path>
                    <path
                        d="M 1 4 C 1.552 4 2 4.448 2 5 C 2 5.552 1.552 6 1 6 C 0.448 6 0 5.552 0 5 C 0 4.448 0.448 4 1 4 Z"
                        fill="currentColor"
                    ></path>
                    <path
                        d="M 5 4 C 5.552 4 6 4.448 6 5 C 6 5.552 5.552 6 5 6 C 4.448 6 4 5.552 4 5 C 4 4.448 4.448 4 5 4 Z"
                        fill="currentColor"
                    ></path>
                    <path
                        d="M 1 8 C 1.552 8 2 8.448 2 9 C 2 9.552 1.552 10 1 10 C 0.448 10 0 9.552 0 9 C 0 8.448 0.448 8 1 8 Z"
                        fill="currentColor"
                    ></path>
                    <path
                        d="M 5 8 C 5.552 8 6 8.448 6 9 C 6 9.552 5.552 10 5 10 C 4.448 10 4 9.552 4 9 C 4 8.448 4.448 8 5 8 Z"
                        fill="currentColor"
                    ></path>
                    </g>
                </svg>
            </div>
        )

        return selectedColorIndex === colorId ? closeIcon : handleIcon;
    }

    const selectedColor = colors.find((color) => color.id === selectedColorIndex);

    return (
        <main onClick={closeContextMenu}>
            <div 
                ref={canvasParentRef} 
                className="mesh-gradient-container"
                onMouseMove={handleGradientDrag}
                onMouseUp={stopDragging}
                onMouseLeave={stopDragging}
            >
                <canvas className="mesh-gradient" ref={canvasRef}/>
                {colors.map((color, index) => (
                    <div
                        key={index}
                        className="mesh-gradient-position-thumb"
                        style={{
                            backgroundColor: hslToRgbaString(color.color.h,color.color.s,color.color.l,color.color.a),
                            left: `${color.x}%`,
                            top: `${color.y}%`,
                        }}
                        onMouseDown={(e) => {
                            startDragging(index, e)
                        }}
                    />
                ))}
            </div>
            <div className="scroll-container">
                <div 
                    className="color-input-container underline"
                >
                    <div style={{
                        display: "flex",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: "16px",
                    }}>
                    <p style={{textWrap:"nowrap"}}>Base Color</p>
                        <div
                            className="color-input"
                            onClick={() => {
                                if(selectedColorIndex === 'base-color') handleCloseColorPicker();
                            }}
                        >
                            <div className="color-input-label" onClick={() => {handleColorEditing('base-color')}}>
                                <div className="color-swatch" style={{ backgroundColor: hslToRgbaString(baseColor.h,baseColor.s,baseColor.l,baseColor.a), }}/>
                                <p style={{width:"64%"}}>{hslToHex(baseColor.h, baseColor.s, baseColor.l).toLocaleUpperCase()}</p>
                                {renderCloseIcon('base-color')}
                            </div>
                        </div>
                    </div>
                    {selectedColorIndex === 'base-color' && (
                        <ColorPicker
                            initialColor={baseColor}
                            onColorChange={(newColor) => handleColorChange(selectedColorIndex, {h:newColor.h,s:newColor.s,l:newColor.l,a:newColor.a})}
                        />
                    )}
                </div>
                <h3>Colors</h3>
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
                                {(provided: DraggableProvided, snapshot: DraggableStateSnapshot) => {

                                return (
                                    <div 
                                        {...provided.draggableProps}
                                        ref={provided.innerRef}
                                        className="color-input-container"
                                        style={{
                                            display: "flex", 
                                            flexDirection: "column",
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
                                            <div className="color-input-label" onClick={() => {handleColorEditing(color.id)}}>
                                                <div className="color-swatch" style={{ backgroundColor: hslToRgbaString(color.color.h,color.color.s,color.color.l,color.color.a) }}/>
                                                <p>{color.x.toFixed(0)}, {color.y.toFixed(0)}</p>
                                            </div>
                                            {renderColorTabHandle(color.id)}
                                        </div>
                                        {selectedColorIndex === color.id && (
                                            <ColorPicker
                                                initialColor={selectedColor?.color || {h:0,s:100,l:50,a:1}}
                                                onColorChange={(newColor) => handleColorChange(selectedColorIndex, {h:newColor.h,s:newColor.s,l:newColor.l,a:newColor.a})}
                                            />
                                        )}
                                    </div>
                                )}}
                            </Draggable>
                            ))}
                            {provided.placeholder}
                        </div>
                        )}
                    </Droppable>
                </DragDropContext>
                {/* Context menu (tooltip-style delete button) */}
                {contextMenu.visible && (
                    <div className="context-menu" style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}>
                        <button onClick={duplicateColor} className="context-menu-button">Duplicate</button>
                        <button onClick={removeColor} className="context-menu-button">Remove</button>
                        <button onClick={removeAllColors} className="context-menu-button">Remove All</button>
                    </div>
                )}
                <button onClick={addColor}>
                    Add Color
                </button>

            </div>
            <div className="bottom-drawer">
                <button className="framer-button-primary" onClick={addMeshGradientComponent}>
                    Add a Gradient
                </button>
                <button className="framer-button-secondary" onClick={setRandomColors}>
                    Randomize Gradient
                </button>
            </div>
        </main>
    )
}
