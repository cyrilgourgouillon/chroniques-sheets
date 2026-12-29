import { createRoot } from 'react-dom/client';
import { registerServiceWorker } from '@chroniques/common';
import '@chroniques/dice-react/tokens.css';
import '@chroniques/dice-react/shapes.css';
import '@chroniques/dice-react/results.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/marcellus/latin-400.css';
import App from './App';
import './styles/base.css';
import './styles/tray.css';
import './styles/panel.css';
import './styles/drawer.css';

createRoot(document.getElementById('root')!).render(<App />);
if (import.meta.env.PROD) registerServiceWorker(import.meta.env.BASE_URL);
