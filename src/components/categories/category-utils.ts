// Pure category model: stable identity, explicit type, two levels.
// archived means directly archived; descendants inherit effective archive from parent.
export type CategoryType = 'expense' | 'income';
export type CategoryRecord = {
  id: string;
  type: CategoryType;
  parentId: string | null;
  value: string;
  icon: string;
  tone: string;
  order: number;
  archived: boolean;
};
type SeedItem = Pick<CategoryRecord, 'id' | 'value' | 'icon' | 'tone'>;
type SeedGroup = SeedItem & { children: SeedItem[] };
const child = (id: string, value: string, icon: string, tone: string): SeedItem => ({ id, value, icon, tone });
const group = (id: string, value: string, icon: string, tone: string, children: SeedItem[]): SeedGroup => ({ id, value, icon, tone, children });
const expenses: SeedGroup[] = [group('e01', 'Ăn uống', 'Utensils', 'amber', [child('e011', 'Bữa ăn', 'Utensils', 'amber'), child('e012', 'Đồ uống', 'Coffee', 'amber'), child('e013', 'Ăn vặt', 'Cookie', 'amber')]), group('e02', 'Sinh hoạt', 'House', 'oat', [child('e021', 'Nhà ở', 'House', 'oat'), child('e022', 'Điện nước', 'Zap', 'oat'), child('e023', 'Internet', 'Wifi', 'oat')]), group('e03', 'Di chuyển', 'Car', 'blue', [child('e031', 'Xăng xe', 'Fuel', 'blue'), child('e032', 'Gửi xe', 'ParkingSquare', 'blue'), child('e033', 'Phương tiện', 'Car', 'blue')]), group('e04', 'Mua sắm', 'ShoppingBag', 'pink', [child('e041', 'Thời trang', 'Shirt', 'pink'), child('e042', 'Đồ dùng', 'Package', 'pink'), child('e043', 'Công nghệ', 'Laptop', 'pink')]), group('e05', 'Sức khỏe', 'HeartPulse', 'green', [child('e051', 'Y tế', 'HeartPulse', 'green'), child('e052', 'Thể thao', 'Dumbbell', 'green')]), group('e06', 'Giáo dục', 'BookOpen', 'blue', [child('e061', 'Sách', 'BookOpen', 'blue'), child('e062', 'Khóa học', 'GraduationCap', 'blue')]), group('e07', 'Giải trí', 'Gamepad2', 'amber', [child('e071', 'Sở thích', 'Gamepad2', 'amber'), child('e072', 'Du lịch', 'Plane', 'amber'), child('e073', 'Dịch vụ đăng ký', 'Calendar', 'amber')]), group('e08', 'Cá nhân', 'User', 'pink', [child('e081', 'Chăm sóc bản thân', 'User', 'pink'), child('e082', 'Gia đình', 'Users', 'pink'), child('e083', 'Quà tặng', 'Gift', 'pink')]), group('e09', 'Thú cưng', 'PawPrint', 'oat', [child('e091', 'Thức ăn', 'Utensils', 'oat'), child('e092', 'Chăm sóc', 'PawPrint', 'oat')]), group('e10', 'Chi tiêu khác', 'Wallet', 'blue', [child('e101', 'Phí tài chính', 'CreditCard', 'blue'), child('e102', 'Khác', 'Wallet', 'blue')])];
const incomes: SeedGroup[] = [group('i01', 'Công việc', 'Briefcase', 'green', [child('i011', 'Lương', 'Briefcase', 'green'), child('i012', 'Thưởng', 'Gift', 'green')]), group('i02', 'Thu nhập thêm', 'Wallet', 'blue', [child('i021', 'Làm thêm', 'Briefcase', 'blue'), child('i022', 'Kinh doanh', 'ShoppingBag', 'blue')]), group('i03', 'Đầu tư', 'TrendingUp', 'green', [child('i031', 'Tiền lãi', 'Coins', 'green'), child('i032', 'Lợi nhuận', 'TrendingUp', 'green')]), group('i04', 'Thu nhập khác', 'Gift', 'oat', [child('i041', 'Quà tặng', 'Gift', 'oat'), child('i042', 'Hỗ trợ', 'Banknote', 'oat')])];

export const DEFAULT_FEE_CATEGORY_ID = 'e101';
export function initialCategories(): CategoryRecord[] {
  const records = (groups: SeedGroup[], type: CategoryType): CategoryRecord[] => groups.flatMap(({ children, ...parent }, order) => [
    { ...parent, type, parentId: null, order, archived: false },
    ...children.map((item, index) => ({ ...item, type, parentId: parent.id, order: index, archived: false }))
  ]);
  return [...records(expenses, 'expense'), ...records(incomes, 'income')];
}
export function siblings(categories: CategoryRecord[], type: CategoryType, parentId: string | null) {
  return categories.filter(c => c.type === type && c.parentId === parentId).sort((a, b) => a.order - b.order);
}
export function isCategoryActive(categories: CategoryRecord[], id?: string): boolean {
  const c = categories.find(item => item.id === id);
  if (!c || c.archived) return false;
  if (c.parentId === null) return true;
  const parent = categories.find(item => item.id === c.parentId);
  return !!parent && parent.parentId === null && parent.type === c.type && !parent.archived;
}
export const normalizeCategoryName = (value: string) => value.trim().normalize('NFC').toLocaleLowerCase('vi-VN');
export function validateCategoryPlacement(categories: CategoryRecord[], candidate: Pick<CategoryRecord, 'id' | 'type' | 'parentId' | 'value'>): string {
  const normalized = normalizeCategoryName(candidate.value);
  if (!normalized) return 'Nhập tên danh mục.';
  if (candidate.parentId !== null) {
    const parent = categories.find(c => c.id === candidate.parentId);
    if (!parent || parent.id === candidate.id || parent.type !== candidate.type || parent.parentId !== null || !isCategoryActive(categories, parent.id)) return 'Chọn danh mục cha đang hoạt động cùng loại.';
    if (categories.some(c => c.parentId === candidate.id)) return 'Danh mục có con không thể trở thành danh mục con.';
  }
  if (categories.some(c => c.id !== candidate.id && c.type === candidate.type && c.parentId === candidate.parentId && normalizeCategoryName(c.value) === normalized)) return 'Tên danh mục đã tồn tại trong nhóm này.';
  return '';
}
export function categoryMatches(categories: CategoryRecord[], id: string | undefined, selected: string): boolean {
  return !selected || !!id && (id === selected || categories.find(c => c.id === id)?.parentId === selected);
}
export function compatibleCategory(categories: CategoryRecord[], id: string, type: string): boolean {
  return !id || type === 'all' || categories.some(c => c.id === id && c.type === type);
}
export function resolveFeeCategory(categories: CategoryRecord[], preferredId: string): string | undefined {
  return categories.some(c => c.id === preferredId && c.type === 'expense') && isCategoryActive(categories, preferredId) ? preferredId : undefined;
}

export type CategoryReference = { id: string; label: string; blocksArchive: boolean };
type TransactionReference = { categoryId?: string; feeCategoryId?: string; fee?: number; kind: string };
type RecurringReference = { id: string; kind: string; category: string; feeCategory: string; fee: string; status: string; note?: string };
type BudgetReference = { name: string; active: boolean; allCategories: boolean; categoryIds: string[] };
export function categoryReferences(rows: TransactionReference[], rules: RecurringReference[], budgets: BudgetReference[] = []): CategoryReference[] {
  const refs: CategoryReference[] = [];
  for (const r of rows) {
    const id = r.kind === 'transfer' ? (r.fee ? r.feeCategoryId : undefined) : r.categoryId;
    if (id) refs.push({ id, label: 'Giao dịch', blocksArchive: false });
  }
  for (const r of rules) {
    const id = r.kind === 'transfer' ? (Number(r.fee) > 0 ? r.feeCategory : '') : r.category;
    if (id) refs.push({ id, label: 'Định kỳ: ' + (r.note || r.id), blocksArchive: r.status === 'active' });
  }
  for (const b of budgets) if (!b.allCategories) for (const id of b.categoryIds) refs.push({ id, label: 'Ngân sách: ' + b.name, blocksArchive: b.active });
  return refs;
}
export const categorySubtree = (categories: CategoryRecord[], id: string) =>
  categories.filter(c => c.id === id || c.parentId === id);
export const categoryHasReferences = (categories: CategoryRecord[], id: string, refs: CategoryReference[]) =>
  categorySubtree(categories, id).some(c => refs.some(r => r.id === c.id));
export function categoryArchiveBlockers(categories: CategoryRecord[], id: string, refs: CategoryReference[]) {
  const ids = categorySubtree(categories, id).map(c => c.id);
  return [...new Set(refs.filter(r => r.blocksArchive && ids.includes(r.id)).map(r => r.label))];
}
export function categoryActionReason(categories: CategoryRecord[], id: string, action: 'archive' | 'restore' | 'delete', refs: CategoryReference[]): string {
  const c = categories.find(x => x.id === id);
  if (!c) return 'Danh mục không còn tồn tại.';
  if (action === 'archive') {
    if (!isCategoryActive(categories, id)) return 'Danh mục đã lưu trữ.';
    const blockers = categoryArchiveBlockers(categories, id, refs);
    if (blockers.length) return 'Dừng hoặc đổi danh mục liên quan trước: ' + blockers.join('; ') + '.';
  }
  if (action === 'restore') {
    if (isCategoryActive(categories, id)) return 'Danh mục đang hoạt động.';
    if (c.parentId !== null && !isCategoryActive(categories, c.parentId)) return 'Khôi phục danh mục cha trước.';
  }
  if (action === 'delete') {
    if (categories.some(x => x.parentId === id)) return 'Danh mục còn danh mục con. Xóa hoặc di chuyển các danh mục con trước.';
    if (refs.some(r => r.id === id)) return 'Danh mục còn dữ liệu tham chiếu. Hãy lưu trữ thay vì xóa.';
  }
  return '';
}
export type CategoryChange =
  | { action: 'save'; record: CategoryRecord }
  | { action: 'move'; id: string; parentId: string }
  | { action: 'reorder'; id: string; targetId: string }
  | { action: 'archive' | 'restore' | 'delete'; id: string };
export type CategoryChangeResult = { categories: CategoryRecord[]; error: string };
export function applyCategoryChange(categories: CategoryRecord[], change: CategoryChange, refs: CategoryReference[]): CategoryChangeResult {
  const fail = (error: string): CategoryChangeResult => ({ categories, error });
  const ok = (next: CategoryRecord[]): CategoryChangeResult => ({ categories: next, error: '' });
  const nextOrder = (type: CategoryType, parentId: string | null) =>
    Math.max(-1, ...siblings(categories, type, parentId).map(c => c.order)) + 1;
  if (change.action === 'save') {
    const draft = { ...change.record, value: change.record.value.trim().normalize('NFC') };
    const old = categories.find(c => c.id === draft.id);
    if (!draft.id || !['expense', 'income'].includes(draft.type)) return fail('Danh mục không hợp lệ.');
    if (old && !isCategoryActive(categories, old.id)) return fail('Khôi phục danh mục trước khi chỉnh sửa.');
    if (old && draft.parentId !== old.parentId) return fail('Sử dụng Di chuyển để đổi danh mục cha.');
    if (old && old.type !== draft.type && (old.parentId !== null || categoryHasReferences(categories, old.id, refs))) return fail('Không thể đổi loại danh mục này.');
    const error = validateCategoryPlacement(categories, draft);
    if (error) return fail(error);
    if (!old) return ok([...categories, { ...draft, order: nextOrder(draft.type, draft.parentId), archived: false }]);
    const typeChanged = old.type !== draft.type;
    return ok(categories.map(c => c.id === old.id ? { ...draft, order: typeChanged ? nextOrder(draft.type, null) : old.order, archived: old.archived } : typeChanged && c.parentId === old.id ? { ...c, type: draft.type } : c));
  }
  const c = categories.find(x => x.id === change.id);
  if (!c) return fail('Danh mục không còn tồn tại.');
  if (change.action === 'move') {
    if (!isCategoryActive(categories, c.id) || c.parentId === null) return fail('Chỉ di chuyển danh mục con đang hoạt động.');
    if (change.parentId === c.parentId) return ok(categories);
    const moved = { ...c, parentId: change.parentId };
    const error = validateCategoryPlacement(categories, moved);
    if (error) return fail(error);
    return ok(categories.map(x => x.id === c.id ? { ...moved, order: nextOrder(c.type, change.parentId) } : x));
  }
  if (change.action === 'reorder') {
    const ordered = siblings(categories, c.type, c.parentId);
    const active = ordered.filter(x => isCategoryActive(categories, x.id));
    const from = active.findIndex(x => x.id === c.id), to = active.findIndex(x => x.id === change.targetId);
    if (from < 0 || to < 0) return fail('Chỉ sắp xếp danh mục hoạt động trong cùng nhóm.');
    if (from === to) return ok(categories);
    const [item] = active.splice(from, 1);
    active.splice(to, 0, item);
    let index = 0;
    const order = new Map(ordered.map((x, i) => [isCategoryActive(categories, x.id) ? active[index++].id : x.id, i]));
    return ok(categories.map(x => order.has(x.id) ? { ...x, order: order.get(x.id)! } : x));
  }
  const reason = categoryActionReason(categories, c.id, change.action, refs);
  if (reason) return fail(reason);
  if (change.action === 'delete') return ok(categories.filter(x => x.id !== c.id));
  return ok(categories.map(x => x.id === c.id ? { ...x, archived: change.action === 'archive' } : x));
}
export function canUseCategory(categories: CategoryRecord[], id: string, type: CategoryType, originalId?: string) {
  return categories.some(c => c.id === id && c.type === type) && (isCategoryActive(categories, id) || !!originalId && originalId === id);
}
