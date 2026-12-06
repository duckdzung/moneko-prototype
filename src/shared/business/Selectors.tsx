import React, { useState, useRef, useEffect, useId } from 'react';
import { Wallet, CircleHelp, ChevronDown, Check, Search, X } from 'lucide-react';

export type CategoryItem = { id: string; value: string; Icon: typeof Wallet; tone: string; archived?: boolean; type: 'income' | 'expense' };
export type CategoryNode = CategoryItem & { children?: CategoryItem[] };
export type SelectOption = {
  value: string;
  label?: string;
  Icon: typeof Wallet;
  tone: string;
  group?: string;
};
export function AccountSelector({
  label,
  value,
  onChange,
  options,
  placeholder = 'Chọn tài khoản',
  emptyLabel = 'Không có tài khoản phù hợp',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  emptyLabel?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = options.find(o => o.value === value);
  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
    trigger.current?.focus();
  };
  const show = () => {
    if (!options.length) return;
    setActive(Math.max(0, options.findIndex(o => o.value === value)));
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => {
    if (open) document.getElementById(id + '-' + active)?.scrollIntoView({
      block: 'nearest'
    });
  }, [open, active, id]);
  return <div ref={root} className="mk-select-field" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
  }}>
 <span id={id + '-label'} className="mk-select-label">{label}</span>
 <button ref={trigger} type="button" disabled={!options.length} role="combobox" aria-labelledby={id + '-label'} aria-describedby={id + '-value'} aria-expanded={open && options.length > 0} aria-controls={open && options.length ? id + '-list' : undefined} aria-haspopup="listbox" aria-activedescendant={open && options.length ? id + '-' + Math.min(active, options.length - 1) : undefined} className={'mk-select-trigger ' + (open ? 'is-open' : '')} onClick={() => open ? setOpen(false) : show()} onKeyDown={e => {
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) show();else if (options.length) setActive(i => (i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
      } else if (open && (e.key === 'Home' || e.key === 'End')) {
        e.preventDefault();
        setActive(e.key === 'Home' ? 0 : options.length - 1);
      } else if (open && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (options[active]) choose(options[active].value);
      } else if (e.key === 'Tab') setOpen(false);
    }}>
 {selected ? <><span className={'mk-select-icon ' + selected.tone}><selected.Icon size={18} /></span><span id={id + '-value'} className="mk-select-copy">{selected.group && <small>{selected.group}</small>}{selected.label ?? selected.value}</span></> : <><span className="mk-select-icon oat"><CircleHelp size={18} /></span><span id={id + '-value'} className="mk-select-placeholder">{options.length ? placeholder : emptyLabel}</span></>}<ChevronDown size={18} className={'mk-select-chevron ' + (open ? 'flipped' : '')} /></button>
 {open && options.length > 0 && <div id={id + '-list'} role="listbox" aria-labelledby={id + '-label'} className="mk-select-menu">{options.map((o, i) => <div key={o.value} id={id + '-' + i} role="option" aria-selected={o.value === value} className={'mk-select-option ' + (active === i ? 'highlight ' : '') + (o.value === value ? 'chosen' : '')} onMouseEnter={() => setActive(i)} onMouseDown={e => e.preventDefault()} onClick={() => choose(o.value)}><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><span className="mk-select-copy">{o.group && <small>{o.group}</small>}{o.label ?? o.value}</span>{o.value === value && <Check size={18} className="mk-select-check" />}</div>)}</div>}
 </div>;
}
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const defaultCategoryCopy = {
  label: 'Danh mục',
  placeholder: 'Chọn danh mục',
  search: 'Tìm danh mục',
  searchPlaceholder: 'Tìm danh mục...',
  clearSearch: 'Xóa tìm kiếm',
  noResults: 'Không tìm thấy danh mục.',
  noActive: 'Chưa có danh mục đang hoạt động.',
  archived: 'Đã lưu trữ',
  expense: 'Chi tiêu',
  income: 'Thu nhập',
  expand: (name: string) => `Mở rộng ${name}`,
  collapse: (name: string) => `Thu gọn ${name}`,
};
export function CategorySelector({
  value,
  onChange,
  groups,
  includeArchived = false,
  retainedId,
  copy = defaultCategoryCopy,
  label = copy.label,
}: {
  value: string;
  onChange: (v: string) => void;
  groups: CategoryNode[];
  includeArchived?: boolean;
  retainedId?: string;
  label?: string;
  copy?: typeof defaultCategoryCopy;
}) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(''),
    [expanded, setExpanded] = useState<string[]>([]);
  const allowed = (o: CategoryItem) => !o.archived || includeArchived || o.id === retainedId;
  const selected = groups.flatMap(g => [{ ...g, path:g.value,parentId:g.id }, ...(g.children ?? []).map(c => ({ ...c,path:g.value+' / '+c.value,parentId:g.id }))]).find(o => o.id === value && allowed(o));
  const choose = (categoryId: string) => {
    onChange(categoryId);
    setOpen(false);
    trigger.current?.focus();
  };
  const show = () => {
    setQuery('');
    setExpanded(selected ? [selected.parentId] : []);
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const q = normalize(query.trim());
  const filtered = groups.map(g => ({
    ...g,
    children: (g.children ?? []).filter(c => allowed(c) && (!q || normalize(g.value).includes(q) || normalize(c.value).includes(q)))
  })).filter(g => allowed(g) && (!q || normalize(g.value).includes(q)) || g.children.length);
  const row = (o: CategoryItem, _path: string) => <button type="button" disabled={!allowed(o)} aria-pressed={value === o.id} className={'mk-category-choice ' + (value === o.id ? 'chosen' : '')} onClick={() => choose(o.id)}><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><span className="mk-select-copy">{o.value}{o.archived && <small>{copy.archived}</small>}</span>{value === o.id && <Check size={18} className="mk-select-check" />}</button>;
  return <div className="mk-select-field" ref={root} onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
  }} onKeyDown={e => {
    if (open && e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
  }}>
 <span id={id + '-label'} className="mk-select-label">{label}</span>
 <button ref={trigger} type="button" aria-labelledby={id + '-label ' + id + '-value'} aria-expanded={open} aria-controls={open ? id + '-panel' : undefined} className={'mk-select-trigger ' + (open ? 'is-open' : '')} onClick={() => open ? setOpen(false) : show()}>{selected ? <><span className={'mk-select-icon ' + selected.tone}><selected.Icon size={18} /></span><span id={id + '-value'} className="mk-select-copy">{selected.path}{selected.archived && <small>{copy.archived}</small>}</span></> : <><span className="mk-select-icon oat"><CircleHelp size={18} /></span><span id={id + '-value'} className="mk-select-placeholder">{copy.placeholder}</span></>}<ChevronDown size={18} className={'mk-select-chevron ' + (open ? 'flipped' : '')} /></button>
 {open && <div id={id + '-panel'} className="mk-category-panel"><div className="mk-category-search"><Search size={18} /><input ref={search} aria-label={copy.search} placeholder={copy.searchPlaceholder} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
          if (e.key === 'Enter') e.preventDefault();
        }} />{query && <button type="button" aria-label={copy.clearSearch} onClick={() => {
          setQuery('');
          search.current?.focus();
        }}><X size={16} /></button>}</div><div className="mk-category-scroll">{filtered.length === 0 ? <p className="mk-category-empty">{q ? copy.noResults : copy.noActive}</p> : filtered.map((g, index) => {
          const isOpen = !!q || expanded.includes(g.id);
          return <div key={g.id}>{new Set(groups.map(item=>item.type)).size > 1 && (index === 0 || filtered[index-1].type !== g.type) && <small className="mk-category-kind-heading">{copy[g.type]}</small>}<div className="mk-category-parent">{row(g, g.value)}{g.children.length > 0 && !q && <button type="button" aria-label={(isOpen ? copy.collapse : copy.expand)(g.value)} aria-expanded={isOpen} className="mk-category-toggle" onClick={() => {
                if (!q) setExpanded(old => old.includes(g.id) ? old.filter(v => v !== g.id) : [...old, g.id]);
              }}><ChevronDown size={18} className={'mk-select-chevron ' + (isOpen ? 'flipped' : '')} /></button>}</div>{isOpen && g.children.length > 0 && <div className="mk-category-children">{g.children.map(c => <React.Fragment key={c.id}>{row(c, g.value + ' / ' + c.value)}</React.Fragment>)}</div>}</div>;
        })}</div></div>}
 </div>;
}
