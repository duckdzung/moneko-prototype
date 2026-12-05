import type { RefObject } from 'react';
import { Wallet, X, Pencil, Copy, Trash2, Archive } from 'lucide-react';
import { Button } from '@/shared/ui/Controls';
import { trapDialogTab } from '@/shared/ui/modal-focus';
import { money } from '@/shared/business/money';
import { rowKind } from '@/components/accounts/account-utils';
import { historyTypes } from './transaction-presentation';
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
  accountLabel: (id?: string) => string;
  activeAccountCount: number;
  rowAccountsActive: (row: HistoryRow) => boolean;
  populate: (row: HistoryRow, mode: 'edit' | 'duplicate') => void;
  openAdjustment: (id: string, original?: HistoryRow) => void;
  removeDetail: () => Promise<void>;
};

export function TransactionDetail({detail,detailClose,isBusy,busy,confirmDelete,setConfirmDelete,setDetail,allHistoryCats,accountLabel,activeAccountCount,rowAccountsActive,populate,openAdjustment,removeDetail}:Props){
  const DetailIcon = allHistoryCats.find(c => c.id === detail.categoryId)?.Icon ?? detail.Icon ?? Wallet;
  return <div className="mk-overlay mk-detail-overlay" onClick={() => {
      if(isBusy())return;
      setConfirmDelete(false);
      setDetail(null);
    }}><section className="mk-detail-panel" role="dialog" aria-modal="true" aria-label="Chi tiết giao dịch" onClick={e => e.stopPropagation()} onKeyDown={e => {
        trapDialogTab(e);
        if (e.key === 'Escape' && !isBusy()) {
          if (confirmDelete) setConfirmDelete(false);else setDetail(null);
        }
      }}><div className="mk-section"><h2>Chi tiết giao dịch</h2><button ref={detailClose} aria-label="Đóng chi tiết" onClick={() => {
            if(isBusy())return;
            setConfirmDelete(false);
            setDetail(null);
          }}><X size={24} /></button></div><div className="mk-detail-hero"><span className={'mk-icon ' + (allHistoryCats.find(c => c.id === detail.categoryId)?.tone ?? 'oat')}><DetailIcon size={28} /></span><span>{historyTypes.find(t => t.id === rowKind(detail))?.label}</span><strong className={rowKind(detail) === 'expense' ? 'redText' : rowKind(detail) === 'income' ? 'greenText' : ''}>{rowKind(detail) === 'expense' ? '−' : rowKind(detail) === 'income' ? '+' : rowKind(detail) === 'adjustment' ? detail.amount < 0 ? '−' : '+' : ''}{money(Math.abs(detail.amount))}</strong></div><dl className="mk-detail-fields">{rowKind(detail) === 'transfer' ? <><dt>Tài khoản nguồn</dt><dd>{accountLabel(detail.source)}</dd><dt>Tài khoản đích</dt><dd>{accountLabel(detail.target)}</dd><dt>Phí chuyển tiền</dt><dd>{money(detail.fee ?? 0)}</dd>{!!detail.fee && <><dt>Danh mục phí</dt><dd>{allHistoryCats.find(c => c.id === detail.feeCategoryId)?.path ?? '—'}{allHistoryCats.find(c => c.id === detail.feeCategoryId)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}</> : <><dt>Tài khoản</dt><dd>{accountLabel(detail.account)}</dd>{rowKind(detail) !== 'adjustment' && <><dt>Danh mục</dt><dd>{allHistoryCats.find(c => c.id === detail.categoryId)?.path ?? detail.name}{allHistoryCats.find(c => c.id === detail.categoryId)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}</>}<dt>Ngày giao dịch</dt><dd>{detail.date}</dd><dt>Ghi chú</dt><dd>{detail.note || '—'}</dd></dl>{!rowAccountsActive(detail) ? <><p className="mk-warning"><Archive size={18} />Giao dịch chỉ đọc. Khôi phục tất cả tài khoản liên quan trước khi chỉnh sửa hoặc xóa.</p>{rowKind(detail)!=='adjustment'&&<div className="mk-detail-actions"><button disabled={!activeAccountCount||rowKind(detail)==='transfer'&&activeAccountCount<2} onClick={()=>populate(detail,'duplicate')}><Copy size={18}/>Sao chép</button><small>Chọn lại tài khoản đang hoạt động trong bản sao.</small></div>}</> : confirmDelete ? <div className="mk-delete-confirm" role="alert"><h3>Xóa giao dịch này?</h3><p>{rowKind(detail) === 'adjustment' ? 'Khoản chênh lệch sẽ được hoàn tác khỏi số dư. Không ảnh hưởng thu chi hoặc ngân sách. Không thể hoàn tác thao tác xóa.' : 'Số dư và tổng thu chi sẽ được tính lại. Không thể hoàn tác.'}</p><div className="mk-detail-actions"><button onClick={() => setConfirmDelete(false)}>Hủy</button><Button variant="danger" loading={busy} onClick={removeDetail}>Xác nhận xóa</Button></div></div> : <div className="mk-detail-actions"><Button variant="primary" onClick={() => rowKind(detail) === 'adjustment' ? openAdjustment(detail.account, detail) : populate(detail, 'edit')}><Pencil size={18} /> Chỉnh sửa</Button>{rowKind(detail) !== 'adjustment' && <button onClick={() => populate(detail, 'duplicate')}><Copy size={18} /> Sao chép</button>}<button className="mk-detail-delete" onClick={() => setConfirmDelete(true)}><Trash2 size={18} /> Xóa giao dịch</button></div>}</section></div>;
}
