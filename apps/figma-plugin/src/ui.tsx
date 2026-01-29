import ReactDOM from 'react-dom/client';
import { App } from './App';

// Module scripts are deferred, so DOM is ready when this runs
const container = document.getElementById('root');

if (container) {
  const root = ReactDOM.createRoot(container);
  root.render(<App />);

  // Tell Figma the UI is ready
  parent.postMessage({
    pluginMessage: {
      type: 'ui-ready',
      message: 'React UI loaded successfully'
    }
  }, '*');
}
