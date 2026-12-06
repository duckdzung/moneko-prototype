import type { ReactNode } from 'react';
import { LayoutDashboard, ArrowLeftRight, Wallet, ChartNoAxesCombined, Settings, Plus } from 'lucide-react';
import { Logo } from '@/shared/brand/Brand';
import { useLocale } from '@/shared/i18n/locale';
import type { Locale } from '@/shared/i18n/locale';
import { IconButton } from '@/shared/ui/Controls';
import { productSurfaceClass } from '@/styles/product-surface';
import type { AppView, RouteId } from './routes';
import { shellCopy } from './shell-copy';

const nav = [
  { route: 'overview', Icon: LayoutDashboard },
  { route: 'transactions', Icon: ArrowLeftRight },
  { route: 'accounts', Icon: Wallet },
  { route: 'insights', Icon: ChartNoAxesCombined },
] as const;

export function AppShell({ view, show, open, currentMonthNumber, currentYear, children, overlays, contentLang }: {
  view: AppView;
  show: (view: RouteId) => void;
  open: () => void;
  currentMonthNumber: string;
  currentYear: string;
  children: ReactNode;
  overlays: ReactNode;
  contentLang?: Locale;
}) {
  const locale = useLocale();
  const copy = shellCopy[locale];
  const settingsActive = view === 'settings' || view === 'categories';
  const mainClass = view === 'transactions' ? 'mk-history-main' : view === 'accounts' ? 'mk-accounts-main' : 'mk-overview-main';
  const navButton = ({ route, Icon }: typeof nav[number], mobile: boolean) =>
    <button key={route} className={view === route ? 'active' : ''} aria-current={view === route ? 'page' : undefined} onClick={() => show(route)}>
      <Icon size={mobile ? 24 : 20} />{mobile ? <span>{copy.title[route]}</span> : copy.title[route]}
    </button>;

  return <div className={productSurfaceClass}>
    <aside className="mk-side">
      <Logo /><p className="mk-tag" lang="en">Money made simple.</p>
      <nav>{nav.map(item => navButton(item, false))}</nav>
      <button className={'mk-settings' + (settingsActive ? ' active' : '')} aria-current={settingsActive ? 'page' : undefined} onClick={() => show('settings')}>
        <Settings size={20} />{copy.title.settings}
      </button>
    </aside>
    {/* The untranslated routes inherit Vietnamese without adding a layout wrapper. */}
    <main className={'mk-main ' + mainClass} lang={contentLang ?? (view === 'notFound' ? locale : 'vi')}>
      <header lang={locale}>
        <div>
          <div className="mk-mobile">
            <Logo /><IconButton aria-label={copy.title.settings} aria-current={settingsActive ? 'page' : undefined} onClick={() => show('settings')}><Settings size={24} /></IconButton>
          </div>
          <h1>{copy.title[view]}</h1>
          <p>{view === 'overview' ? copy.overviewDescription(Number(currentMonthNumber), currentYear) : copy.description[view]}</p>
        </div>
        <button className="mk-primary mk-desktop" onClick={open}><Plus size={20} />{copy.addTransaction}</button>
      </header>
      {children}
      <footer lang={locale}>{copy.footer}</footer>
    </main>
    <nav className="mk-bottom">
      {nav.slice(0, 2).map(item => navButton(item, true))}
      <button className="mk-add" aria-label={copy.addTransaction} onClick={open}><Plus size={26} /></button>
      {nav.slice(2).map(item => navButton(item, true))}
    </nav>
    {overlays}
  </div>;
}
