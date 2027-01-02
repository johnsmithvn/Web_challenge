# App Shell & Auth Session Gate
> SPA boot order, lazy routes, and authLoading guard preventing guest flicker

Entry: `src/App.jsx:App()` (L138-157)
Provider tree: `ThemeProvider` -> `ToastProvider` -> `AuthProvider` -> `BrowserRouter` -> `AppShell` (`src/App.jsx` L147-155)

Shell & routing: `src/App.jsx:AppShell()` (L69-136)
- `authLoading` guard holds `<PageSkeleton />` until session restores so hooks don't boot as guest first (`src/App.jsx` L97-99)
- `<Suspense key={domainTransitionKey}>` (`src/App.jsx` L93-96): key phải ở Suspense, không ở `div.page-transition` — React Router 7 `BrowserRouter` điều hướng bằng `startTransition`, boundary đã hiện thì React giữ màn cũ tới khi chunk lazy tải xong (bấm như không ăn)
- `<ErrorBoundary resetKey={locationKey}>` (`src/App.jsx` L92) + `src/components/ErrorBoundary.jsx:componentDidUpdate()` (L19-26): mỗi lần điều hướng (`location.key` đổi) bỏ màn lỗi; chỉ reset khi `prevState.hasError` để lần điều hướng làm trang sập không bị vẽ lại rồi ném lần hai
- `LandingPage` loads eagerly; `/tasks`, `/focus`, `/collect`, `/finance`, `/body`, `/places`, `/books`, `/accounts`, `/settings`, `/fx-lab` are `React.lazy` chunks (`src/App.jsx` L19-32)
- `GlobalAudioPlayer` is currently commented out in `AppShell` (`src/App.jsx` L10-11, L89)
- Service worker `/sw.js` registered on mount (`src/App.jsx` L140-144)

Supabase client: `src/lib/supabase.js:supabase` (L8-18)
- Graceful disabled mode returns `null` when `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is missing; Tasks/Focus/Body keep in-memory fallback

Updated: 2026-12-23
