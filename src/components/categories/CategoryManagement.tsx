import { useContext, useState, useId } from 'react';
import { Archive, ArrowLeft, ChevronDown, ChevronRight, Tags } from 'lucide-react';
import { CategoryDirectory } from './category-directory';
import type { CategoryItem, CategoryNode } from './category-directory';
import type { CategoryType } from './category-utils';
import './CategoryManagement.css';

export function SettingsEntry({ onCategories }: { onCategories: () => void }) {
  return <section className="mk-category-page" aria-label="Cài đặt">
    <div className="mk-card mk-settings-card">
      <h2>Quản lý</h2>
      <button type="button" className="mk-settings-entry" onClick={onCategories}>
        <span className="mk-icon oat"><Tags size={22} aria-hidden="true" /></span>
        <span className="mk-category-copy"><b>Danh mục</b><small>Quản lý danh mục thu nhập và chi tiêu</small></span>
        <ChevronRight size={20} aria-hidden="true" />
      </button>
    </div>
  </section>;
}

function CategoryIcon({ item }: { item: CategoryItem }) {
  return <span className={'mk-icon ' + item.tone}><item.Icon size={20} aria-hidden="true" /></span>;
}

function CategoryGroup({ group }: { group: CategoryNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const children = (group.children ?? []).filter(c => !c.archived);
  const label = children.length + ' danh mục con';
  const content = <><CategoryIcon item={group} /><span className="mk-category-copy"><b>{group.value}</b><small>{label}</small></span></>;
  return <div className="mk-category-group">
    {children.length ? <button type="button" className="mk-category-parent-row" aria-label={group.value + ', ' + label} aria-expanded={open} aria-controls={id} onClick={() => setOpen(v => !v)}>
      {content}{open ? <ChevronDown size={20} aria-hidden="true" /> : <ChevronRight size={20} aria-hidden="true" />}
    </button> : <div className="mk-category-parent-row">{content}</div>}
    {children.length > 0 && <ul id={id} className="mk-category-child-list" hidden={!open}>
      {children.map(c => <li key={c.id}><CategoryIcon item={c} /><span>{c.value}</span></li>)}
    </ul>}
  </div>;
}

export function CategoryManagement({ onBack }: { onBack: () => void }) {
  const { expenses, incomes, allHistoryCats } = useContext(CategoryDirectory);
  const [type, setType] = useState<CategoryType>('expense');
  const [archivedOpen, setArchivedOpen] = useState(false);
  const archiveId = useId();
  const groups = (type === 'expense' ? expenses : incomes).filter(g => !g.archived);
  const archived = allHistoryCats.filter(c => c.type === type && c.archived);
  const switchType = (next: CategoryType) => {
    setType(next);
    setArchivedOpen(false);
  };

  return <section className="mk-category-page" aria-label="Quản lý danh mục">
    <button type="button" className="mk-category-back" onClick={onBack}><ArrowLeft size={18} aria-hidden="true" />Cài đặt</button>
    <div className="mk-category-type-tabs" role="group" aria-label="Loại danh mục">
      <button type="button" aria-pressed={type === 'expense'} className={type === 'expense' ? 'chosen' : ''} onClick={() => switchType('expense')}>Chi tiêu</button>
      <button type="button" aria-pressed={type === 'income'} className={type === 'income' ? 'chosen' : ''} onClick={() => switchType('income')}>Thu nhập</button>
    </div>
    <div className="mk-category-list-heading"><h2>Danh mục hoạt động</h2><small>{groups.length} nhóm</small></div>
    <div className="mk-card mk-category-tree" key={type} aria-label="Danh mục hoạt động">
      {groups.length ? groups.map(group => <CategoryGroup key={group.id} group={group} />) : <div className="mk-category-list-empty"><Tags size={28} aria-hidden="true" /><p>Chưa có danh mục hoạt động.</p></div>}
    </div>
    <section className="mk-card mk-category-archive">
      <button type="button" className="mk-category-archive-trigger" aria-expanded={archivedOpen} aria-controls={archiveId} onClick={() => setArchivedOpen(v => !v)}>
        <Archive size={20} aria-hidden="true" /><span>Danh mục đã lưu trữ ({archived.length})</span>{archivedOpen ? <ChevronDown size={20} aria-hidden="true" /> : <ChevronRight size={20} aria-hidden="true" />}
      </button>
      <div id={archiveId} hidden={!archivedOpen}>
        {archived.length ? <ul className="mk-category-archive-list">{archived.map(c => <li key={c.id}><CategoryIcon item={c} /><span className="mk-category-copy"><b>{c.path}</b><small>Đã lưu trữ</small></span></li>)}</ul> : <p className="mk-category-archive-empty">Chưa có danh mục đã lưu trữ.</p>}
      </div>
    </section>
  </section>;
}
