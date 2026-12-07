import { createContext, useContext, useState, useId, useEffect, useRef } from 'react';
import type { ReactNode, KeyboardEvent } from 'react';
import { DndContext, MouseSensor, TouchSensor, useSensor, useSensors, pointerWithin, closestCenter } from '@dnd-kit/core';
import type { DragEndEvent, CollisionDetection } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { Archive, ArchiveRestore, ArrowLeft, ArrowUp, ArrowDown, ChevronDown, ChevronRight, Tags, Plus, Ellipsis, Pencil, Trash2, MoveRight, GripVertical, ListOrdered, X, Check } from 'lucide-react';
import { CategoryDirectory, categoryIcons } from './category-directory';
import type { CategoryItem } from './category-directory';
import { categoryActionReason, categoryArchiveBlockers, categoryHasReferences, categorySubtree, isCategoryActive, siblings } from './category-utils';
import type { CategoryType, CategoryRecord, CategoryReference, CategoryChange } from './category-utils';
import { categoryCopy, categoryCount, categoryFeedbackText, categoryReason, fillCategoryMessage } from './category-copy';
import type { CategoryError, CategoryFeedback } from './category-copy';
import { Button, Input, Alert } from '../../shared/ui/Controls';
import { DialogSurface } from '../../shared/ui/DialogSurface';
import { allowDiscard } from '../../shared/business/discard';
import { useDraftNavigation } from '../../shared/business/draft-navigation';
import { useLocale } from '../../shared/i18n/locale';
import styles from './CategoryPage.module.css';

export function SettingsEntry({ onCategories }: { onCategories: () => void }) {
  const locale = useLocale();
  const { settings } = categoryCopy[locale];
  return <section className={styles.page} lang={locale} aria-label={settings.label}><div className="mk-card mk-settings-card"><h2>{settings.management}</h2><button type="button" className="mk-settings-entry" onClick={onCategories}><span className="mk-icon oat"><Tags size={22} aria-hidden="true" /></span><span className="mk-category-copy"><b>{settings.categories}</b><small>{settings.description}</small></span><ChevronRight size={20} aria-hidden="true" /></button></div></section>;
}
function CategoryIcon({ item }: { item: CategoryItem }) {
  return <span className={'mk-icon ' + item.tone}><item.Icon size={20} aria-hidden="true" /></span>;
}
type Action = 'edit' | 'move' | 'archive' | 'restore' | 'delete';
type MenuOption = { id: Action | 'addChild' | 'up' | 'down'; label: string; run: () => void; destructive?: boolean; disabled?: boolean; Icon: typeof Tags };
type SortableHandle = Pick<ReturnType<typeof useSortable>, 'attributes' | 'listeners' | 'setActivatorNodeRef'> & {
  keyboardActive:boolean; keyboardKeyDown:(event:KeyboardEvent<HTMLButtonElement>)=>void; cancelKeyboard:()=>void;
};
function CategoryMenu({ name, options, sortable }: { name: string; options: MenuOption[]; sortable?: SortableHandle }) {
  const { tree, sort } = categoryCopy[useLocale()];
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const items = () => Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []);
  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return <div className="mk-category-menu-root" ref={root} onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}>
    <button type="button" {...sortable?.attributes} {...sortable?.listeners} ref={node=>{trigger.current=node;sortable?.setActivatorNodeRef(node);}} className={sortable?'mk-category-grip':undefined} aria-label={fillCategoryMessage(sortable ? sort.handle : tree.options, { name })} title={sortable ? sort.handleTitle : undefined} aria-haspopup="menu" aria-expanded={open} aria-pressed={sortable?.keyboardActive||sortable?.attributes['aria-pressed']} onKeyDown={sortable?.keyboardKeyDown} onBlur={sortable?.cancelKeyboard} onPointerDown={sortable?.cancelKeyboard} onClick={() => { if(!sortable?.keyboardActive)setOpen(v => !v); }}>{sortable?<GripVertical size={20} aria-hidden="true"/>:<Ellipsis size={20} aria-hidden="true"/>}</button>
    {open && <div role="menu" className="mk-category-menu" onKeyDown={e => {
      const buttons = items(), i = buttons.findIndex(x => x === document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); trigger.current?.focus(); }
      else if (['ArrowDown','ArrowUp','Home','End'].includes(e.key)) { e.preventDefault(); if (buttons.length) buttons[e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus(); }
    }}>{options.map(o => <button key={o.id} role="menuitem" type="button" tabIndex={-1} disabled={o.disabled} className={o.destructive ? 'redText' : ''} onClick={() => { setOpen(false); trigger.current?.focus(); o.run(); }}><o.Icon size={17} />{o.label}</button>)}</div>}
  </div>;
}
function CategoryDialog({ title, onClose, children, busy=false }: { title: string; onClose: () => void; children: ReactNode;busy?:boolean }) {
  const locale = useLocale();
  const closeButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  return <DialogSurface lang={locale} className="mk-category-dialog" aria-labelledby={titleId} onDismiss={onClose} initialFocusRef={closeButton} busy={busy}><div className="mk-section"><h2 id={titleId}>{title}</h2><Button aria-label={categoryCopy[locale].actions.close} ref={closeButton} onClick={onClose}><X size={24} /></Button></div>{children}</DialogSurface>;
}
const tones = ['oat', 'green', 'blue', 'amber', 'pink'] as const;
type SaveCategory = (change: CategoryChange) => Promise<CategoryFeedback | null>;
function CategoryForm({ initial, existing, refs, onClose, onSave }: { initial: CategoryRecord; existing: boolean; refs: CategoryReference[]; onClose: () => void; onSave: SaveCategory }) {
  const locale = useLocale();
  const { form, types, tones: toneNames, icons } = categoryCopy[locale];
  const iconNames: Record<string, string> = icons;
  const { categories, allHistoryCats } = useContext(CategoryDirectory);
  const [draft,setDraft] = useState(initial), [error,setError] = useState<CategoryFeedback | null>(null);
  const saving=useRef(false),[pending,setPending]=useState(false);
  useDraftNavigation(() => ({ dirty: JSON.stringify(draft) !== JSON.stringify(initial), busy: saving.current }));
  const locked = draft.parentId !== null || existing && categoryHasReferences(categories, initial.id, refs);
  const Icon = categoryIcons[draft.icon] ?? Tags;
  const parent = allHistoryCats.find(c => c.id === draft.parentId);
  const close = () => { if (saving.current)return; if (allowDiscard(JSON.stringify(draft), JSON.stringify(initial), () => window.confirm(form.discard))) onClose(); };
  return <CategoryDialog title={existing ? form.editTitle : form.addTitle} onClose={close} busy={pending}>
    <form className="mk-category-form" onSubmit={async e => { e.preventDefault(); if(saving.current)return;saving.current=true;setPending(true);const reason=await onSave({action:'save',record:draft});saving.current=false;setPending(false);if(reason)setError(reason); }}>
      <div className="mk-category-preview"><span className={'mk-icon ' + draft.tone}><Icon size={24}/></span><div className="mk-category-copy"><b>{draft.value.trim() || form.name}</b><small>{parent ? fillCategoryMessage(form.child, { parent: parent.value }) : form.parent}</small></div></div>
      <label>{form.name}<Input value={draft.value} onChange={e => setDraft(x => ({ ...x,value:e.target.value }))} placeholder={form.placeholder} maxLength={80}/></label>
      <div role="group" aria-label={types.label} className="mk-category-type-tabs">{(['expense','income'] as const).map(type => <button type="button" key={type} disabled={locked && draft.type !== type} aria-pressed={draft.type === type} className={draft.type === type ? 'chosen' : ''} onClick={() => setDraft(x => ({ ...x,type }))}>{types[type]}</button>)}</div>
      {locked && <small>{draft.parentId !== null ? form.requiresParentType : form.typeLocked}</small>}
      {existing && !locked && draft.type !== initial.type && <p className="mk-warning">{form.typeWarning}</p>}
      <fieldset className="mk-category-fieldset"><legend>{form.icon}</legend><div className="mk-category-icon-picker">{Object.entries(categoryIcons).map(([key,Choice]) => <button type="button" key={key} aria-label={iconNames[key]} title={iconNames[key]} aria-pressed={draft.icon === key} className={draft.icon === key ? 'chosen' : ''} onClick={() => setDraft(x => ({ ...x,icon:key }))}><Choice size={20}/></button>)}</div></fieldset>
      <fieldset className="mk-category-fieldset"><legend>{form.tone}</legend><div className="mk-category-color-picker">{tones.map(t => <button type="button" key={t} aria-label={toneNames[t]} title={toneNames[t]} aria-pressed={draft.tone === t} className={'mk-icon ' + t + (draft.tone === t ? ' chosen' : '')} onClick={() => setDraft(x => ({ ...x,tone:t }))}>{draft.tone === t && <Check size={18}/>}</button>)}</div></fieldset>
      {error && <Alert>{categoryFeedbackText(locale, error)}</Alert>}<Button variant="primary" type="submit" disabled={!draft.value.trim()} loading={pending}>{existing ? form.save : form.create}</Button>
    </form>
  </CategoryDialog>;
}
function MoveDialog({ record, onClose, onSave }: { record: CategoryRecord; onClose: () => void; onSave: SaveCategory }) {
  const locale = useLocale();
  const { move } = categoryCopy[locale];
  const [descriptionStart, descriptionEnd] = move.description.split('{name}');
  const { categories } = useContext(CategoryDirectory);
  const parents = siblings(categories, record.type, null).filter(c => c.id !== record.parentId && isCategoryActive(categories,c.id));
  const [parentId,setParentId] = useState(''),[error,setError] = useState<CategoryFeedback | null>(null);
  const saving=useRef(false),[pending,setPending]=useState(false);
  useDraftNavigation(() => ({ dirty: !!parentId, busy: saving.current }));
  return <CategoryDialog title={move.title} onClose={()=>{if(!saving.current)onClose();}} busy={pending}><p>{descriptionStart}<b>{record.value}</b>{descriptionEnd}</p><div className="mk-category-move-options" role="group" aria-label={move.group}>{parents.map(p => <button type="button" key={p.id} aria-pressed={parentId === p.id} className={parentId === p.id ? 'chosen' : ''} onClick={() => setParentId(p.id)}>{p.value}{parentId === p.id && <Check size={16}/>}</button>)}{!parents.length && <p>{move.empty}</p>}</div>{error && <Alert>{categoryFeedbackText(locale, error)}</Alert>}<Button variant="primary" disabled={!parentId} loading={pending} onClick={async () => {if(saving.current)return;saving.current=true;setPending(true);const reason=await onSave({action:'move',id:record.id,parentId});saving.current=false;setPending(false);if(reason)setError(reason); }}>{move.confirm}</Button></CategoryDialog>;
}
/* Each sibling list owns its DndContext; drag cannot change parent or type. */
const siblingCollision: CollisionDetection = args => args.pointerCoordinates ? pointerWithin(args) : closestCenter(args);
type KeyboardPick={id:string;target:string};
type KeyboardSortState={
  pick:KeyboardPick|null;
  keyDown:(id:string,event:KeyboardEvent<HTMLButtonElement>)=>void;
  cancel:(id:string)=>void;
};
const KeyboardSortContext=createContext<KeyboardSortState>({pick:null,keyDown:()=>{},cancel:()=>{}});
type SortAnnouncement =
  | { key: 'cancelled' | 'unchanged' }
  | { key: 'moved' | 'picked' | 'target'; position: number; count: number };
function SiblingSort({ ids, enabled, onReorder, children }: { ids:string[]; enabled:boolean; onReorder:(id:string,targetId:string)=>void; children:ReactNode }) {
  const { sort } = categoryCopy[useLocale()];
  // Keyboard reordering uses sibling IDs, not collision geometry. Pointer/touch continue using dnd-kit.
  const [pick,setPick]=useState<KeyboardPick|null>(null),[announcement,setAnnouncement]=useState<SortAnnouncement|null>(null);
  const sensors=useSensors(
    useSensor(MouseSensor,{activationConstraint:{distance:6}}),
    useSensor(TouchSensor,{activationConstraint:{delay:180,tolerance:8}})
  );
  const current=enabled&&pick&&ids.includes(pick.id)&&ids.includes(pick.target)?pick:null;
  const cancel=(id:string)=>{
    if(current?.id===id){setPick(null);setAnnouncement({ key: 'cancelled' });}
  };
  const keyDown=(id:string,event:KeyboardEvent<HTMLButtonElement>)=>{
    if(!enabled||!ids.includes(id))return;
    if(event.code==='Space'){
      event.preventDefault();event.stopPropagation();
      if(event.repeat)return;
      if(current?.id===id){
        setPick(null);
        if(id!==current.target){onReorder(id,current.target);setAnnouncement({ key: 'moved', position: ids.indexOf(current.target)+1, count: ids.length });}
        else setAnnouncement({ key: 'unchanged' });
      }else{
        setPick({id,target:id});setAnnouncement({ key: 'picked', position: ids.indexOf(id)+1, count: ids.length });
      }
      return;
    }
    if(current?.id!==id)return;
    if(event.code==='Escape'){event.preventDefault();event.stopPropagation();cancel(id);return;}
    if(event.code==='Tab'){cancel(id);return;}
    if(event.code==='Enter'){event.preventDefault();return;}
    if(event.code!=='ArrowDown'&&event.code!=='ArrowUp')return;
    event.preventDefault();event.stopPropagation();
    const target=ids[ids.indexOf(current.target)+(event.code==='ArrowDown'?1:-1)];
    if(target){setPick({id,target});setAnnouncement({ key: 'target', position: ids.indexOf(target)+1, count: ids.length });}
  };
  const finish=({active,over}:DragEndEvent)=>{
    if(over&&active.id!==over.id&&ids.includes(String(active.id))&&ids.includes(String(over.id)))onReorder(String(active.id),String(over.id));
  };
  const dragPosition = (id: number | string | undefined, template: string, fallback: string) => {
    const position = ids.indexOf(String(id)) + 1;
    return position ? fillCategoryMessage(template, { position, count: ids.length }) : fallback;
  };
  return <KeyboardSortContext.Provider value={{pick:current,keyDown,cancel}}>
    <DndContext sensors={sensors} collisionDetection={siblingCollision} modifiers={[restrictToVerticalAxis]} onDragStart={()=>{setPick(null);setAnnouncement(null);}} onDragEnd={finish} autoScroll accessibility={{
      screenReaderInstructions: { draggable: sort.instructions },
      announcements: {
        onDragStart: () => sort.dragStarted,
        onDragOver: ({ over }) => dragPosition(over?.id, sort.dragOver, sort.dragOutside),
        onDragEnd: ({ over }) => dragPosition(over?.id, sort.dragDropped, sort.dragNotDropped),
        onDragCancel: () => sort.cancelled,
      },
    }}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>{children}</SortableContext>
    </DndContext>
    {enabled&&<span className="mk-category-sr-status" role="status" aria-live="polite">{announcement && fillCategoryMessage(sort[announcement.key], 'position' in announcement ? { position: announcement.position, count: announcement.count } : {})}</span>}
  </KeyboardSortContext.Provider>;
}
function SortableCategoryRow({ id, enabled, as:Tag, className, children }: { id:string; enabled:boolean; as:'div'|'li'; className?:string; children:(sortable:SortableHandle)=>ReactNode }) {
  const sortable=useSortable({id,disabled:!enabled});
  const keyboard=useContext(KeyboardSortContext);
  const keyboardActive=enabled&&keyboard.pick?.id===id, keyboardTarget=enabled&&keyboard.pick?.target===id&&!keyboardActive;
  const {transform,transition,isDragging,isOver,isSorting,setNodeRef}=sortable;
  const node=useRef<HTMLElement|null>(null);
  useEffect(()=>{if(keyboardTarget)node.current?.scrollIntoView({block:'nearest'});},[keyboardTarget]);
  const style=enabled?{transform:transform?'translate3d('+transform.x+'px,'+transform.y+'px,0) scaleX('+transform.scaleX+') scaleY('+transform.scaleY+')':undefined,transition,zIndex:isDragging?20:undefined,position:'relative' as const}:undefined;
  const handle:SortableHandle={...sortable,keyboardActive,keyboardKeyDown:event=>keyboard.keyDown(id,event),cancelKeyboard:()=>keyboard.cancel(id)};
  return <Tag ref={(element: HTMLDivElement | HTMLLIElement | null)=>{node.current=element;setNodeRef(element);}} className={(className??'')+(isDragging||keyboardActive?' mk-category-dragging':keyboardTarget||isSorting&&isOver?' mk-category-drop-target':'')} style={style}>{children(handle)}</Tag>;
}

type Props = { onBack: () => void; refs: CategoryReference[]; onChange: (change: CategoryChange) => Promise<CategoryError | null> };
type Editor = { kind:'form'; record:CategoryRecord; existing:boolean } | { kind:'move'; record:CategoryRecord } | { kind:'archive'|'restore'|'delete'; record:CategoryRecord };
export function CategoryManagement({ onBack, refs, onChange }: Props) {
  const locale = useLocale();
  const copy = categoryCopy[locale];
  const { categories, expenses, incomes, allHistoryCats } = useContext(CategoryDirectory);
  const [type,setType] = useState<CategoryType>('expense'), [expanded,setExpanded] = useState<string[]>([]), [archivedOpen,setArchivedOpen] = useState(false), [editor,setEditor] = useState<Editor|null>(null), [notice,setNotice] = useState<CategoryFeedback|null>(null);
  const [reordering,setReordering] = useState(false);
  const archiveId = useId();
  const groups = (type === 'expense' ? expenses : incomes).filter(g => !g.archived);
  const archived = allHistoryCats.filter(c => c.type === type && c.archived);
  const switchType = (next: CategoryType) => { setType(next);setExpanded([]);setArchivedOpen(false);setNotice(null);setReordering(false); };
  const recordFor = (id:string) => categories.find(c => c.id === id)!;
  const create = (parentId: string|null) => {
    const parent = parentId ? recordFor(parentId) : undefined;
    setEditor({kind:'form',existing:false,record:{id:'category-'+crypto.randomUUID(),type:parent?.type ?? type,parentId,value:'',icon:parent?.icon ?? 'Wallet',tone:parent?.tone ?? 'oat',order:0,archived:false}});
  };
  const performing=useRef(false),[pending,setPending]=useState(false);
  useDraftNavigation(()=>({dirty:false,busy:performing.current}));
  const perform: SaveCategory = async change => {
    if(performing.current)return { kind: 'localBusy' };
    performing.current=true;setPending(true);
    const reason=await onChange(change);
    performing.current=false;setPending(false);
    if (!reason) {
      if (change.action === 'save') { setType(change.record.type); if(change.record.parentId)setExpanded(v=>[...new Set([...v,change.record.parentId!])]); }
      if (change.action === 'move')setExpanded(v=>[...new Set([...v,change.parentId])]);
      setEditor(null);setNotice({ kind: 'updated' });
    }
    return reason && {
      kind: 'command',
      error: reason,
      archiveBlockers: change.action === 'archive' ? categoryArchiveBlockers(categories, change.id, refs) : [],
    };
  };
  const action = (id:string,kind:Action) => {
    const record=recordFor(id);
    if(kind==='edit')setEditor({kind:'form',existing:true,record});
    else if(kind==='move')setEditor({kind:'move',record});
    else setEditor({kind,record});
  };
  const reorder = async (id:string,targetId:string) => { const reason=await perform({action:'reorder',id,targetId});if(reason)setNotice(reason); };
  const menu = (item:CategoryItem) => {
    const c=recordFor(item.id);
    if(item.archived)return <CategoryMenu name={item.value} options={[{id:'restore',label:copy.actions.restore,Icon:ArchiveRestore,run:()=>action(item.id,'restore')},{id:'delete',label:copy.actions.delete,Icon:Trash2,destructive:true,run:()=>action(item.id,'delete')}]}/>;
    return <CategoryMenu name={item.value} options={[
      {id:'edit',label:copy.actions.edit,Icon:Pencil,run:()=>action(c.id,'edit')},
      ...(c.parentId!==null?[{id:'move' as const,label:copy.actions.move,Icon:MoveRight,run:()=>action(c.id,'move')}]:[{id:'addChild' as const,label:copy.actions.addChild,Icon:Plus,run:()=>create(c.id)}]),
      {id:'archive',label:copy.actions.archive,Icon:Archive,run:()=>action(c.id,'archive')},
      {id:'delete',label:copy.actions.delete,Icon:Trash2,destructive:true,run:()=>action(c.id,'delete')}
    ]}/>;
  };
  const reorderMenu = (item:CategoryItem,sortable:SortableHandle) => {
    const c=recordFor(item.id),peers=siblings(categories,c.type,c.parentId).filter(x=>isCategoryActive(categories,x.id));
    const i=peers.findIndex(x=>x.id===c.id);
    return <CategoryMenu name={item.value} sortable={sortable} options={[
      {id:'up',label:copy.sort.up,Icon:ArrowUp,disabled:i<=0,run:()=>reorder(c.id,peers[i-1].id)},
      {id:'down',label:copy.sort.down,Icon:ArrowDown,disabled:i>=peers.length-1,run:()=>reorder(c.id,peers[i+1].id)}
    ]}/>;
  };
  const close=()=>{if(!performing.current)setEditor(null);};
  const lifecycle=editor && editor.kind!=='form' && editor.kind!=='move' ? editor : null;
  const reason=lifecycle?categoryActionReason(categories,lifecycle.record.id,lifecycle.kind,refs):'';
  const blockers=lifecycle?.kind==='archive' ? categoryArchiveBlockers(categories, lifecycle.record.id, refs) : [];
  const affected=lifecycle?categorySubtree(categories,lifecycle.record.id).filter(c=>c.id!==lifecycle.record.id && isCategoryActive(categories,c.id)).length:0;
  return <section className={styles.page} lang={locale} aria-label={copy.management}>
    <button type="button" className="mk-category-back" onClick={onBack}><ArrowLeft size={18} aria-hidden="true"/>{copy.settings.label}</button>
    <div className="mk-category-type-tabs" role="group" aria-label={copy.types.label}><button type="button" aria-pressed={type==='expense'} className={type==='expense'?'chosen':''} onClick={()=>switchType('expense')}>{copy.types.expense}</button><button type="button" aria-pressed={type==='income'} className={type==='income'?'chosen':''} onClick={()=>switchType('income')}>{copy.types.income}</button></div>
    <div className="mk-category-list-heading">
      <div className="mk-category-heading-copy"><h2>{reordering?copy.sort.title:copy.tree.active}</h2><small>{categoryCount(groups.length, copy.tree.groupsOne, copy.tree.groupsOther)}</small></div>
      <div className="mk-category-toolbar-actions" role="group" aria-label={copy.toolbar.label}>
        {reordering?<Button type="button" variant="primary" onClick={()=>{setReordering(false);}}><Check size={20} aria-hidden="true"/>{copy.toolbar.done}</Button>:<>
          <button type="button" className="mk-category-reorder-entry" aria-label={copy.toolbar.sort} title={copy.toolbar.sort} disabled={!groups.length} onClick={()=>{setReordering(true);setArchivedOpen(false);setNotice(null);}}><ListOrdered size={20} aria-hidden="true"/><span className="mk-category-reorder-label">{copy.toolbar.sort}</span></button>
          <Button type="button" variant="primary" aria-label={copy.form.addTitle} onClick={()=>create(null)}><Plus size={20} aria-hidden="true"/>{copy.toolbar.add}</Button>
        </>}
      </div>
    </div>
    {reordering&&<p className="mk-category-reorder-hint" role="status">{copy.sort.hint}</p>}
    {notice&&<p role="status" className="mk-sub">{categoryFeedbackText(locale, notice)}</p>}
    <div className="mk-card mk-category-tree" key={type} role="region" aria-label={copy.tree.active}>
      <SiblingSort key={String(reordering)} ids={groups.map(g=>g.id)} enabled={reordering} onReorder={reorder}>{groups.length?groups.map(group=>{
        const children=(group.children??[]).filter(c=>!c.archived),label=categoryCount(children.length, copy.tree.childrenOne, copy.tree.childrenOther),open=children.length>0&&expanded.includes(group.id),id='category-children-'+group.id;
        return <SortableCategoryRow as="div" className="mk-category-group" key={group.id} id={group.id} enabled={reordering}>{sortable=><>
          <div className="mk-category-row-wrap">{children.length>0?<button type="button" className="mk-category-parent-row mk-category-toggle-button" aria-expanded={open} aria-controls={id} onClick={()=>setExpanded(v=>open?v.filter(x=>x!==group.id):[...v,group.id])}><span className="mk-category-disclosure" aria-hidden="true">{open?<ChevronDown size={20}/>:<ChevronRight size={20}/>}</span><CategoryIcon item={group}/><span className="mk-category-copy"><b>{group.value}</b><small>{label}</small></span></button>:<div className="mk-category-parent-row"><span className="mk-category-disclosure" aria-hidden="true"/><CategoryIcon item={group}/><span className="mk-category-copy"><b>{group.value}</b><small>{label}</small></span></div>}{reordering?reorderMenu(group,sortable):menu(group)}</div>
          <SiblingSort key={String(open)} ids={open?children.map(c=>c.id):[]} enabled={reordering&&open} onReorder={reorder}><ul id={id} className="mk-category-child-list" hidden={!open}>{children.map(c=><SortableCategoryRow as="li" key={c.id} id={c.id} enabled={reordering&&open}>{childSortable=><><CategoryIcon item={c}/><span className="mk-category-copy">{c.value}</span>{reordering?reorderMenu(c,childSortable):menu(c)}</>}</SortableCategoryRow>)}</ul></SiblingSort>
        </>}</SortableCategoryRow>;
      }):<div className="mk-category-list-empty"><Tags size={28}/><p>{copy.tree.empty}</p></div>}</SiblingSort>
    </div>
    {!reordering&&<section className="mk-card mk-category-archive"><button type="button" className="mk-category-archive-trigger" aria-expanded={archivedOpen} aria-controls={archiveId} onClick={()=>setArchivedOpen(v=>!v)}><Archive size={20}/><span>{fillCategoryMessage(copy.archive.heading, { count: archived.length })}</span>{archivedOpen?<ChevronDown size={20}/>:<ChevronRight size={20}/>}</button><div id={archiveId} hidden={!archivedOpen}>{archived.length?<ul className="mk-category-archive-list">{archived.map(c=><li key={c.id}><CategoryIcon item={c}/><span className="mk-category-copy"><b>{c.path}</b><small>{copy.archive.status}</small></span>{menu(c)}</li>)}</ul>:<p className="mk-category-archive-empty">{copy.archive.empty}</p>}</div></section>}
    {editor?.kind==='form'&&<CategoryForm initial={editor.record} existing={editor.existing} refs={refs} onClose={close} onSave={perform}/>}
    {editor?.kind==='move'&&<MoveDialog record={editor.record} onClose={close} onSave={perform}/>}
    {lifecycle && <CategoryDialog title={copy.confirmation[lifecycle.kind].title} onClose={close} busy={pending}>
      <p><b>{lifecycle.record.value}</b></p>
      {reason ? <>
        <p role="alert" className="mk-warning">{categoryReason(locale, reason, blockers) || copy.errors.fallback}</p>
        <Button variant="primary" onClick={close}>{copy.actions.acknowledge}</Button>
      </> : <>
        <p>{copy.confirmation[lifecycle.kind].description}{lifecycle.kind === 'archive' && affected > 0 && ' ' + categoryCount(affected, copy.confirmation.archive.affectedOne, copy.confirmation.archive.affectedOther)}</p>
        <div className="mk-category-confirm-actions">
          <button onClick={close}>{copy.actions.cancel}</button>
          <button className={lifecycle.kind==='delete'?'mk-delete-button':'mk-primary'} disabled={pending} onClick={async()=>{const error=await perform({action:lifecycle.kind,id:lifecycle.record.id});if(error)setNotice(error);}}>{copy.actions[lifecycle.kind]}</button>
        </div>
      </>}
    </CategoryDialog>}
  </section>;
}
