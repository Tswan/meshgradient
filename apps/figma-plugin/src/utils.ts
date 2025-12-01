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