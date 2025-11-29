import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

console.log('UI script loaded');

// Listen for messages from the main thread
window.onmessage = (event) => {
  const { type, ...data } = event.data.pluginMessage || {};
  
  if (type === 'selection-changed') {
    // Handle selection changes if needed
    console.log('Selection changed:', data);
  }
};

// Initialize the React app
console.log('Looking for root container...');
const container = document.getElementById('root');
console.log('Container found:', container);

if (container) {
  try {
    console.log('Creating React root...');
    const root = createRoot(container);
    console.log('Rendering App component...');
    root.render(<App />);
    console.log('App rendered successfully');
  } catch (error) {
    console.error('Error rendering app:', error);
    // Fallback: show a simple message
    container.innerHTML = '<div style="padding: 20px;">Error loading plugin. Check console.</div>';
  }
} else {
  console.error('Root container not found!');
}