import { NekoMascot } from '@/shared/brand/Brand';
import { useState, useRef, useEffect, useId } from 'react';
import { Button } from '@/shared/ui/Controls';
import type { Locale } from '@/shared/i18n/locale';
import { ArrowLeftRight, X, SlidersHorizontal, Pencil, Trash2, Ellipsis, Archive, ArchiveRestore } from 'lucide-react';
import type { PrototypeAccount } from '@/components/accounts/AccountForms';
import { accountTypeLabel, belongsToAccount } from '@/components/accounts/account-utils';
import type { AccountAction } from '@/components/accounts/account-utils';
import { money } from '@/shared/business/money';
import { isoDate } from '@/components/transactions/transaction-utils';
import { useAccountDirectory } from '@/components/accounts/account-directory';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { TransactionRow } from '@/features/transactions/TransactionRow';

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
  const { accountLabel, accountOptions } = useAccountDirectory();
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
    <section ref={panel} className="mk-detail-panel mk-account-detail" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={e => e.stopPropagation()} onKeyDown={e => {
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
        <h2 id={titleId}>Chi tiết tài khoản</h2>
        <div className="mk-account-header-actions">
          <div className="mk-account-overflow" ref={optionsRoot} onBlur={e => {
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOptionsOpen(false);
          }}>
            <button type="button" ref={optionsTrigger} id={triggerId} className="mk-account-overflow-trigger" aria-label="Tùy chọn tài khoản" aria-haspopup="menu" aria-expanded={optionsOpen} aria-controls={optionsOpen ? menuId : undefined} onClick={() => optionsOpen ? closeOptions(true) : setOptionsOpen(true)} onKeyDown={e => {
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
              {!account.archived && <><button type="button" role="menuitem" tabIndex={-1} ref={editAction} className="mk-account-overflow-item" onClick={() => { closeOptions(); onEdit(); }}><Pencil size={18} aria-hidden="true" />Chỉnh sửa tài khoản</button>
              <button type="button" role="menuitem" tabIndex={-1} className="mk-account-overflow-item" onClick={() => { closeOptions(); onAction('archive'); }}><Archive size={18} />Lưu trữ tài khoản</button></>}
              {account.archived && <button type="button" role="menuitem" tabIndex={-1} className="mk-account-overflow-item" onClick={() => { closeOptions(); onAction('restore'); }}><ArchiveRestore size={18} />Khôi phục tài khoản</button>}
              <button type="button" role="menuitem" tabIndex={-1} className="mk-account-overflow-item mk-account-destructive" onClick={() => { closeOptions(); onAction('delete'); }}><Trash2 size={18} />Xóa tài khoản</button>
            </div>}
          </div>
          <button type="button" ref={closeButton} className="mk-account-detail-close" aria-label="Đóng chi tiết tài khoản" onClick={onClose}><X size={24} /></button>
        </div>
      </div>
      {successMessage && <div role="status" lang={successMessage.lang} className="mk-message mk-neko-success"><NekoMascot mood="happy" className="mk-neko-toast" />{successMessage.text}</div>}
      <div className="mk-detail-hero mk-account-hero">
        <span className={'mk-icon ' + account.tone}><account.Icon size={28} /></span>
        <h3>{accountLabel(account.value)}</h3>
        <small>Số dư hiện tại</small>
        <strong className={balance < 0 ? 'redText' : ''}>{money(balance)}</strong>
      </div>
      <dl className="mk-detail-fields"><dt>Loại tài khoản</dt><dd>{accountTypeLabel(account.type)}</dd><dt>Tiền tệ</dt><dd>VND</dd><dt>Số dư ban đầu</dt><dd>{money(account.openingBalance)}</dd>{account.note && <><dt>Ghi chú</dt><dd>{account.note}</dd></>}</dl>
      {account.archived ? <><p className="mk-warning"><Archive size={18} />Tài khoản đã lưu trữ. Khôi phục trước khi ghi nhận hoặc chỉnh sửa giao dịch.</p><Button type="button" variant="primary" onClick={() => onAction('restore')}><ArchiveRestore size={18} />Khôi phục tài khoản</Button></> : <div className="mk-account-primary-actions"><Button type="button" variant="primary" disabled={accountOptions.length < 2} onClick={() => onTransfer(account.value)}><ArrowLeftRight size={18} />Chuyển tiền</Button>{accountOptions.length < 2 && <small>Chuyển tiền cần ít nhất 2 tài khoản hoạt động.</small>}<button type="button" className="mk-account-adjust-action" onClick={() => onAdjust(account.value)}><SlidersHorizontal size={18} />Điều chỉnh số dư</button></div>}
      <section className="mk-account-history">
        <div className="mk-section"><h2>Lịch sử giao dịch</h2><small>{history.length} giao dịch</small></div>
        {days.length ? days.map(day => <div className="mk-account-history-day" key={day}>
          <h3>{day}</h3>
          {history.filter(r => r.date === day).map(r => <TransactionRow key={r.id} r={r} accountId={account.value} onSelect={onSelectTransaction} />)}
        </div>) : <div className="mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h3>Chưa có giao dịch</h3><p>Giao dịch của tài khoản này sẽ xuất hiện tại đây.</p></div>}
      </section>
    </section>
  </div>;
}
