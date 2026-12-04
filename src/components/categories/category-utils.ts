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
