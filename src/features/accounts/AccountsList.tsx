import { useState } from 'react';
import { Button } from '@/shared/ui/Controls';
import { Wallet, Plus, ChevronRight, ChevronDown, Archive } from 'lucide-react';
import { accountGroups, accountTypeLabel } from '@/components/accounts/account-utils';
import { money } from '@/shared/business/money';
import { AccountDirectory, useAccountDirectory } from '@/components/accounts/account-directory';
import { NekoMascot } from '@/shared/brand/Brand';

export function AccountsList({ balances, total, onSelect, onAdd }: {
  balances: Record<string, number>;
  total: number;
  onSelect: (id: string) => void;
  onAdd: () => void;
}) {
  const { accountOptions, allAccountOptions } = useAccountDirectory();
  const [showArchived, setShowArchived] = useState(false);
  const archived = allAccountOptions.filter(a => a.archived);
  return <div className="mk-accounts">
    <section className="mk-accounts-total" aria-label="Tổng số dư tài khoản">
      <div className="mk-balance-data">
        <span className="mk-eyebrow"><Wallet size={20} />Tổng số dư</span>
        <strong>{money(total)}</strong>
        <small>{accountOptions.length} tài khoản · Số dư hiện tại</small>
      </div>
      <NekoMascot mood="calm" className="mk-neko-balance" />
    </section>
    <div className="mk-account-list-actions"><Button type="button" variant="primary" onClick={onAdd}><Plus size={18} />Thêm tài khoản</Button></div>
    {!accountOptions.length && <div className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>Chưa có tài khoản hoạt động</h2><p>Thêm tài khoản hoặc khôi phục tài khoản đã lưu trữ.</p></div>}
    <div className="mk-account-groups">
      {accountGroups.map(group => {
        const accounts = accountOptions.filter(a => a.type === group.type);
        if (!accounts.length) return null;
        const subtotal = accounts.reduce((sum, a) => sum + (balances[a.value] ?? 0), 0);
        return <section key={group.type} className="mk-card mk-account-group" aria-label={group.label}>
          <div className="mk-account-group-heading">
            <div><h2>{group.label}</h2><small>{accounts.length} tài khoản</small></div>
            <strong className={subtotal < 0 ? 'redText' : ''}>{money(subtotal)}</strong>
          </div>
          {accounts.map(a => <button type="button" className="mk-account-row" key={a.value} onClick={() => onSelect(a.value)} aria-label={'Xem tài khoản ' + a.label + ', số dư ' + money(balances[a.value] ?? 0)}>
            <span className={'mk-icon ' + a.tone}><a.Icon size={22} /></span>
            <span className="mk-account-row-name"><b>{a.label}</b><small>Số dư hiện tại</small></span>
            <strong className={(balances[a.value] ?? 0) < 0 ? 'redText' : ''}>{money(balances[a.value] ?? 0)}</strong>
            <ChevronRight size={18} className="mk-account-chevron" />
          </button>)}
        </section>;
      })}
    </div>
    {archived.length > 0 && <section className="mk-card mk-account-archived">
      <button type="button" className="mk-archived-trigger" aria-expanded={showArchived} onClick={() => setShowArchived(v => !v)}><Archive size={20} /><span>Tài khoản đã lưu trữ ({archived.length})</span><ChevronDown size={18} /></button>
      {showArchived && archived.map(a => <button type="button" key={a.value} className="mk-account-row" onClick={() => onSelect(a.value)}><span className={'mk-icon ' + a.tone}><a.Icon size={22} /></span><span className="mk-account-row-name"><b>{a.label}</b><small>{accountTypeLabel(a.type)}</small></span><strong>{money(balances[a.value] ?? 0)}</strong><ChevronRight size={18} className="mk-account-chevron" /></button>)}
    </section>}
  </div>;
}

