// Utility functions for color manipulation and random number generation

// Function to generate a random hex color
export function getRandomColor(): string {
    const letters = "0123456789ABCDEF"
    let color = "#"
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)]
    }
    return color
}

// Function to generate a random integer between min and max (inclusive)
export function getRandomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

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
      throw new Error("Invalid hex color format");
  }

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s, l;

  l = (max + min) / 2;

  if (max === min) {
      h = s = 0; // achromatic
  } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      
      switch (max) {
          case r: h = (g - b) / d + (g < b ? 6 : 0); break;
          case g: h = (b - r) / d + 2; break;
          case b: h = (r - g) / d + 4; break;
          default: h = 0; break;
      }
      h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100, a };
}

export function hslToHex(h: number, s: number, l: number): string {
  h = h % 360;
  s = s / 100;
  l = l / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  
  let r = 0, g = 0, b = 0;

  if (0 <= h && h < 60) {
      r = c; g = x; b = 0;
  } else if (60 <= h && h < 120) {
      r = x; g = c; b = 0;
  } else if (120 <= h && h < 180) {
      r = 0; g = c; b = x;
  } else if (180 <= h && h < 240) {
      r = 0; g = x; b = c;
  } else if (240 <= h && h < 300) {
      r = x; g = 0; b = c;
  } else if (300 <= h && h < 360) {
      r = c; g = 0; b = x;
  }

  const rgb = [
      Math.round((r + m) * 255),
      Math.round((g + m) * 255),
      Math.round((b + m) * 255)
  ];

  return "#" + rgb.map(x => x.toString(16).padStart(2, '0')).join('');
}

export function hslToRgba(h: number, s: number, l: number, a: number = 1): { r: number; g: number; b: number; a: number } {
  h = h % 360;
  s = s / 100;
  l = l / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  
  let r = 0, g = 0, b = 0;

  if (0 <= h && h < 60) {
      r = c; g = x; b = 0;
  } else if (60 <= h && h < 120) {
      r = x; g = c; b = 0;
  } else if (120 <= h && h < 180) {
      r = 0; g = c; b = x;
  } else if (180 <= h && h < 240) {
      r = 0; g = x; b = c;
  } else if (240 <= h && h < 300) {
      r = x; g = 0; b = c;
  } else if (300 <= h && h < 360) {
      r = c; g = 0; b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
    a
  };
}

export function rgbToHsla(r: number, g: number, b: number, a: number = 1): { h: number; s: number; l: number; a: number } {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s, l;

  l = (max + min) / 2;

  if (max === min) {
      h = s = 0; // achromatic
  } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      
      switch (max) {
          case r: h = (g - b) / d + (g < b ? 6 : 0); break;
          case g: h = (b - r) / d + 2; break;
          case b: h = (r - g) / d + 4; break;
          default: h = 0; break;
      }
      h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100, a };
}

// Generate analogous colors
export function generateAnalogousColors(baseColor: { h: number; s: number; l: number; a: number }, numColors: number): Array<{ color: { h: number; s: number; l: number; a: number }; x: number; y: number; radius: number }> {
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