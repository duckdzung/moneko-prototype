import { Button } from '@/shared/ui/Controls';
import styles from './Reports.module.css';

export function InsightsTabs({active,onChange}:{active:'budgets'|'reports';onChange:(tab:'budgets'|'reports')=>void}){
  return <div role="group" aria-label="Phân tích" className={styles.tabs}>
    <Button aria-current={active==='budgets'?'page':undefined} onClick={()=>onChange('budgets')}>Ngân sách</Button>
    <Button aria-current={active==='reports'?'page':undefined} onClick={()=>onChange('reports')}>Báo cáo</Button>
  </div>;
}
