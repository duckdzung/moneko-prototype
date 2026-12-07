import { historyTypes, historyTypeLabel, transactionAccountLabel, transactionDisplayDate } from './transaction-presentation';
import { historyCopy, transactionCopy } from './transaction-copy';
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Button } from '@/shared/ui/Controls';
import { ChevronRight, X, ChevronDown, Check, Search, Calendar, SlidersHorizontal } from 'lucide-react';
import { summarizeRows } from '@/components/accounts/account-utils';
import { compatibleCategory as categoryTypeMatches } from '@/components/categories/category-utils';
import { CategoryDirectory } from '@/components/categories/category-directory';
import { CategorySelector } from '@/shared/business/Selectors';
import { englishMoney, money, prettyDate } from '@/shared/business/money';
import { useLocale } from '@/shared/i18n/locale';
import { businessDate as localDate, isoDate, validDate, filterTransactions, feeMatches } from '@/components/transactions/transaction-utils';
import type { TransactionFilter as HistoryFilter } from '@/components/transactions/transaction-utils';
import type { Rule, RecurringAction } from '@/components/recurring/recurring-utils';
import { AccountDirectory } from '@/components/accounts/account-directory';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { NekoMascot } from '@/shared/brand/Brand';
import { Recurring } from '@/features/recurring/Recurring';
import type { RecurringError } from '@/features/recurring/recurring-copy';

const emptyFilter = (): HistoryFilter => ({
  type: 'all',
  accounts: [],
  category: '',
  range: false,
  from: localDate(),
  to: localDate()
});
export function History({
  rows,
  onAdd,
  onSelect,
  rules,
  onRuleAction,
  feePreference,
  onFeePreference,
  tab,
  onTabChange
}: {
  tab: 'history' | 'recurring';
  onTabChange: (tab: 'history' | 'recurring') => void;
  feePreference: string;
  onFeePreference: (id:string) => void;
  rows: HistoryRow[];
  onAdd: () => void;
  onSelect: (r: HistoryRow) => void;
  rules: Rule[];
  onRuleAction:(action:RecurringAction)=>Promise<RecurringError | null>;
}) {
  const locale = useLocale();
  const copy = historyCopy[locale];
  const formCopy = transactionCopy[locale];
  const formatMoney = locale === 'en' ? englishMoney : money;
  const accountOptions = React.useContext(AccountDirectory);
  const accountLabel = transactionAccountLabel(accountOptions, locale);
  const { categories, expenses, incomes, allHistoryCats } = React.useContext(CategoryDirectory);
  const [month, setMonth] = useState(localDate().slice(0, 7)),
    [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>(emptyFilter);
  const [draft, setDraft] = useState<HistoryFilter>(emptyFilter);
  const [filterOpen, setFilterOpen] = useState(false);
  const [monthOpen, setMonthOpen] = useState(false),
    [pickerYear, setPickerYear] = useState(Number(month.slice(0, 4)));
  const monthRoot = useRef<HTMLDivElement>(null),
    monthButton = useRef<HTMLButtonElement>(null);
  const custom = filter.range,
    from = filter.from,
    to = filter.to;
  const validDraft = !draft.range || validDate(draft.from) && validDate(draft.to) && draft.from <= draft.to;
  const closeMonth = () => {
    setMonthOpen(false);
    monthButton.current?.focus();
  };
  useEffect(() => {
    if (!monthOpen) return;
    const outside = (e: PointerEvent) => {
      if (!monthRoot.current?.contains(e.target as Node)) setMonthOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [monthOpen]);
  const selectMonth = (m: string) => {
    setMonth(m);
    setFilter(old => ({
      ...old,
      range: false
    }));
    closeMonth();
  };
  const periodLabel = custom
    ? `${transactionDisplayDate(prettyDate(from), locale)} – ${transactionDisplayDate(prettyDate(to), locale)}`
    : copy.monthYear(copy.month(Number(month.slice(5))), month.slice(0, 4));
  const filterRoot = useRef<HTMLDivElement>(null),
    filterTrigger = useRef<HTMLButtonElement>(null),
    filterPanel = useRef<HTMLDivElement>(null),
    scrollRef = useRef<HTMLDivElement>(null);
  const historyScroll = useRef(0);
  useLayoutEffect(() => {
    setFilterOpen(false); setMonthOpen(false);
    if (tab === 'history' && scrollRef.current) scrollRef.current.scrollTop = historyScroll.current;
  }, [tab]);
  const count = Number(filter.type !== 'all') + Number(filter.accounts.length > 0) + Number(!!filter.category) + Number(custom);
  const closeFilter = () => {
    setFilterOpen(false);
    filterTrigger.current?.focus();
  };
  const openFilter = () => {
    setDraft({
      ...filter,
      accounts: [...filter.accounts]
    });
    setFilterOpen(true);
  };
  useEffect(() => {
    if (!filterOpen) return;
    filterPanel.current?.focus();
    const outside = (e: PointerEvent) => {
      if (!filterRoot.current?.contains(e.target as Node)) setFilterOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [filterOpen]);
  useEffect(() => {
    historyScroll.current = 0;
    scrollRef.current?.scrollTo({
      top: 0
    });
  }, [month, custom, from, to, query, filter]);
  const shift = (n: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(d.toISOString().slice(0, 7));
    setFilter(old => ({
      ...old,
      range: false
    }));
  };
  const visible = filterTransactions(rows,month,query,filter,categories);
  const { income, expense } = summarizeRows(visible, r => feeMatches(r, filter, categories));
  const days = [...new Set(visible.map(r => r.date))];
  const selectedCategory = allHistoryCats.find(c => c.id === filter.category);
  const dayHeading = (day: string) => {
    const date = transactionDisplayDate(day, locale);
    if (isoDate(day) === localDate()) return `${formCopy.today}, ${date}`;
    if (isoDate(day) === localDate(-1)) return `${formCopy.yesterday}, ${date}`;
    return date;
  };
  return <div className="mk-history" lang={locale}><div className="mk-history-tabs"><button className={tab === 'history' ? 'active' : ''} onClick={() => onTabChange('history')}>{copy.history}</button><button className={tab === 'recurring' ? 'active' : ''} onClick={() => onTabChange('recurring')}>{copy.recurring}</button></div>{tab === 'recurring' ? <Recurring rules={rules} rows={rows} onAction={onRuleAction} onSelect={onSelect} feePreference={feePreference} onFeePreference={onFeePreference} /> : <>
 <section className="mk-card mk-history-period"><div className="mk-period-bar mk-period-compact"><button type="button" aria-label={copy.previousMonth} disabled={custom} onClick={() => shift(-1)}><ChevronRight size={20} style={{
              transform: 'rotate(180deg)'
            }} /></button><div className="mk-month-root" ref={monthRoot}><button ref={monthButton} className="mk-month-button" aria-label={`${copy.chooseMonth}: ${periodLabel}`} aria-expanded={monthOpen} onClick={() => {
              setPickerYear(Number(month.slice(0, 4)));
              setMonthOpen(v => !v);
            }}><Calendar size={18} /><span>{periodLabel}</span><ChevronDown size={16} /></button>{monthOpen && <><div className="mk-month-scrim" onClick={closeMonth} /><div className="mk-month-popover" role="dialog" aria-label={copy.chooseMonth} onKeyDown={e => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  closeMonth();
                }
              }}><div className="mk-month-year"><button aria-label={copy.previousYear} onClick={() => setPickerYear(y => y - 1)}><ChevronRight size={18} style={{
                      transform: 'rotate(180deg)'
                    }} /></button><strong>{pickerYear}</strong><button aria-label={copy.nextYear} onClick={() => setPickerYear(y => y + 1)}><ChevronRight size={18} /></button></div><div className="mk-month-grid">{Array.from({
                    length: 12
                  }, (_, i) => i + 1).map(m => {
                    const v = String(pickerYear) + '-' + String(m).padStart(2, '0');
                    return <button key={m} aria-pressed={!custom && month === v} className={!custom && month === v ? 'chosen' : ''} onClick={() => selectMonth(v)}>{copy.month(m)}</button>;
                  })}</div><button className="mk-month-now" onClick={() => selectMonth(localDate().slice(0, 7))}>{copy.currentMonth}</button></div></>}</div><button type="button" aria-label={copy.nextMonth} disabled={custom} onClick={() => shift(1)}><ChevronRight size={20} /></button></div><div className="mk-history-totals"><div><small>{formCopy.types.income}</small><strong className="greenText">{formatMoney(income)}</strong></div><div><small>{copy.spending}</small><strong className="redText">{formatMoney(expense)}</strong></div></div></section>
 <div className="mk-history-toolbar"><div className="mk-history-search"><Search size={18} /><input aria-label={copy.search} placeholder={copy.searchPlaceholder} value={query} onChange={e => setQuery(e.target.value)} />{query && <button aria-label={formCopy.category.clearSearch} onClick={() => setQuery('')}><X size={18} /></button>}</div>
 <div ref={filterRoot} className="mk-filter-anchor"><button ref={filterTrigger} className={'mk-filter-trigger ' + (count ? 'chosen' : '')} aria-label={count ? copy.activeFilters(count) : copy.filter} aria-expanded={filterOpen} aria-controls="mk-filter-panel" onClick={() => filterOpen ? closeFilter() : openFilter()}><SlidersHorizontal size={20} /><span>{copy.filter}</span>{count > 0 && <b className="mk-filter-count">{count}</b>}</button>
 {filterOpen && <><div className="mk-filter-scrim" onClick={closeFilter} /><div id="mk-filter-panel" ref={filterPanel} tabIndex={-1} role="dialog" aria-label={copy.filterDialog} className="mk-filter-panel" onKeyDown={e => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                closeFilter();
              }
            }}><div className="mk-filter-heading"><h2>{copy.filter}</h2><button aria-label={copy.closeFilter} onClick={closeFilter}><X size={20} /></button></div>
 <div className="mk-filter-body"><div className="mk-filter-label">{copy.period}</div><div className="mk-filter-types"><button aria-pressed={!draft.range} className={!draft.range ? 'chosen' : ''} onClick={() => setDraft(old => ({
                    ...old,
                    range: false
                  }))}>{copy.viewedMonth}</button><button aria-pressed={draft.range} className={draft.range ? 'chosen' : ''} onClick={() => setDraft(old => ({
                    ...old,
                    range: true
                  }))}>{copy.customRange}</button></div>{draft.range && <div className="mk-period-range mk-filter-range"><label>{copy.from}<input type="date" value={draft.from} onChange={e => setDraft(old => ({
                      ...old,
                      from: e.target.value
                    }))} /></label><label>{copy.to}<input type="date" value={draft.to} onChange={e => setDraft(old => ({
                      ...old,
                      to: e.target.value
                    }))} /></label>{!validDraft && <p role="alert" className="redText">{copy.invalidRange}</p>}</div>}<div className="mk-filter-label">{formCopy.type}</div><div className="mk-filter-types">{historyTypes.map(t => <button key={t.id} type="button" aria-pressed={draft.type === t.id} className={draft.type === t.id ? 'chosen' : ''} onClick={() => setDraft(old => ({
                    ...old,
                    type: t.id,
                    category: categoryTypeMatches(categories, old.category, t.id) ? old.category : ''
                  }))}><t.Icon size={16} />{historyTypeLabel(t.id, locale)}</button>)}</div>
 <div className="mk-filter-label">{formCopy.account}</div><div className="mk-filter-accounts"><button type="button" aria-pressed={!draft.accounts.length} onClick={() => setDraft(old => ({
                    ...old,
                    accounts: []
                  }))}><span className={'mk-filter-checkbox ' + (!draft.accounts.length ? 'checked' : '')}>{!draft.accounts.length && <Check size={14} />}</span><span>{copy.allAccounts}</span></button>{accountOptions.map(o => <button type="button" key={o.value} aria-pressed={draft.accounts.includes(o.value)} onClick={() => setDraft(old => ({
                    ...old,
                    accounts: old.accounts.includes(o.value) ? old.accounts.filter(a => a !== o.value) : [...old.accounts, o.value]
                  }))}><span className={'mk-filter-checkbox ' + (draft.accounts.includes(o.value) ? 'checked' : '')}>{draft.accounts.includes(o.value) && <Check size={14} />}</span><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><span>{accountLabel(o.value)}</span></button>)}</div>
 {draft.type !== 'transfer' && draft.type !== 'adjustment' && <div className="mk-filter-category"><div className="mk-filter-label">{formCopy.category.label}</div>{draft.type === 'all' && <small>{copy.categoryTypes}</small>}<CategorySelector includeArchived copy={formCopy.category} key={draft.type} value={draft.category} groups={draft.type === 'income' ? incomes : draft.type === 'expense' ? expenses : [...expenses, ...incomes]} onChange={v => setDraft(old => ({
                    ...old,
                    category: v
                  }))} />{draft.category && <button className="mk-filter-clear-category" onClick={() => setDraft(old => ({
                    ...old,
                    category: ''
                  }))}>{copy.allCategories} <X size={14} /></button>}<small>{copy.parentCategoryHint}</small></div>}</div>
 <div className="mk-filter-actions"><button className="mk-filter-reset" onClick={() => setDraft(emptyFilter())}>{copy.reset}</button><Button variant="primary" disabled={!validDraft} onClick={() => {
                  setFilter({
                    ...draft,
                    accounts: draft.accounts.length === accountOptions.length ? [] : draft.accounts
                  });
                  closeFilter();
                }}>{copy.apply}</Button></div></div></>}</div></div>
 {count > 0 && <div className="mk-filter-chips">{custom && <button onClick={() => setFilter(old => ({
          ...old,
          range: false
        }))}>{copy.rangeChip}<X size={14} /></button>}{filter.type !== 'all' && <button onClick={() => setFilter(old => ({
          ...old,
          type: 'all'
        }))}>{historyTypeLabel(filter.type, locale)}<X size={14} /></button>}{filter.accounts.map(a => <button key={a} onClick={() => setFilter(old => ({
          ...old,
          accounts: old.accounts.filter(v => v !== a)
        }))}>{accountLabel(a)}<X size={14} /></button>)}{filter.category && <button onClick={() => setFilter(old => ({
          ...old,
          category: ''
        }))}>{selectedCategory?.path ?? formCopy.category.label}{selectedCategory?.archived ? ' · ' + formCopy.category.archived : ''}<X size={14} /></button>}<button className="mk-filter-clear" onClick={() => setFilter(emptyFilter())}>{copy.clearFilters}</button></div>}
 <div className="mk-history-count">{copy.count(visible.length)}</div>
 <div ref={scrollRef} onScroll={event => { historyScroll.current = event.currentTarget.scrollTop; }} className="mk-history-scroll" role="region" aria-label={copy.list} tabIndex={0}>{days.length ? days.map(day => <section className="mk-history-day" key={day}><h2>{dayHeading(day)}</h2><div className="mk-card mk-history-list">{visible.filter(r => r.date === day).map(r => <TransactionRow key={r.id} r={r} locale={locale} onSelect={onSelect} />)}</div></section>) : <section className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>{query || count ? copy.noResults : copy.empty}</h2><p>{query || count ? copy.noResultsHint : copy.emptyHint}</p><Button variant="primary" onClick={query || count ? () => {
            setQuery('');
            setFilter(emptyFilter());
          } : onAdd}>{query || count ? copy.clearFiltersAndSearch : formCopy.titles.create}</Button></section>}</div></>}</div>;
}
