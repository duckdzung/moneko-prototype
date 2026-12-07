import { NekoMascot } from '@/shared/brand/Brand';
import { useState, useRef, useEffect, useId } from 'react';
import { Button } from '@/shared/ui/Controls';
import { useLocale } from '@/shared/i18n/locale';
import type { Locale } from '@/shared/i18n/locale';
import { ArrowLeftRight, X, SlidersHorizontal, Pencil, Trash2, Ellipsis, Archive, ArchiveRestore } from 'lucide-react';
import type { PrototypeAccount } from '@/components/accounts/AccountForms';
import { belongsToAccount } from '@/components/accounts/account-utils';
import type { AccountAction } from '@/components/accounts/account-utils';
import { accountCopy, accountAmount, accountCountMessage } from '@/components/accounts/account-copy';
import { isoDate } from '@/components/transactions/transaction-utils';
import { useAccountDirectory } from '@/components/accounts/account-directory';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { transactionDisplayDate } from '@/features/transactions/transaction-presentation';

export function AccountDetail({ account, balance, rows, successMessage, onClose, onSelectTransaction, onTransfer, onEdit, onAdjust, onAction }: {
  account: PrototypeAccount;
  balance: number;
  rows: HistoryRow[];
  successMessage?: { text: string; lang: Locale };
  onClose: () => void;
  onSelectTransaction: (r: HistoryRow) => void;
  onTransfer: (id: string) => void;
  onEdit: () => void;
  onAdjust: (id: string) => void;
  onAction: (action: AccountAction) => void;
}) {
  const locale = useLocale();
  const { detail: copy, common, action, adjustment, form, types } = accountCopy[locale];
  const format = accountAmount(locale);
  const { accountLabel, accountOptions } = useAccountDirectory(locale);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const titleId = useId();
  const menuId = useId();
  const triggerId = useId();
  const panel = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const optionsRoot = useRef<HTMLDivElement>(null);
  const optionsTrigger = useRef<HTMLButtonElement>(null);
  const editAction = useRef<HTMLButtonElement>(null);
  const menuItems = () => Array.from(optionsRoot.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
  const closeOptions = (restoreFocus = false) => {
    setOptionsOpen(false);
    if (restoreFocus) optionsTrigger.current?.focus();
  };
  useEffect(() => {
    if (!optionsOpen) return;
    menuItems()[0]?.focus();
    const outside = (event: PointerEvent) => {
      // Backdrop clicks are handled by the overlay so one click dismisses only one layer.
      if (panel.current?.contains(event.target as Node) && !optionsRoot.current?.contains(event.target as Node)) setOptionsOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [optionsOpen]);
  useEffect(() => {
    const previous = document.activeElement;
    closeButton.current?.focus();
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, []);
  const history = rows.filter(r => belongsToAccount(r, account.value)).sort((a, b) => isoDate(b.date).localeCompare(isoDate(a.date)));
  const days = [...new Set(history.map(r => r.date))];
  return <div className="mk-overlay mk-detail-overlay" onClick={() => optionsOpen ? closeOptions(true) : onClose()}>
    <section ref={panel} className="mk-detail-panel mk-account-detail" role="dialog" lang={locale} aria-modal="true" aria-labelledby={titleId} onClick={e => e.stopPropagation()} onKeyDown={e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (optionsOpen) { closeOptions(true); return; }
        onClose();
      }
      if (e.key === 'Tab') {
        const focusable = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]') ?? []);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first && last) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last && first) { e.preventDefault(); first.focus(); }
      }
    }}>
      <div className="mk-section mk-account-detail-header">
        <h2 id={titleId}>{copy.title}</h2>
        <div className="mk-account-header-actions">
          <div className="mk-account-overflow" ref={optionsRoot} onBlur={e => {
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOptionsOpen(false);
          }}>
            <button type="button" ref={optionsTrigger} id={triggerId} className="mk-account-overflow-trigger" aria-label={copy.options} aria-haspopup="menu" aria-expanded={optionsOpen} aria-controls={optionsOpen ? menuId : undefined} onClick={() => optionsOpen ? closeOptions(true) : setOptionsOpen(true)} onKeyDown={e => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOptionsOpen(true); }
            }}><Ellipsis size={24} aria-hidden="true" /></button>
            {optionsOpen && <div id={menuId} role="menu" aria-labelledby={triggerId} className="mk-account-overflow-menu" onKeyDown={e => {
              if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeOptions(true); }
              else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
                e.preventDefault();
                const items = menuItems();
                const index = items.findIndex(item => item === document.activeElement);
                const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
                items[next]?.focus();
              }
              else if (e.key === 'Tab') {
                e.preventDefault();
                e.stopPropagation();
                setOptionsOpen(false);
                if (e.shiftKey) optionsTrigger.current?.focus();
                else closeButton.current?.focus();
              }
            }}>
              {!account.archived && <><button type="button" role="menuitem" tabIndex={-1} ref={editAction} className="mk-account-overflow-item" onClick={() => { closeOptions(); onEdit(); }}><Pencil size={18} aria-hidden="true" />{form.edit}</button>
              <button type="button" role="menuitem" tabIndex={-1} className="mk-account-overflow-item" onClick={() => { closeOptions(); onAction('archive'); }}><Archive size={18} />{action.archive.title}</button></>}
              {account.archived && <button type="button" role="menuitem" tabIndex={-1} className="mk-account-overflow-item" onClick={() => { closeOptions(); onAction('restore'); }}><ArchiveRestore size={18} />{action.restore.title}</button>}
              <button type="button" role="menuitem" tabIndex={-1} className="mk-account-overflow-item mk-account-destructive" onClick={() => { closeOptions(); onAction('delete'); }}><Trash2 size={18} />{action.delete.title}</button>
            </div>}
          </div>
          <button type="button" ref={closeButton} className="mk-account-detail-close" aria-label={copy.close} onClick={onClose}><X size={24} /></button>
        </div>
      </div>
      {successMessage && <div role="status" lang={successMessage.lang} className="mk-message mk-neko-success"><NekoMascot mood="happy" className="mk-neko-toast" />{successMessage.text}</div>}
      <div className="mk-detail-hero mk-account-hero">
        <span className={'mk-icon ' + account.tone}><account.Icon size={28} /></span>
        <h3>{accountLabel(account.value)}</h3>
        <small>{common.currentBalance}</small>
        <strong className={balance < 0 ? 'redText' : ''}>{format(balance)}</strong>
      </div>
      <dl className="mk-detail-fields"><dt>{common.accountType}</dt><dd>{types[account.type]}</dd><dt>{copy.currency}</dt><dd>VND</dd><dt>{common.openingBalance}</dt><dd>{format(account.openingBalance)}</dd>{account.note && <><dt>{copy.note}</dt><dd>{account.note}</dd></>}</dl>
      {account.archived ? <><p className="mk-warning"><Archive size={18} />{copy.archivedWarning}</p><Button type="button" variant="primary" onClick={() => onAction('restore')}><ArchiveRestore size={18} />{action.restore.title}</Button></> : <div className="mk-account-primary-actions"><Button type="button" variant="primary" disabled={accountOptions.length < 2} onClick={() => onTransfer(account.value)}><ArrowLeftRight size={18} />{copy.transfer}</Button>{accountOptions.length < 2 && <small>{copy.transferDisabled}</small>}<button type="button" className="mk-account-adjust-action" onClick={() => onAdjust(account.value)}><SlidersHorizontal size={18} />{adjustment.create}</button></div>}
      <section className="mk-account-history">
        <div className="mk-section"><h2>{copy.history}</h2><small>{accountCountMessage(copy.count, history.length)}</small></div>
        {days.length ? days.map(day => <div className="mk-account-history-day" key={day}>
          <h3>{transactionDisplayDate(day, locale)}</h3>
          {history.filter(r => r.date === day).map(r => <TransactionRow key={r.id} r={r} accountId={account.value} locale={locale} onSelect={onSelectTransaction} />)}
        </div>) : <div className="mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h3>{copy.emptyTitle}</h3><p>{copy.emptyDescription}</p></div>}
      </section>
    </section>
  </div>;
}
