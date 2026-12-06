import { Button } from '@/shared/ui/Controls';
import styles from './Reports.module.css';

export function InsightsTabs({active,onChange}:{active:'budgets'|'reports';onChange:(tab:'budgets'|'reports')=>void}){
  return <div role="group" aria-label="Phân tích" className={styles.tabs}>
    <Button variant={active==='budgets'?'primary':'plain'} aria-current={active==='budgets'?'page':undefined} onClick={()=>onChange('budgets')}>Ngân sách</Button>
    <Button variant={active==='reports'?'primary':'plain'} aria-current={active==='reports'?'page':undefined} onClick={()=>onChange('reports')}>Báo cáo</Button>
  </div>;
}
