import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, useRouteError } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { registerServiceWorker } from '@chroniques/common';
import App from './app/App';
import ErrorBoundary from './app/error/ErrorBoundary';
import ErrorScreen from './app/error/ErrorScreen';
import { CHARACTER_ROUTE } from './app/characterRoutes';
import '../style.css';

/** Without one, the router shows its own page, meant for developers. */
function RouteError() {
  return <ErrorScreen error={useRouteError()} />;
}

const router = createHashRouter([{
  element: <ErrorBoundary><App /></ErrorBoundary>,
  errorElement: <RouteError />,
  children: [
    { index: true, element: null },
    { path: CHARACTER_ROUTE, element: null },
    // Links kept from older versions: the app turns them into the current one.
    { path: `${CHARACTER_ROUTE}/combat`, element: null },
    { path: '/personnages/:characterId', element: null },
    { path: '/personnages/:characterId/combat', element: null },
    { path: '*', element: null },
  ],
}]);

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  </StrictMode>,
);

if (import.meta.env.PROD) registerServiceWorker(import.meta.env.BASE_URL);
