# Mesh Gradient Figma Plugin

A Figma plugin for creating beautiful mesh gradients using WebGL. This plugin is based on the Framer plugin but adapted for the Figma environment.

## Features

- **Interactive Gradient Preview**: Real-time WebGL-powered mesh gradient preview
- **Color Management**: Add, remove, and edit gradient colors with HSL color picker
- **Random Generation**: Generate random analogous color schemes
- **Direct Application**: Apply gradients directly to selected objects or create new shapes
- **Click to Add**: Click on the gradient preview to add new color points

## Installation & Development

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build the plugin:**
   ```bash
   npm run build
   ```

3. **Development mode (watch):**
   ```bash
   npm run dev
   ```

### Loading in Figma

1. Open Figma Desktop
2. Go to **Plugins** → **Development** → **Import plugin from manifest...**
3. Select the `manifest.json` file in this directory
4. The plugin will appear in your plugins list

## Usage

1. **Open the plugin** from the Plugins menu
2. **Preview gradients** in the canvas area
3. **Randomize colors** using the "Randomize" button to generate new color schemes
4. **Edit colors** by clicking on color swatches to open the color picker
5. **Add colors** by clicking anywhere on the gradient preview
6. **Remove colors** by clicking the × button next to each color
7. **Apply gradients** by clicking "Apply" - this will:
   - Apply to selected objects (if any are selected)
   - Create a new rectangle with the gradient (if nothing is selected)

## How it Works

The plugin uses:
- **WebGL** for real-time gradient rendering with custom fragment shaders
- **TWGL.js** for WebGL utilities and shader management
- **React** for the user interface
- **Figma Plugin API** for creating and applying fills to objects

The mesh gradient algorithm:
1. Places color points at specified coordinates
2. Uses elliptical distance calculations for natural blending
3. Applies Perlin noise for organic texture
4. Renders to a canvas and exports as image data
5. Creates Figma image fills from the generated gradients

## File Structure

```
src/
├── code.ts              # Main plugin logic (Figma API)
├── ui.tsx              # React UI entry point
├── App.tsx             # Main UI component
├── ColorPicker.tsx     # Color picker component
├── util.ts             # Utility functions
├── ui.html             # HTML template
└── shaders/
    ├── vertexShader.glsl    # WebGL vertex shader
    └── fragmentShader.glsl  # WebGL fragment shader
```

## Development Notes

- The plugin generates dynamic fragment shaders based on the number of colors
- WebGL rendering happens in the UI thread and image data is passed to the main thread
- Colors are stored in HSL format for better manipulation
- The gradient preview updates in real-time as colors change

## Building for Production

```bash
npm run build
```

This creates optimized bundles in the `dist/` directory that can be packaged for distribution.

## Troubleshooting

- **WebGL not supported**: Ensure you're running a modern browser/Figma version
- **Plugin not loading**: Check the browser console for errors and ensure all dependencies are built
- **Performance issues**: Reduce the number of gradient colors for better performance

## License

Based on the Framer Mesh Gradient plugin. Check the root project for licensing information.