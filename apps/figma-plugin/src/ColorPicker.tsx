import React, { useState, useEffect, useRef } from "react";
import chroma from 'chroma-js';
import { hslToHex, hslToRgbaString, hslaToRgba, lerp, clamp, map, rgbaToHex, rgbaToHsla, hexToHsl } from "./utils";

interface ColorHlsaValue {
  h: number;
  s: number;
  l: number;
  a: number;
}

interface ColorPickerProps {
  color: ColorHlsaValue; // Current color in hsla format
  onChange?: (color: { h: number; s: number; l: number; a: number }) => void; // Callback to output the selected color
  onClose: () => void; // Callback for closing the color picker
}

const ColorPicker: React.FC<ColorPickerProps> = ({ color: initialColor, onChange: onColorChange, onClose }) => {
  // Parse the initial color or set default values

  const [hueThumbPosition, setHueThumbPosition] = useState(10);
  const hueSliderRef = useRef<HTMLDivElement | null>(null);
  const hueThumbRef = useRef<HTMLDivElement | null>(null);

  const alphaSliderRef = useRef<HTMLDivElement | null>(null);
  const alphaThumbRef = useRef<HTMLDivElement | null>(null);
  const [alphaThumbPosition, setAlphaThumbPosition] = useState(10);

  const [dragging, setDragging] = useState<number | null>(null); // Index of the currently dragging item
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null); // Starting position of the drag

  const colorRampRef = useRef<HTMLDivElement>(null);
  const calculateXYFromHSL = (saturation: number, lightness: number) => {
    let x = saturation / 100;
    if (lightness === 100 || lightness === 0) {
      x = 0;
    }
    const y = x === 0 ? (1 - lightness / 100) : (1 - lightness / 50);
    const newX = Math.min(100, Math.max(0, (x * 100)));
    const newY = Math.min(100, Math.max(0, (y * 100)));
    return { x: newX, y: newY };
  };

  const initialPos = calculateXYFromHSL(initialColor.s,initialColor.l);
  
  const [rampPos, setRampPos] = useState<{ x: number; y: number }>({x:initialPos?.x, y:initialPos?.y});

  const { h: initialHue, s: initialSaturation, l: initialLightness, a: initialAlpha } = initialColor;

  // State for color components
  const [color, setColor] = useState({
    hue: initialHue,
    saturation: initialSaturation,
    lightness: initialLightness,
    alpha: initialAlpha,
  });

  const initialRgb = hslaToRgba(color.hue, color.saturation, color.lightness, color.alpha)
  const initialHex = hslToHex(color.hue, color.saturation, color.lightness)

  const [inputValues, setInputValues] = useState({
    hue: `${initialHue}`,
    saturation: `${initialSaturation}`,
    lightness: `${initialLightness}`,
    alpha: `${initialAlpha*100}`,
    r: `${initialRgb.r}`,
    g: `${initialRgb.g}`,
    b: `${initialRgb.b}`,
    hex: initialHex,
  });

  const [format, setFormat] = useState("HSL"); // HEX, RGB, or HSL

  // Function to generate the HSLA color string
  const getColor = (): { h: number; s: number; l: number; a: number } => {
    return {
      h: color.hue,
      s: color.saturation,
      l: color.lightness,
      a: color.alpha,
    };
  };

  useEffect(() => {
    const initializeThumbPosition = (sliderRef: React.RefObject<HTMLDivElement>, initialValue: number, maxValue: number, setThumbPosition: (value: number) => void) => {
      if (!sliderRef.current) return;
  
      const sliderRect = sliderRef.current.getBoundingClientRect();
      const initialPercent = initialValue / maxValue;
      const thumbLeft = map(
        initialPercent * sliderRect.width,
        0,
        sliderRect.width,
        5,
        sliderRect.width - 5
      );
  
      setThumbPosition(thumbLeft);
    };
  
    initializeThumbPosition(hueSliderRef, initialHue, 360, setHueThumbPosition);
    initializeThumbPosition(alphaSliderRef, initialAlpha, 1, setAlphaThumbPosition);
  }, []);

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
    if (dragging === null || dragStart === null || !colorRampRef.current) return;
  
    // Access the bounding box of the draggable area
    const gradientRect = colorRampRef.current.getBoundingClientRect();
  
    // Calculate relative positions as percentages
    const xPercent = Math.min(
      Math.max((event.clientX - gradientRect.left) / gradientRect.width, 0),
      1
    );
    const yPercent = map(event.clientY - gradientRect.top,-5,85,0,1);
  
    // Map percentages to saturation and lightness
    const saturation = Math.round(xPercent * 100); // Left to right -> 0% to 100% saturation

    const yFactor = 0.5 + (0.5 * (1 - xPercent));
    const lightness = Math.round(Math.min(
      Math.max((yFactor - (yPercent * yFactor)) * 100, 0),
      100
    )); // Top to bottom -> 100% to 0% lightness

  
    // Update the color state with new saturation and lightness
    setColor((prevColor) => ({
      ...prevColor,
      saturation,
      lightness,
    }));

    const rgbaColor = hslaToRgba(color.hue,saturation,lightness,color.alpha);

    setInputValues((prev) => (
      {
        ...prev,
        hex: hslToHex(color.hue,saturation,lightness),
        r: rgbaColor.r.toString(),
        g: rgbaColor.g.toString(),
        b: rgbaColor.b.toString(),
        saturation: saturation.toString(),
        lightness: lightness.toString(),
      }
    ))

    const newX = Math.min(100, Math.max(0, ((event.clientX-16) / gradientRect.width) * 100));
    const newY = Math.min(100, Math.max(0, ((event.clientY - gradientRect.top) / gradientRect.height) * 100));

    setRampPos({ 
      x: newX,
      y: newY
    });
  
    // Update drag start to the current event position
    setDragStart({ x: event.clientX, y: event.clientY });
  };

  // Click anywhere on the color ramp to reposition the thumb
  const handleRampClick = (event: React.MouseEvent) => {
    if (!colorRampRef.current) return;
    // Skip if this was the end of a drag
    if (dragging !== null) return;

    const gradientRect = colorRampRef.current.getBoundingClientRect();

    const xPercent = Math.min(
      Math.max((event.clientX - gradientRect.left) / gradientRect.width, 0),
      1
    );
    const yPercent = map(event.clientY - gradientRect.top, -5, 85, 0, 1);

    const saturation = Math.round(xPercent * 100);
    const yFactor = 0.5 + (0.5 * (1 - xPercent));
    const lightness = Math.round(Math.min(
      Math.max((yFactor - (yPercent * yFactor)) * 100, 0),
      100
    ));

    setColor((prevColor) => ({
      ...prevColor,
      saturation,
      lightness,
    }));

    const rgbaColor = hslaToRgba(color.hue, saturation, lightness, color.alpha);

    setInputValues((prev) => ({
      ...prev,
      hex: hslToHex(color.hue, saturation, lightness),
      r: rgbaColor.r.toString(),
      g: rgbaColor.g.toString(),
      b: rgbaColor.b.toString(),
      saturation: saturation.toString(),
      lightness: lightness.toString(),
    }));

    const newX = Math.min(100, Math.max(0, ((event.clientX - 16) / gradientRect.width) * 100));
    const newY = Math.min(100, Math.max(0, ((event.clientY - gradientRect.top) / gradientRect.height) * 100));

    setRampPos({ x: newX, y: newY });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    // Update the input field immediately
    setInputValues((prev) => ({ ...prev, [name]: value }));
    
    // Prevent updating state with an incomplete value
    if (value.trim() === "") return;

    let newColor = { ...color };
    let updatedInputs = { ...inputValues };

    if (name === 'alpha') {

      if(name === 'alpha' && alphaSliderRef.current) {
        const sliderRect = alphaSliderRef?.current?.getBoundingClientRect();
        const newLeft = lerp(5, sliderRect.width-5, clamp( (parseInt(value, 10) / 100), 0, 1));
        setAlphaThumbPosition(newLeft);
      }
      newColor = { ...newColor, alpha: parseInt(value, 10)/100 };

      updatedInputs = {
        ...updatedInputs,
        [name]: value,
      };
    }
    else if (format === "RGB") {
        // Convert current HSLA to RGBA
        let rgba = hslaToRgba(color.hue, color.saturation, color.lightness, color.alpha);

        // Validate and update the relevant RGB value
        if (value.trim() !== "" && !isNaN(parseInt(value, 10))) {
            const safeValue = Math.min(255, Math.max(0, parseInt(value, 10)));
            rgba = { ...rgba, [name]: safeValue };

            // Convert back to HSLA and update state
            const { h, s, l, a }  = rgbaToHsla(
                rgba.r, rgba.g, rgba.b, rgba.a
            );
            newColor = { hue: h, saturation: s, lightness: l, alpha: a };

            // Update other fields
            updatedInputs = {
              ...updatedInputs,
              [name]: value,
              hue: h.toString(),
              saturation: s.toString(),
              lightness: l.toString(),
              hex: rgbaToHex(rgba.r, rgba.g, rgba.b, rgba.a),
          };
        }
    } 
    else if (format === "HSL") {
        // Directly update HSLA values if valid
        if (value.trim() !== "" && !isNaN(parseInt(value, 10))) {
            const safeValue = Math.min(255, Math.max(0, parseInt(value, 10)));
            newColor = { ...color, [name]: parseInt(value, 10) };
            // Update other fields
            const rgba = hslaToRgba(newColor.hue, newColor.saturation, newColor.lightness, newColor.alpha);

            if(name === 'hue' && hueSliderRef.current) {
              const sliderRect = hueSliderRef?.current?.getBoundingClientRect();
              const newLeft = lerp(5, sliderRect.width-5, clamp( (parseInt(value, 10) / 360), 0, 1));
              setHueThumbPosition(newLeft);
            }

            updatedInputs = {
              ...updatedInputs,
              [name]: value,
              r: rgba.r.toString(),
              g: rgba.g.toString(),
              b: rgba.b.toString(),
              hex: rgbaToHex(rgba.r, rgba.g, rgba.b, rgba.a),
            };
        }
    } 
    else if (format === "HEX") {
      // Only update when a **full** valid hex code is entered
      const { h, s, l, a } = hexToHsl(value);
      newColor = { hue: h, saturation: s, lightness: l, alpha: a };
      const rgba = hslaToRgba(h, s, l, a);
      // Update other fields
      updatedInputs = {
        ...updatedInputs,
        hex: value,
        r: rgba.r.toString(),
        g: rgba.g.toString(),
        b: rgba.b.toString(),
        hue: h.toString(),
        saturation: s.toString(),
        lightness: l.toString(),
      };
    }

    setInputValues(updatedInputs);
    setColor(newColor);

    // Sync all visual thumb positions to match the new color
    const newRampPos = calculateXYFromHSL(newColor.saturation, newColor.lightness);
    setRampPos({ x: newRampPos.x, y: newRampPos.y });

    if (hueSliderRef.current) {
      const sliderRect = hueSliderRef.current.getBoundingClientRect();
      setHueThumbPosition(lerp(5, sliderRect.width - 5, clamp(newColor.hue / 360, 0, 1)));
    }

    if (alphaSliderRef.current) {
      const sliderRect = alphaSliderRef.current.getBoundingClientRect();
      setAlphaThumbPosition(lerp(5, sliderRect.width - 5, clamp(newColor.alpha, 0, 1)));
    }
  };

  const handleHueChange = (value: number) => {
    setColor((prev) => ({ ...prev, hue: value }));
    setInputValues((prev) => ({ 
      ...prev,
      hue: value.toString(),
      hex: hslToHex(value,color.saturation,color.lightness).toString()
    }));
  };

  const handleOpacityChange = (value: number) => {
    setColor((prev) => ({ ...prev, alpha: value }));
    setInputValues((prev) => ({ ...prev, alpha: (value*100).toString()}));
  };

//   const renderEyedropper = () => {
//     return (
//         // <button class="button_b1rdbf0o" title="Sample Color" type="button" style="width: 62px; height: 30px; margin-left: 10px; display: flex; align-items: center; justify-content: center;">
//         //     <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16">
//         //         <path fill="currentColor" d="M11.5 2.379A1.5 1.5 0 1 1 13.621 4.5l-1.5 1.5.707.707a1.5 1.5 0 1 1-2.121 2.121l-.268-.267L5.5 13.5a2.122 2.122 0 0 1-3-3l4.939-4.939-.267-.268a1.5 1.5 0 1 1 2.121-2.121l.707.707Zm-8 9.121a.707.707 0 0 0 1 1l4.939-4.939-1-1Z"></path>
//         //     </svg>
//         // </button>
//     );
//   }

  const handleMouseDownOnSlider = (
        e: React.MouseEvent,
        sliderType: "hue" | "alpha"
    ) => {
    e.preventDefault();
    const sliderRef = sliderType === "hue" ? hueSliderRef.current : alphaSliderRef.current;
    if (!sliderRef) return;

    const sliderRect = sliderRef.getBoundingClientRect();

    const handleMouseMove = (event: MouseEvent) => {
        // Calculate new thumb position relative to the slider
        const newLeft = lerp(5, sliderRect.width-5, clamp((event.clientX - sliderRect.left) / sliderRect.width, 0, 1));
        const adjustedLeft = map(newLeft, 5, 225, 0, sliderRect.width);

        const value = sliderType === "hue"
          ? Math.round((adjustedLeft / sliderRect.width) * 360) // Map to 0-360
          : parseFloat((adjustedLeft / sliderRect.width).toFixed(2)); // Map to 0-1

        if (sliderType === "hue") {
            setHueThumbPosition(newLeft);
            handleHueChange(value); // Call the hue change handler
        } else if (sliderType === "alpha") {
            setAlphaThumbPosition(newLeft);
            handleOpacityChange(value); // Call the opacity change handler
        }
    };

    const handleMouseUp = () => {
      // Cleanup event listeners
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    // Add event listeners for dragging
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  // Click anywhere on a slider to jump the thumb there
  const handleSliderClick = (
    e: React.MouseEvent,
    sliderType: "hue" | "alpha"
  ) => {
    const sliderRef = sliderType === "hue" ? hueSliderRef.current : alphaSliderRef.current;
    if (!sliderRef) return;

    const sliderRect = sliderRef.getBoundingClientRect();
    const newLeft = lerp(5, sliderRect.width - 5, clamp((e.clientX - sliderRect.left) / sliderRect.width, 0, 1));
    const adjustedLeft = map(newLeft, 5, 225, 0, sliderRect.width);

    const value = sliderType === "hue"
      ? Math.round((adjustedLeft / sliderRect.width) * 360)
      : parseFloat((adjustedLeft / sliderRect.width).toFixed(2));

    if (sliderType === "hue") {
      setHueThumbPosition(newLeft);
      handleHueChange(value);
    } else {
      setAlphaThumbPosition(newLeft);
      handleOpacityChange(value);
    }
  };

  // Effect to call the onColorChange callback whenever the color changes
  useEffect(() => {

    const outputColor = getColor();
    if (onColorChange) {
      onColorChange({h:outputColor.h, s:outputColor.s, l:outputColor.l, a:outputColor.a});
    }
  }, [color]);

  // Generate hex colors for gradient preview
  const currentColor = hslToHex(color.hue,100,50);

  return (
    <div 
     className=""
        style={{ width: "100%", marginTop: "4px", }}
    >
        <div
          style={{
            position: "relative"
          }}
          ref={colorRampRef}
          onMouseMove={handleGradientDrag}
          onMouseUp={stopDragging}
          onMouseLeave={stopDragging}
          onClick={handleRampClick}
        >
            <div
                style={{
                    width: "100%",
                    height: "80px",
                    borderRadius: "8px",
                    marginBottom: "10px",
                    backgroundImage: "linear-gradient(rgba(0, 0, 0, 0), black), linear-gradient(to left, rgba(255, 255, 255, 0), white)",
                    backgroundColor: currentColor,
                }}
            />
            <div
              className="color-ramp-position-thumb"
              style={{
                  backgroundColor: hslToRgbaString(color.hue,color.saturation,color.lightness,color.alpha),
                  left: `${rampPos.x}%`,
                  top: `${rampPos.y}%`,
              }}
              onMouseDown={(e) => {
                  startDragging(0, e)
              }}
            />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap:"8px", width: "100%" }}>
            {/* Hue Slider */}
            <div style={{ display: "flex", alignItems: "center" }}>
                <div
                    className="hue-slider slider"
                    draggable={false}
                    ref={hueSliderRef}
                    onClick={(e) => handleSliderClick(e, "hue")}
                    >
                    <div
                        className="thumb"
                        ref={hueThumbRef}
                        style={{
                            left: `${hueThumbPosition}px`, // Adjust for thumb width
                        }}
                        onMouseDown={(e) => handleMouseDownOnSlider(e, "hue")}
                    />
                </div>
            </div>
            {/* Alpha Slider */}
            <div style={{ display: "flex", alignItems: "center" }}>
                <div
                className="opacity-slider slider"
                draggable={false}
                ref={alphaSliderRef}
                onClick={(e) => handleSliderClick(e, "alpha")}
                style={{
                    backgroundImage: `linear-gradient(to right, ${hslToRgbaString(color.hue,color.saturation,color.lightness,0)}, ${hslToRgbaString(color.hue, color.saturation, color.lightness, 1)})`,
                }}
                >
                <div
                    className="thumb"
                    ref={alphaThumbRef}
                    style={{
                        left: `${alphaThumbPosition}px`, // Adjust for thumb width
                    }}
                    onMouseDown={(e) => handleMouseDownOnSlider(e, "alpha")}
                />
                </div>
            </div>
            <div style={{display: "flex", gap: "10px", marginBottom: "4px"}}>
                {/* HSL Inputs */}
                <div className="framer-split-input-container">
                  {format === 'HEX' && 
                    <input
                      className="framer-left-split-input framer-input"
                      type="text"
                      name="hex"
                      value={inputValues.hex}
                      onChange={handleInputChange}
                      style={{ flex: 1 }}
                      title="Hex"
                      placeholder="Hex"
                    />
                  }
                  {format === 'RGB' && 
                    <>
                      <input
                        className="framer-left-split-input framer-input"
                        type="number"
                        name="r"
                        value={inputValues.r}
                        onChange={handleInputChange}
                        style={{ flex: 1 }}
                        title="Red"
                        placeholder="Red"
                      />
                      <input
                        className="framer-center-split-input framer-input"
                        type="number"
                        name="g"
                        value={inputValues.g}
                        onChange={handleInputChange}
                        style={{ flex: 1 }}
                        title="Green"
                        placeholder="Green"
                      />
                      <input
                        className="framer-center-split-input framer-input"
                        type="number"
                        name="b"
                        value={inputValues.b}
                        onChange={handleInputChange}
                        style={{ flex: 1 }}
                        title="Blue"
                        placeholder="Blue"
                      />
                    </>
                  }
                  {format === 'HSL' &&
                    <>
                      <input
                        className="framer-left-split-input framer-input"
                        type="number"
                        name="hue"
                        value={inputValues.hue}
                        onChange={handleInputChange}
                        style={{ flex: 1 }}
                        title="Hue"
                        placeholder="Hue"
                      />
                      <input
                        className="framer-center-split-input framer-input"
                        type="number"
                        name="saturation"
                        value={inputValues.saturation}
                        onChange={handleInputChange}
                        style={{ flex: 1 }}
                        title="Saturation"
                        placeholder="Saturation"
                      />
                      <input
                        className="framer-center-split-input framer-input"
                        type="number"
                        name="lightness"
                        value={inputValues.lightness}
                        onChange={handleInputChange}
                        style={{ flex: 1 }}
                        title="Lightness"
                        placeholder="Lightness"
                      />
                    </>
                  }
                  <input
                    className="framer-right-split-input framer-input percent"
                    type="number"
                    name="alpha"
                    value={inputValues.alpha}
                    onChange={handleInputChange}
                    style={{ flex: 1 }}
                    title="Alpha"
                    placeholder="Alpha"
                  />
                </div>

                {/* Format Dropdown */}
                <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="framer-color-space-input"
                    style={{ minWidth: "62px", maxWidth: "62px", flex: 1, borderRadius: "8px" }}
                >
                    <option value="HEX">HEX</option>
                    <option value="RGB">RGB</option>
                    <option value="HSL">HSL</option>
                </select>
            </div>
        </div>
    </div>
  );
};

export default ColorPicker;
