import { useOutletContext } from 'react-router';
import type { ScreenKey, Screens } from './routes';

// Root owns the single ledger/controller. Only the matched screen mounts.
export function RouteScreen({ screen }: { screen: ScreenKey }) {
  const screens = useOutletContext<Screens>();
  return <>{screens[screen]}</>;
}
