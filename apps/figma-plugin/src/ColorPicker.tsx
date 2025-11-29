import React from 'react';

interface ColorPickerProps {
  color: { h: number; s: number; l: number; a: number };
  onChange: (color: { h: number; s: number; l: number; a: number }) => void;
  onClose: () => void;
}

const ColorPicker: React.FC<ColorPickerProps> = ({ color, onChange, onClose }) => {
  const handleHueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const h = parseInt(e.target.value);
    onChange({ ...color, h });
  };

  const handleSaturationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const s = parseInt(e.target.value);
    onChange({ ...color, s });
  };

  const handleLightnessChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const l = parseInt(e.target.value);
    onChange({ ...color, l });
  };

  const handleAlphaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const a = parseFloat(e.target.value);
    onChange({ ...color, a });
  };

  return (
    <div style={{
      position: 'absolute',
      background: 'var(--figma-color-bg-secondary)',
      border: '1px solid var(--figma-color-border)',
      borderRadius: '6px',
      padding: '12px',
      zIndex: 1000,
      minWidth: '200px'
    }}>
      <div style={{ marginBottom: '8px' }}>
        <label style={{ display: 'block', fontSize: '11px', marginBottom: '4px' }}>Hue</label>
        <input
          type="range"
          min="0"
          max="360"
          value={color.h}
          onChange={handleHueChange}
          style={{ width: '100%' }}
        />
        <span style={{ fontSize: '11px' }}>{Math.round(color.h)}</span>
      </div>
      
      <div style={{ marginBottom: '8px' }}>
        <label style={{ display: 'block', fontSize: '11px', marginBottom: '4px' }}>Saturation</label>
        <input
          type="range"
          min="0"
          max="100"
          value={color.s}
          onChange={handleSaturationChange}
          style={{ width: '100%' }}
        />
        <span style={{ fontSize: '11px' }}>{Math.round(color.s)}%</span>
      </div>
      
      <div style={{ marginBottom: '8px' }}>
        <label style={{ display: 'block', fontSize: '11px', marginBottom: '4px' }}>Lightness</label>
        <input
          type="range"
          min="0"
          max="100"
          value={color.l}
          onChange={handleLightnessChange}
          style={{ width: '100%' }}
        />
        <span style={{ fontSize: '11px' }}>{Math.round(color.l)}%</span>
      </div>
      
      <div style={{ marginBottom: '12px' }}>
        <label style={{ display: 'block', fontSize: '11px', marginBottom: '4px' }}>Alpha</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={color.a}
          onChange={handleAlphaChange}
          style={{ width: '100%' }}
        />
        <span style={{ fontSize: '11px' }}>{Math.round(color.a * 100)}%</span>
      </div>
      
      <button onClick={onClose} style={{
        background: 'var(--figma-color-bg-brand)',
        color: 'var(--figma-color-text-onbrand)',
        border: 'none',
        borderRadius: '4px',
        padding: '6px 12px',
        fontSize: '11px',
        cursor: 'pointer',
        width: '100%'
      }}>
        Done
      </button>
    </div>
  );
};

export default ColorPicker;