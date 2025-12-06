// Utility functions for color manipulation and random generation

export function getRandomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Generate analogous colors
export function generateAnalogousColors(baseColor: {h: number, s: number, l: number, a: number}, numColors: number): Array<{ color: {h: number, s: number, l: number, a: number}; x: number; y: number, radius: number }> {
    const colors = []

    for (let i = 0; i < numColors; i++) {
        const hueShift = (i + 1) * 30 // Shift hue by 30 degrees for each color
        const newHue = (baseColor.h + hueShift) % 360
        const newColor = { h: newHue, s: baseColor.s, l: baseColor.l, a: 1 }
        colors.push({
            color: newColor,
            x: Math.floor(Math.random() * 101), // Random x coordinate (0-100)
            y: Math.floor(Math.random() * 101), // Random y coordinate (0-100)
            radius: Math.floor((Math.random() * 18) + 5), // Random radius (5-23)
        })
    }

    return colors
}

// Generate single analogous color
export function generateAnalogousColor(baseColor: {h: number, s: number, l: number, a: number}): { color: {h: number, s: number, l: number, a: number}; x: number; y: number; radius: number } {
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

// Color conversion utilities
export function hexToHsl(hex: string): { h: number; s: number; l: number; a: number } {
    // Remove '#' if present
    hex = hex.replace(/^#/, "");
  
    let r: number, g: number, b: number, a: number = 1; // Default alpha to 1 (fully opaque)
  
    if (hex.length === 3 || hex.length === 4) {
        // Shorthand hex format (#RGB or #RGBA)
        r = parseInt(hex[0] + hex[0], 16) / 255;
        g = parseInt(hex[1] + hex[1], 16) / 255;
        b = parseInt(hex[2] + hex[2], 16) / 255;
        if (hex.length === 4) {
            a = parseInt(hex[3] + hex[3], 16) / 255;
        }
    } else if (hex.length === 6 || hex.length === 8) {
        // Full hex format (#RRGGBB or #RRGGBBAA)
        r = parseInt(hex.substring(0, 2), 16) / 255;
        g = parseInt(hex.substring(2, 4), 16) / 255;
        b = parseInt(hex.substring(4, 6), 16) / 255;
        if (hex.length === 8) {
            a = parseInt(hex.substring(6, 8), 16) / 255;
        }
    } else {
        console.error(`Invalid HEX color: ${hex}`);
        return { h: 0, s: 0, l: 0, a: 1 };
    }
  
    let max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
  
    if (max !== min) {
        let d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else if (max === b) h = (r - g) / d + 4;
        h /= 6;
    }
  
    return { 
        h: Math.round(h * 360), 
        s: Math.round(s * 100), 
        l: Math.round(l * 100), 
        a: parseFloat(a.toFixed(2)) // Keep alpha as a float from 0 to 1
    };
}

// Utility to convert HSL back to hex
export function hslToHex(h: number, s: number, l: number): string {
    s /= 100
    l /= 100

    let c = (1 - Math.abs(2 * l - 1)) * s
    let x = c * (1 - Math.abs((h / 60) % 2 - 1))
    let m = l - c / 2
    let r:number|string = 0, g:number|string = 0, b:number|string = 0

    if (0 <= h && h < 60) { r = c; g = x; b = 0 }
    else if (60 <= h && h < 120) { r = x; g = c; b = 0 }
    else if (120 <= h && h < 180) { r = 0; g = c; b = x }
    else if (180 <= h && h < 240) { r = 0; g = x; b = c }
    else if (240 <= h && h < 300) { r = x; g = 0; b = c }
    else if (300 <= h && h <= 360) { r = c; g = 0; b = x }

    r = Math.round((r + m) * 255).toString(16).padStart(2, "0")
    g = Math.round((g + m) * 255).toString(16).padStart(2, "0")
    b = Math.round((b + m) * 255).toString(16).padStart(2, "0")

    return `#${r}${g}${b}`
}

export function hslaToRgba( h:number, s:number, l:number, a:number ): { r: number; g: number; b: number; a: number } {
    s /= 100;
    l /= 100;
  
    const k = (n: number) => (n + h / 30) % 12;
    const f = (n: number) => l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  
    return {
      r: Math.round(f(0) * 255),
      g: Math.round(f(8) * 255),
      b: Math.round(f(4) * 255),
      a: a, // Alpha remains the same
    };
}

export function hslToRgbaString(h: number, s: number, l: number, a: number) {
    // Ensure input values are within expected ranges
    h = h % 360;
    if (h < 0) h += 360; // Wrap negative values
    s = Math.max(0, Math.min(s, 100)) / 100;
    l = Math.max(0, Math.min(l, 100)) / 100;
    a = Math.max(0, Math.min(a, 1));

    const c = (1 - Math.abs(2 * l - 1)) * s; // Chroma
    const x = c * (1 - Math.abs((h / 60) % 2 - 1)); // Intermediate value
    const m = l - c / 2;

    let r = 0, g = 0, b = 0;

    if (h >= 0 && h < 60) {
        r = c; g = x; b = 0;
    } else if (h >= 60 && h < 120) {
        r = x; g = c; b = 0;
    } else if (h >= 120 && h < 180) {
        r = 0; g = c; b = x;
    } else if (h >= 180 && h < 240) {
        r = 0; g = x; b = c;
    } else if (h >= 240 && h < 300) {
        r = x; g = 0; b = c;
    } else if (h >= 300 && h < 360) {
        r = c; g = 0; b = x;
    }

    // Convert to [0, 255] range and apply offset
    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);

    return `rgba(${r},${g},${b},${a})`; // Return as an string
}

export function parseRgbaString(colorString: string): { r: number; g: number; b: number; a: number } {
    const match = colorString.match(
        /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/
    );

    if (!match) {
        console.error(`Invalid color string: ${colorString}`);
        return { r: 0, g: 0, b: 0, a: 1 }; // Default to black with full opacity
    }

    return {
        r: parseInt(match[1], 10),
        g: parseInt(match[2], 10),
        b: parseInt(match[3], 10),
        a: match[4] !== undefined ? parseFloat(match[4]) : 1, // Default alpha to 1
    };
}

export function rgbToHsla(r: number, g: number, b: number, a: number): { h: number; s: number; l: number; a: number } {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h *= 60;
    }

    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100), a };
}

export function rgbaToHex(r: number, g: number, b: number, a: number = 1): string {
    // Ensure values are within valid ranges
    r = Math.min(255, Math.max(0, Math.round(r)));
    g = Math.min(255, Math.max(0, Math.round(g)));
    b = Math.min(255, Math.max(0, Math.round(b)));
    a = Math.min(1, Math.max(0, a)); // Alpha should be between 0-1

    // Convert RGB to hexadecimal
    const rHex = r.toString(16).padStart(2, "0");
    const gHex = g.toString(16).padStart(2, "0");
    const bHex = b.toString(16).padStart(2, "0");

    // Convert Alpha to 8-bit hex if it's not fully opaque
    const aHex = a < 1 ? Math.round(a * 255).toString(16).padStart(2, "0") : "";

    return `#${rHex}${gHex}${bHex}${aHex}`.toUpperCase();
}

export interface HSLA {
    h: number; // Hue (0–360)
    s: number; // Saturation (0–100)
    l: number; // Lightness (0–100)
    a: number; // Alpha (0–1)
}

export function rgbaToHsla(r: number, g: number, b: number, a: number): HSLA {
    // Normalize RGB values to the range [0, 1]
    r /= 255;
    g /= 255;
    b /= 255;

    // Find the minimum and maximum values of RGB
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);

    // Calculate lightness
    const l = (max + min) / 2;

    let h = 0; // Default hue
    let s = 0; // Default saturation

    if (max !== min) {
        const delta = max - min;

        // Calculate saturation
        s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);

        // Calculate hue
        switch (max) {
            case r:
                h = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
                break;
            case g:
                h = ((b - r) / delta + 2) * 60;
                break;
            case b:
                h = ((r - g) / delta + 4) * 60;
                break;
        }
    }

    // Ensure hue is in the range [0, 360]
    h = Math.round(h);
    s = Math.round(s * 100); // Convert to percentage
    const lightness = Math.round(l * 100); // Convert to percentage

    return { h, s, l: lightness, a };
}

export const parseHSLA = (color: string) => {
    const regex = /^hsla?\((\d+),\s*(\d+)%\s*,\s*(\d+)%\s*,\s*(\d*\.?\d+)\)$/;
    const match = color.match(regex);
    
    if (match) {
        return {
            hue: parseInt(match[1]),
            saturation: parseInt(match[2]),
            lightness: parseInt(match[3]),
            alpha: match[4] ? parseFloat(match[4]) : 1,
        };
    }
    
    return { hue: 113, saturation: 24, lightness: 37, alpha: 1 }; // Default fallback
};

export const lerp = (min: number, max: number, t: number) => min + (max - min) * t;

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export const map = (value: number, inMin: number, inMax: number, outMin: number, outMax: number): number => {
    return ((value - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
};