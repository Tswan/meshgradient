import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';

console.log('=== UI.TSX STARTING ===');
console.log('Document ready state:', document.readyState);

function initializeUI() {
  console.log('initializeUI called');
  
  const container = document.getElementById('root');
  console.log('Container found:', container);

  if (container) {
    console.log('Creating React root...');
    try {
      const root = ReactDOM.createRoot(container);
      console.log('React root created, rendering App...');
      root.render(React.createElement(App));
      console.log('App rendered successfully');
      
      // Tell Figma the UI is ready
      parent.postMessage({
        pluginMessage: {
          type: 'ui-ready',
          message: 'React UI loaded successfully'
        }
      }, '*');
      console.log('UI ready message sent');
      
    } catch (error) {
      console.error('Error creating React root or rendering:', error);
      
      // Fallback: show error message
      container.innerHTML = `
        <div style="padding: 20px; color: var(--figma-color-text); background: var(--figma-color-bg);">
          <h2>UI Error</h2>
          <p>Failed to initialize React UI: ${error.message}</p>
          <pre style="font-size: 10px; background: var(--figma-color-bg-secondary); padding: 10px; border-radius: 4px;">${error.stack}</pre>
        </div>
      `;
    }
  } else {
    console.error('Root container not found');
  }
}

// Try multiple initialization methods
console.log('Setting up initialization methods...');

// Method 1: If DOM is already ready
if (document.readyState !== 'loading') {
  console.log('DOM already ready, initializing immediately...');
  initializeUI();
}

// Method 2: Wait for DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOMContentLoaded event fired');
  initializeUI();
});

// Method 3: Fallback timeout
setTimeout(() => {
  console.log('Timeout fallback executing...');
  if (!document.getElementById('root')?.hasChildNodes()) {
    console.log('Root is still empty, trying to initialize...');
    initializeUI();
  } else {
    console.log('Root already has content, skipping timeout init');
  }
}, 100);

console.log('=== UI.TSX SETUP COMPLETE ===');