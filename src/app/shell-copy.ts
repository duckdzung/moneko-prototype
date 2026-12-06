import type { Locale } from '@/shared/i18n/locale';
import type { AppView } from './routes';

type ShellCopy = {
  title: Record<AppView, string>;
  description: Record<Exclude<AppView, 'overview'>, string>;
  overviewDescription: (month: number, year: string) => string;
  addTransaction: string;
  footer: string;
  notFound: { title: string; description: string; back: string };
  nextLocaleLabel: string;
  discardDraft: string;
  noActiveAccounts: string;
  dismissNotice: string;
  recurringError: string;
  retry: string;
  recovery: {
    blocked: string;
    reviewed: string;
    failed: string;
    reconcile: string;
    resume: string;
    confirmResume: string;
  };
};

const englishMonth = new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' });

export const shellCopy: Record<Locale, ShellCopy> = {
  vi: {
    title: {
      overview: 'Tổng quan', transactions: 'Giao dịch', accounts: 'Tài khoản',
      insights: 'Phân tích', settings: 'Cài đặt', categories: 'Danh mục', notFound: 'Không tìm thấy trang',
    },
    description: {
      transactions: 'Theo dõi và tra cứu các khoản thu chi của bạn.',
      accounts: 'Quản lý tiền và số dư theo từng tài khoản.',
      settings: 'Quản lý tùy chọn của bạn.',
      categories: 'Tùy chỉnh danh mục thu nhập và chi tiêu.',
      insights: 'Theo dõi ngân sách và chi tiêu của bạn.',
      notFound: 'Đường dẫn không hợp lệ.',
    },
    overviewDescription: (month, year) => `Tháng ${month}, ${year} · Một chút mỗi ngày, tài chính nhẹ nhàng hơn.`,
    addTransaction: 'Thêm giao dịch',
    footer: 'moneko · Dữ liệu minh họa',
    notFound: { title: 'Trang không tồn tại', description: 'Kiểm tra đường dẫn hoặc quay về tổng quan.', back: 'Về tổng quan' },
    nextLocaleLabel: 'English preview',
    discardDraft: 'Bỏ thay đổi chưa lưu?',
    noActiveAccounts: 'Thêm hoặc khôi phục tài khoản trước khi tạo giao dịch.',
    dismissNotice: 'Đóng thông báo',
    recurringError: 'Chưa xử lý được kỳ định kỳ',
    retry: 'Thử lại',
    recovery: {
      blocked: 'Chưa xác định được kết quả thao tác. Hãy đối chiếu dữ liệu trước khi tiếp tục.',
      reviewed: 'Đã tải dữ liệu để đối chiếu. Kiểm tra giao dịch trước khi mở lại thao tác; kết quả ghi trước đó vẫn có thể chưa xác định.',
      failed: 'Chưa thể đối chiếu dữ liệu. Các thao tác ghi vẫn bị khóa.',
      reconcile: 'Đối chiếu dữ liệu',
      resume: 'Đã kiểm tra, mở lại thao tác ghi',
      confirmResume: 'Đã kiểm tra dữ liệu. Thao tác trước có thể đã được ghi; không gửi lại nếu chưa chắc chắn.',
    },
  },
  en: {
    title: {
      overview: 'Overview', transactions: 'Transactions', accounts: 'Accounts',
      insights: 'Insights', settings: 'Settings', categories: 'Categories', notFound: 'Page not found',
    },
    description: {
      transactions: 'Track and find your income and expenses.',
      accounts: 'Manage your money and balances by account.',
      settings: 'Manage your preferences.',
      categories: 'Customize your income and expense categories.',
      insights: 'Track your budgets and spending.',
      notFound: 'This address is not valid.',
    },
    overviewDescription: (month, year) => `${englishMonth.format(Date.UTC(2000, month - 1, 1))} ${year} · A little each day makes money easier to manage.`,
    addTransaction: 'Add transaction',
    footer: 'moneko · Sample data',
    notFound: { title: 'This page doesn’t exist', description: 'Check the address or return to the overview.', back: 'Back to overview' },
    nextLocaleLabel: 'Tiếng Việt',
    discardDraft: 'Discard unsaved changes?',
    noActiveAccounts: 'Add or restore an account before creating a transaction.',
    dismissNotice: 'Dismiss notification',
    recurringError: 'Couldn’t process a recurring occurrence',
    retry: 'Try again',
    recovery: {
      blocked: 'The outcome of the last action is unknown. Reconcile your data before continuing.',
      reviewed: 'Data loaded for reconciliation. Review your transactions before re-enabling changes; the outcome of the previous write may still be unknown.',
      failed: 'Couldn’t reconcile your data. Changes are still blocked.',
      reconcile: 'Reconcile data',
      resume: 'I’ve reviewed the data. Re-enable changes',
      confirmResume: 'You’ve reviewed the data. The previous action may already have been saved. Don’t retry it unless you’re sure.',
    },
  },
};
