import { useState } from 'react';
import { Button } from '@/shared/ui/Controls';
import { Wallet, Plus, ChevronRight, ChevronDown, Archive } from 'lucide-react';
import { accountTypes } from '@/components/accounts/account-utils';
import { accountCopy, accountAmount, accountCountMessage, accountCountPlaceholder } from '@/components/accounts/account-copy';
import { useAccountDirectory } from '@/components/accounts/account-directory';
import { NekoMascot } from '@/shared/brand/Brand';
import { useLocale } from '@/shared/i18n/locale';

export function AccountsList({ balances, total, onSelect, onAdd }: {
  balances: Record<string, number>;
  total: number;
  onSelect: (id: string) => void;
  onAdd: () => void;
}) {
  const locale = useLocale();
  const { list: copy, common, form, types } = accountCopy[locale];
  const format = accountAmount(locale);
  const { accountOptions, allAccountOptions } = useAccountDirectory(locale);
  const [showArchived, setShowArchived] = useState(false);
  const archived = allAccountOptions.filter(a => a.archived);
  return <div className="mk-accounts" lang={locale}>
    <section className="mk-accounts-total" aria-label={copy.totalLabel}>
      <div className="mk-balance-data">
        <span className="mk-eyebrow"><Wallet size={20} />{copy.totalHeading}</span>
        <strong>{format(total)}</strong>
        <small>{accountCountMessage(copy.summary, accountOptions.length)}</small>
      </div>
      <NekoMascot mood="calm" className="mk-neko-balance" />
    </section>
    <div className="mk-account-list-actions"><Button type="button" variant="primary" onClick={onAdd}><Plus size={18} />{form.add}</Button></div>
    {!accountOptions.length && <div className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>{copy.emptyTitle}</h2><p>{copy.emptyDescription}</p></div>}
    <div className="mk-account-groups">
      {accountTypes.map(type => {
        const accounts = accountOptions.filter(a => a.type === type);
        if (!accounts.length) return null;
        const subtotal = accounts.reduce((sum, a) => sum + (balances[a.value] ?? 0), 0);
        return <section key={type} className="mk-card mk-account-group" aria-label={copy.groups[type]}>
          <div className="mk-account-group-heading">
            <div><h2>{copy.groups[type]}</h2><small>{accountCountMessage(copy.count, accounts.length)}</small></div>
            <strong className={subtotal < 0 ? 'redText' : ''}>{format(subtotal)}</strong>
          </div>
          {accounts.map(a => <button type="button" className="mk-account-row" key={a.value} onClick={() => onSelect(a.value)}><span className="sr-only">{copy.viewAccount}{' '}</span>
            <span className={'mk-icon ' + a.tone}><a.Icon size={22} /></span>
            <span className="mk-account-row-name"><b>{a.label}</b><small>{common.currentBalance}</small></span>
            <strong className={(balances[a.value] ?? 0) < 0 ? 'redText' : ''}>{format(balances[a.value] ?? 0)}</strong>
            <ChevronRight size={18} className="mk-account-chevron" />
          </button>)}
        </section>;
      })}
    </div>
    {archived.length > 0 && <section className="mk-card mk-account-archived">
      <button type="button" className="mk-archived-trigger" aria-expanded={showArchived} onClick={() => setShowArchived(v => !v)}><Archive size={20} /><span>{accountCountPlaceholder(copy.archived, archived.length)}</span><ChevronDown size={18} /></button>
      {showArchived && archived.map(a => <button type="button" key={a.value} className="mk-account-row" onClick={() => onSelect(a.value)}><span className={'mk-icon ' + a.tone}><a.Icon size={22} /></span><span className="mk-account-row-name"><b>{a.label}</b><small>{types[a.type]}</small></span><strong>{format(balances[a.value] ?? 0)}</strong><ChevronRight size={18} className="mk-account-chevron" /></button>)}
    </section>}
  </div>;
}
