import { lazy, Suspense, useEffect } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import Navbar from './components/Navbar';
import QuickCapture from './components/QuickCapture';
import ErrorBoundary from './components/ErrorBoundary';
import PageSkeleton  from './components/PageSkeleton';
// Tạm ẩn trình phát Podcast ngẫu nhiên — bật lại: bỏ comment import này + dòng mount bên dưới.
// import GlobalAudioPlayer from './components/GlobalAudioPlayer';
import './styles/global.css';
import './index.css';

// ── Lazy-loaded pages (each becomes its own JS chunk) ──────────────
// LandingPage eager (entry point); domain pages are split into lazy chunks.
import LandingPage from './pages/LandingPage';

const FocusPage         = lazy(() => import('./pages/FocusPage'));
const TasksPage         = lazy(() => import('./pages/TasksPage'));
const CollectPage       = lazy(() => import('./pages/CollectPage'));
const FinancePage       = lazy(() => import('./pages/FinancePage'));

const AccountsPage      = lazy(() => import('./pages/AccountsPage'));
const SettingsPage      = lazy(() => import('./pages/SettingsPage'));
const BodyPage          = lazy(() => import('./pages/BodyPage'));
// Chốn: nơi muốn đến & nơi đã qua (docs/FEATURES.md §8b)
const ChonPage          = lazy(() => import('./pages/ChonPage'));
// Tủ sách: sách tách từ PDF, đọc lật trang / cuộn dọc (docs/FEATURES.md "Tủ sách")
const BooksPage         = lazy(() => import('./pages/BooksPage'));
// FX Lab (sidebar → Khác): xem trước hiệu ứng / kịch bản nền trang Nhiệm vụ
const FxLabPage         = lazy(() => import('./pages/FxLabPage'));

// ── SEO meta per route ─────────────────────────────────────────────
const ROUTE_META = {
  '/':           { title: 'Life Hub — Personal Life OS',                                     desc: 'Nhiệm vụ, tài chính, kiến thức, Focus và Account Vault trong một ứng dụng cá nhân.' },
  '/tasks':      { title: 'Nhiệm Vụ — Life Hub',                                              desc: 'Danh sách nhiệm vụ cá nhân: quá hạn, hôm nay, sắp tới.' },
  '/collect':    { title: 'Knowledge Base — Life Hub',                                          desc: 'Kho tàng kiến thức cá nhân. Viết bài, đọc lại, phân loại theo tag.' },
  '/finance':    { title: 'Finance — Life Hub',                                               desc: 'Ghi giao dịch, ngân sách, hóa đơn, khoản vay, thẻ và quỹ tiết kiệm.' },
  '/focus':      { title: 'Focus Timer — Life Hub',                                           desc: 'Pomodoro tập trung, lịch sử session và XP.' },
  '/accounts':   { title: 'Vault — Life Hub',                                                  desc: 'Account Vault mã hóa toàn bộ nội dung bằng AES-GCM phía client.' },
  '/settings':   { title: 'Cài Đặt — Life Hub',                                                  desc: 'Quản lý tags, quotes và hồ sơ cá nhân.' },
  '/body':       { title: 'Body · Thể Hình & Sức Khỏe — Life Hub',                            desc: 'Lộ trình tập luyện, theo dõi cơ thể và tiến bộ từng buổi tập.' },
  '/chon':       { title: 'Chốn — Life Hub',                                                   desc: 'Nơi muốn đến & nơi đã qua: lưu quán, thắp đèn khi đã đến, ghi cảm nhận.' },
  '/books':      { title: 'Tủ sách — Life Hub',                                                desc: 'Thư viện sách cá nhân: đọc như sách in, lật trang hoặc cuộn, tự nhớ chỗ đang đọc.' },
  '/fx-lab':     { title: 'FX Lab — Life Hub',                                                desc: 'Xem trước hiệu ứng và kịch bản nền trang Nhiệm vụ.' },
};

function PageMeta() {
  const { pathname } = useLocation();
  const meta = pathname.startsWith('/finance/')
    ? ROUTE_META['/finance']
    : pathname.startsWith('/body')
    ? ROUTE_META['/body']
    : pathname.startsWith('/chon')
    ? ROUTE_META['/chon']
    : pathname.startsWith('/books')
    ? ROUTE_META['/books']
    : ROUTE_META[pathname] || ROUTE_META['/'];
  useEffect(() => {
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.desc);
  }, [meta]);
  return null;
}

// ── App Shell ──────────────────────────────────────────────────────
function AppShell() {
  const { user, loading: authLoading } = useAuth();
  const { pathname, key: locationKey } = useLocation();
  const domainTransitionKey = pathname.startsWith('/body')
    ? '/body'
    : pathname.startsWith('/finance')
    ? '/finance'
    : pathname.startsWith('/chon')
    ? '/chon'
    : pathname.startsWith('/books')
    ? '/books'
    : pathname;

  return (
    <>
      <PageMeta />
      <Navbar />
      <QuickCapture />
      {/* Podcast lấy từ Knowledge (auth-only): khách không mount → không query; key theo user
          để đăng xuất / đổi tài khoản không giữ podcast của người trước. */}
      {/* TẠM ẨN: {user && <GlobalAudioPlayer key={user.id} />} */}

      <div className="app-content">
        <ErrorBoundary resetKey={locationKey}>
          {/* key ở Suspense (không ở div): React Router điều hướng bằng startTransition, mà transition
              không đổi boundary đang hiện sang fallback → trang cũ đứng im tới khi tải xong chunk, bấm
              như không ăn. Mỗi module một boundary mới thì PageSkeleton hiện ngay khi bấm. */}
          <Suspense key={domainTransitionKey} fallback={<PageSkeleton />}>
            {/* Chờ khôi phục session xong mới vẽ page: trước đó user = null nên mọi hook
                tưởng là guest, vẽ màn rỗng rồi mới đổi sang dữ liệu thật. */}
            {authLoading ? <PageSkeleton /> : (
            <div className="page-transition">
              <Routes>
                <Route path="/"             element={<LandingPage />} />
                <Route path="/inbox"        element={<Navigate to="/tasks" replace />} />
                <Route path="/tasks"        element={<TasksPage />} />
                <Route path="/collect"      element={<CollectPage />} />
                <Route path="/finance"          element={<FinancePage />} />
                <Route path="/finance/:screen"  element={<FinancePage />} />
                <Route path="/body"             element={<BodyPage />} />
                <Route path="/body/:screen"     element={<BodyPage />} />
                <Route path="/chon"             element={<ChonPage />} />
                <Route path="/chon/:placeId"    element={<ChonPage />} />
                <Route path="/chon/trip/:tripId" element={<ChonPage />} />
                <Route path="/books"            element={<BooksPage />} />
                <Route path="/books/:bookId"    element={<BooksPage />} />
                <Route path="/books/:bookId/read" element={<BooksPage />} />
                <Route path="/incubator"    element={<Navigate to="/tasks" replace />} />
                <Route path="/accounts"     element={<AccountsPage key={user?.id || 'guest'} />} />
                <Route path="/settings"     element={<SettingsPage />} />
                <Route path="/focus"        element={<FocusPage />} />
                <Route path="/fx-lab"       element={<FxLabPage />} />
                {/* Redirect của các route đã gỡ. Giữ lại để link/bookmark cũ
                    không rơi vào catch-all im lặng. */}
                <Route path="/tracker"      element={<Navigate to="/tasks" replace />} />
                <Route path="/habits"       element={<Navigate to="/tasks" replace />} />
                <Route path="/dashboard"    element={<Navigate to="/tasks" replace />} />
                <Route path="/journey"      element={<Navigate to="/tasks" replace />} />
                <Route path="*"             element={<LandingPage />} />
              </Routes>
            </div>
            )}
          </Suspense>
        </ErrorBoundary>
      </div>
    </>
  );
}

export default function App() {
  // Register Service Worker for background task notifications
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
