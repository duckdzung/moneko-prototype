import { Button } from '@/shared/ui/Controls';
import { useLocale } from '@/shared/i18n/locale';
import { reportCopy } from './report-copy';
import styles from './Reports.module.css';

export function InsightsTabs({active,onChange}:{active:'budgets'|'reports';onChange:(tab:'budgets'|'reports')=>void}){
  const locale = useLocale();
  const copy = reportCopy[locale];
  return <div role="group" aria-label={copy.insights} lang={locale} className={styles.tabs}>
    <Button variant={active==='budgets'?'primary':'plain'} aria-current={active==='budgets'?'page':undefined} onClick={()=>onChange('budgets')}>{copy.budgets}</Button>
    <Button variant={active==='reports'?'primary':'plain'} aria-current={active==='reports'?'page':undefined} onClick={()=>onChange('reports')}>{copy.reports}</Button>
  </div>;
}
