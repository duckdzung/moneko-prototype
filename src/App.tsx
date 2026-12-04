import { Theme } from './settings/types';
import { OverviewResponsive } from './components/generated/OverviewResponsive';

const theme: Theme = 'light';

function App() {
  function setTheme(theme: Theme) {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  setTheme(theme);

  return (
    <>
      <OverviewResponsive />
    </>
  ); // %EXPORT_STATEMENT%
}

export default App;
