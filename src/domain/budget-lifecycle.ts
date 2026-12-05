// DUC-9: budget lifecycle over explicit Vietnam business dates.
// Configuration snapshots are stored; spend is always derived from current ledger rows.
import { budgetPeriod, nextBudgetPeriod, projectBudget, validateBudgetFilter } from './budget.js';
import type { BudgetCycle, BudgetFilter, BudgetPeriod, BudgetProjection, BudgetScope } from './budget.js';
import { validDate } from '../components/transactions/transaction-utils.js';
import type { CategoryRecord } from '../components/categories/category-utils.js';
import type { TransactionDto } from '../api/contracts.js';

export type BudgetConfiguration = { name: string; limit: number; filter: BudgetFilter };
export type BudgetPeriodRecord = BudgetPeriod & BudgetConfiguration;
export type BudgetSeries = {
  id: string;
  cycle: BudgetCycle;
  repeating: boolean;
  stopped?: true;
  periods: readonly BudgetPeriodRecord[];
};
export type BudgetSchedule = { cycle: BudgetCycle; custom?: BudgetPeriod };
export type BudgetDraft = BudgetConfiguration & {
  cycle: BudgetCycle;
  repeating: boolean;
  custom?: BudgetPeriod;
};

function copyScope(scope: BudgetScope): BudgetScope {
  return scope.mode==='all'?{mode:'all'}:{mode:'selected',ids:[...scope.ids]};
}
function copyConfiguration(config: BudgetConfiguration): BudgetConfiguration {
  const name=config.name.trim();
  if(!name||!Number.isSafeInteger(config.limit)||config.limit<=0||validateBudgetFilter(config.filter)){
    throw new RangeError('Tên, hạn mức hoặc phạm vi ngân sách không hợp lệ.');
  }
  return {name,limit:config.limit,filter:{accounts:copyScope(config.filter.accounts),categories:copyScope(config.filter.categories)}};
}

export function createBudgetSeries(id: string,draft: BudgetDraft,businessDay: string): BudgetSeries {
  if(!id.trim())throw new RangeError('Mã ngân sách không hợp lệ.');
  if(draft.cycle==='custom'&&draft.repeating)throw new RangeError('Kỳ tùy chỉnh không lặp lại.');
  if(draft.cycle!=='custom'&&draft.custom!==undefined)throw new RangeError('Ngày tùy chỉnh không áp dụng cho chu kỳ lịch.');
  const period=budgetPeriod(draft.cycle,businessDay,draft.custom);
  return {id,cycle:draft.cycle,repeating:draft.repeating,periods:[{...period,...copyConfiguration(draft)}]};
}

// Pure, idempotent catch-up: materialize only periods that have begun.
// Preserve every ended period's name, limit and selected IDs; no rollover.
// Caller commits the returned series atomically with other ledger changes.
export function advanceBudgetSeries(series: BudgetSeries,businessDay: string): BudgetSeries {
  if(!validDate(businessDay))throw new RangeError('Ngày nghiệp vụ không hợp lệ.');
  if(!series.periods.length)throw new RangeError('Ngân sách không có kỳ.');
  if(!series.repeating)return series;
  if(series.cycle==='custom')throw new RangeError('Kỳ tùy chỉnh không lặp lại.');
  let last=series.periods[series.periods.length-1];
  if(last.end>=businessDay)return series;
  const added: BudgetPeriodRecord[]=[];
  while(last.end<businessDay){
    // Guard pathological catch-up; never silently discard history or partially apply.
    if(added.length>=5000)throw new RangeError('Quá nhiều kỳ ngân sách cần xử lý.');
    const period=nextBudgetPeriod(series.cycle,last);
    last={...period,...copyConfiguration(last)};
    added.push(last);
  }
  return {...series,periods:[...series.periods,...added]};
}

// Ended periods are immutable. Replace only the last current/upcoming period;
// changing its calendar/custom dates must preserve ordered, nonoverlapping history.
export function editActiveBudgetConfiguration(series: BudgetSeries,config: BudgetConfiguration,businessDay: string,schedule?: BudgetSchedule): BudgetSeries {
  const advanced=advanceBudgetSeries(series,businessDay);
  const last=advanced.periods[advanced.periods.length-1];
  if(businessDay>last.end)throw new RangeError('Không thể chỉnh sửa kỳ ngân sách đã kết thúc.');
  const cycle=schedule?.cycle??advanced.cycle;
  if(schedule&&cycle!=='custom'&&schedule.custom!==undefined)throw new RangeError('Ngày tùy chỉnh không áp dụng cho chu kỳ lịch.');
  const period=schedule?budgetPeriod(cycle,businessDay,schedule.custom):{start:last.start,end:last.end};
  const history=advanced.periods.slice(0,-1);
  const previous=history[history.length-1];
  if(previous&&period.start<=previous.end)throw new RangeError('Kỳ mới chồng lấn hoặc đứng trước kỳ đã kết thúc. Hãy tạo ngân sách mới.');
  const next={...period,...copyConfiguration(config)};
  return {...advanced,cycle,repeating:cycle==='custom'?false:advanced.repeating,periods:[...history,next]};
}

// Explicit account references, including frozen historical filters. All-account
// scope is dynamic and does not block deletion. Archive policy is unchanged.
export function budgetAccountDeleteReason(budgets: readonly BudgetSeries[],accountId: string): string {
  const references=budgets.filter(b=>b.periods.some(p=>p.filter.accounts.mode==='selected'&&p.filter.accounts.ids.includes(accountId)));
  if(!references.length)return '';
  const names=[...new Set(references.map(b=>b.periods[b.periods.length-1].name))];
  return 'Tài khoản còn được ngân sách tham chiếu: '+names.join('; ')+'. Đổi phạm vi ngân sách trước khi xóa. Nếu còn tham chiếu ở kỳ đã kết thúc, hãy lưu trữ tài khoản hoặc xóa ngân sách liên quan.';
}

export function stopBudgetRepeat(series: BudgetSeries,businessDay: string): BudgetSeries {
  const advanced=advanceBudgetSeries(series,businessDay);
  return advanced.repeating?{...advanced,repeating:false,stopped:true}:advanced;
}

export type BudgetPeriodView = BudgetPeriodRecord & BudgetProjection & { phase: 'upcoming'|'current'|'ended' };
export function projectBudgetSeries(series: BudgetSeries,businessDay: string,rows: readonly TransactionDto[],categories: CategoryRecord[]): BudgetPeriodView[] {
  const advanced=advanceBudgetSeries(series,businessDay);
  return advanced.periods.map(record=>({
    ...record,
    ...projectBudget(record.limit,record,record.filter,rows,categories),
    phase:businessDay<record.start?'upcoming':businessDay>record.end?'ended':'current',
  }));
}

/** Explicit selected category references, including immutable historical periods.
 * Only a current/upcoming, non-stopped budget blocks archive. History still
 * blocks deletion/type change via the existing category reference policy.
 * Selecting a parent is a reference to that parent; descendants are dynamic.
 */
export function budgetCategoryReferences(budgets: readonly BudgetSeries[],businessDay: string) {
  return budgets.flatMap(b=>b.periods.flatMap((p,i)=>p.filter.categories.mode==='all'?[]:[{
    name:p.name,active:i===b.periods.length-1&&!b.stopped&&p.end>=businessDay,
    allCategories:false,categoryIds:[...p.filter.categories.ids],
  }]));
}
