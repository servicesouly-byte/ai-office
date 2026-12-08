import '@fontsource-variable/cairo';
import './index.css';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { controller, director, world } from './sim/controller';
import { store } from './sim/store';
import { activeRenderer } from './ui/Scene';

// a small handle for the browser tests and for looking inside from the console
declare global {
  interface Window {
    __office: unknown;
  }
}
window.__office = {
  store,
  controller,
  world,
  director,
  get renderer() {
    return activeRenderer;
  },
};

createRoot(document.getElementById('root')!).render(<App />);
