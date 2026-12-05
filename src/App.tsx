import { createBrowserRouter, RouterProvider } from 'react-router';
import { PrototypeApp } from './app/PrototypeApp';
import { NavigationGuard } from './app/NavigationGuard';
import { RouteScreen } from './app/RouteScreen';

const router = createBrowserRouter([{
  path: '/',
  element: <NavigationGuard><PrototypeApp /></NavigationGuard>,
  children: [
    { index: true, element: <RouteScreen screen="overview" /> },
    { path: 'transactions', element: <RouteScreen screen="history" />, children: [
      { index: true, element: <></> },
      { path: 'recurring', element: <></> },
    ] },
    { path: 'accounts', element: <RouteScreen screen="accounts" /> },
    { path: 'settings', element: <RouteScreen screen="settings" /> },
    { path: 'settings/categories', element: <RouteScreen screen="categories" /> },
    { path: 'insights', element: <RouteScreen screen="insights" /> },
    { path: 'insights/reports', element: <RouteScreen screen="reports" /> },
    { path: '*', element: <RouteScreen screen="notFound" /> },
  ],
}]);

function App() {
  return <RouterProvider router={router} />;
}
export default App;
