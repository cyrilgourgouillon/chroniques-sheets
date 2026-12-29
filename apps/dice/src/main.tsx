import { createRoot } from 'react-dom/client';
import { registerServiceWorker } from '@chroniques/common';
import '@chroniques/ui/fonts.css';
import '@chroniques/ui/tokens.css';
import '@chroniques/ui/themes.css';
import '@chroniques/ui/helpers.css';
import './styles/base.css';
import '@chroniques/ui/controls.css';
import '@chroniques/dice-react/shapes.css';
import '@chroniques/dice-react/chips.css';
import '@chroniques/dice-react/results.css';
import App from './App';
import './styles/tray.css';
import './styles/panel.css';
import './styles/drawer.css';

createRoot(document.getElementById('root')!).render(<App />);
if (import.meta.env.PROD) registerServiceWorker(import.meta.env.BASE_URL);
