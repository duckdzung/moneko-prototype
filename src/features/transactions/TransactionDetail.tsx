import { useContext } from 'react';
import type { RefObject } from 'react';
import { Wallet, X, Pencil, Copy, Trash2, Archive } from 'lucide-react';
import { Button } from '@/shared/ui/Controls';
import { trapDialogTab } from '@/shared/ui/modal-focus';
import { englishMoney, money } from '@/shared/business/money';
import { rowKind } from '@/components/accounts/account-utils';
import { AccountDirectory } from '@/components/accounts/account-directory';
import { useLocale } from '@/shared/i18n/locale';
import { historyTypeLabel, transactionAccountLabel, transactionDisplayDate } from './transaction-presentation';
import { historyCopy, transactionCopy } from './transaction-copy';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import type { getCategoryDirectory } from '@/components/categories/category-directory';

type Props = {
  detail: HistoryRow;
  detailClose: RefObject<HTMLButtonElement | null>;
  isBusy: () => boolean;
  busy: boolean;
  confirmDelete: boolean;
  setConfirmDelete: (value: boolean) => void;
  setDetail: (value: HistoryRow | null) => void;
  allHistoryCats: ReturnType<typeof getCategoryDirectory>['allHistoryCats'];
  activeAccountCount: number;
  rowAccountsActive: (row: HistoryRow) => boolean;
  populate: (row: HistoryRow, mode: 'edit' | 'duplicate') => void;
  openAdjustment: (id: string, original?: HistoryRow) => void;
  removeDetail: () => Promise<void>;
};

export function TransactionDetail({detail,detailClose,isBusy,busy,confirmDelete,setConfirmDelete,setDetail,allHistoryCats,activeAccountCount,rowAccountsActive,populate,openAdjustment,removeDetail}:Props){
  const locale = useLocale();
  const copy = historyCopy[locale].detail;
  const formCopy = transactionCopy[locale];
  const formatMoney = locale === 'en' ? englishMoney : money;
  const accountLabel = transactionAccountLabel(useContext(AccountDirectory), locale);
  const category = allHistoryCats.find(c => c.id === detail.categoryId);
  const feeCategory = allHistoryCats.find(c => c.id === detail.feeCategoryId);
  const DetailIcon = category?.Icon ?? detail.Icon ?? Wallet;
  const archived = ' · ' + formCopy.category.archived;
  const kind = rowKind(detail);
  const sign = kind === 'expense' ? '−' : kind === 'income' ? '+' : kind === 'adjustment' ? detail.amount < 0 ? '−' : '+' : '';
  return <div className="mk-overlay mk-detail-overlay" onClick={() => {
      if(isBusy())return;
      setConfirmDelete(false);
      setDetail(null);
    }}><section className="mk-detail-panel" lang={locale} role="dialog" aria-modal="true" aria-label={copy.title} onClick={e => e.stopPropagation()} onKeyDown={e => {
        trapDialogTab(e);
        if (e.key === 'Escape' && !isBusy()) {
          if (confirmDelete) setConfirmDelete(false);else setDetail(null);
        }
      }}>
        <div className="mk-section"><h2>{copy.title}</h2><button ref={detailClose} aria-label={copy.close} onClick={() => {
            if(isBusy())return;
            setConfirmDelete(false);
            setDetail(null);
          }}><X size={24} /></button></div>
        <div className="mk-detail-hero">
          <span className={'mk-icon ' + (category?.tone ?? 'oat')}><DetailIcon size={28} /></span>
          <span>{historyTypeLabel(kind, locale)}</span>
          <strong className={kind === 'expense' ? 'redText' : kind === 'income' ? 'greenText' : ''}>{sign}{formatMoney(Math.abs(detail.amount))}</strong>
        </div>
        <dl className="mk-detail-fields">
          {kind === 'transfer' ? <>
            <dt>{formCopy.source}</dt><dd>{accountLabel(detail.source)}</dd>
            <dt>{formCopy.target}</dt><dd>{accountLabel(detail.target)}</dd>
            <dt>{copy.fee}</dt><dd>{formatMoney(detail.fee ?? 0)}</dd>
            {!!detail.fee && <><dt>{formCopy.feeCategory}</dt><dd>{feeCategory?.path ?? '—'}{feeCategory?.archived ? archived : ''}</dd></>}
          </> : <>
            <dt>{formCopy.account}</dt><dd>{accountLabel(detail.account)}</dd>
            {kind !== 'adjustment' && <><dt>{formCopy.category.label}</dt><dd>{category?.path ?? detail.name}{category?.archived ? archived : ''}</dd></>}
          </>}
          <dt>{formCopy.date}</dt><dd>{transactionDisplayDate(detail.date, locale)}</dd>
          <dt>{copy.note}</dt><dd>{detail.note || '—'}</dd>
        </dl>
        {!rowAccountsActive(detail) ? <>
          <p className="mk-warning"><Archive size={18} />{copy.readOnly}</p>
          {kind !== 'adjustment' && <div className="mk-detail-actions">
            <button disabled={!activeAccountCount || kind === 'transfer' && activeAccountCount < 2} onClick={() => populate(detail, 'duplicate')}><Copy size={18} />{copy.duplicate}</button>
            <small>{copy.duplicateHint}</small>
          </div>}
        </> : confirmDelete ? <div className="mk-delete-confirm" role="alert">
          <h3>{copy.confirmTitle}</h3>
          <p>{kind === 'adjustment' ? copy.confirmAdjustment : copy.confirmTransaction}</p>
          <div className="mk-detail-actions">
            <button onClick={() => setConfirmDelete(false)}>{copy.cancel}</button>
            <Button variant="danger" loading={busy} onClick={removeDetail}>{copy.confirm}</Button>
          </div>
        </div> : <div className="mk-detail-actions">
          <Button variant="primary" onClick={() => kind === 'adjustment' ? openAdjustment(detail.account, detail) : populate(detail, 'edit')}><Pencil size={18} /> {copy.edit}</Button>
          {kind !== 'adjustment' && <button onClick={() => populate(detail, 'duplicate')}><Copy size={18} /> {copy.duplicate}</button>}
          <button className="mk-detail-delete" onClick={() => setConfirmDelete(true)}><Trash2 size={18} /> {copy.delete}</button>
        </div>}
      </section></div>;
}
