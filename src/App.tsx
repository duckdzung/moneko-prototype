import { createBrowserRouter, RouterProvider } from 'react-router';
import { PrototypeApp } from './app/PrototypeApp';
import { NavigationGuard } from './app/NavigationGuard';
import { RouteScreen } from './app/RouteScreen';
import { recurringPath, reportsPath, routes } from './app/routes';
import { LocaleProvider } from '@/shared/i18n/locale';
import type { Locale } from '@/shared/i18n/locale';

const router = createBrowserRouter([{
  path: routes.overview,
  element: <NavigationGuard><PrototypeApp /></NavigationGuard>,
  children: [
    { index: true, element: <RouteScreen screen="overview" /> },
    { path: routes.transactions, element: <RouteScreen screen="history" />, children: [
      { index: true, element: <></> },
      { path: recurringPath, element: <></> },
    ] },
    { path: routes.accounts, element: <RouteScreen screen="accounts" /> },
    { path: routes.settings, element: <RouteScreen screen="settings" /> },
    { path: routes.categories, element: <RouteScreen screen="categories" /> },
    { path: routes.insights, element: <RouteScreen screen="insights" /> },
    { path: reportsPath, element: <RouteScreen screen="reports" /> },
    { path: '*', element: <RouteScreen screen="notFound" /> },
  ],
}]);

function App({ initialLocale }: { initialLocale: Locale }) {
  return <LocaleProvider initialLocale={initialLocale}><RouterProvider router={router} /></LocaleProvider>;
}
export default App;
