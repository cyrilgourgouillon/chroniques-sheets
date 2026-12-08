import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import App from './app/App';
import ErrorBoundary from './app/ErrorBoundary';
import { registerServiceWorker } from './app/lib/offline';
import { CHARACTER_ROUTE, COMBAT_ROUTE } from './app/characterRoutes';
import '../style.css';

const router = createHashRouter([{
  element: <App />,
  children: [
    { index: true, element: null },
    { path: CHARACTER_ROUTE, element: null },
    { path: COMBAT_ROUTE, id: 'combat', element: null },
    { path: '/personnages/:characterId', element: null },
    { path: '/personnages/:characterId/combat', id: 'legacy-combat', element: null },
    { path: '*', element: null },
  ],
}]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  </StrictMode>,
);

registerServiceWorker();
