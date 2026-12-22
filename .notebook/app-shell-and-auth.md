# App Shell & Auth Session Gate
> SPA boot order, lazy routes, and authLoading guard preventing guest flicker

Entry: `src/App.jsx:App()` (L128-147)
Provider tree: `ThemeProvider` -> `ToastProvider` -> `AuthProvider` -> `BrowserRouter` -> `AppShell` (`src/App.jsx` L137-145)

Shell & routing: `src/App.jsx:AppShell()` (L64-126)
- `authLoading` guard holds `<PageSkeleton />` until session restores so hooks don't boot as guest first (`src/App.jsx` L90-92)
- `<Suspense key={domainTransitionKey}>` (`src/App.jsx` L86-89): key phải ở Suspense, không ở `div.page-transition` — React Router 7 `BrowserRouter` điều hướng bằng `startTransition`, boundary đã hiện thì React giữ màn cũ tới khi chunk lazy tải xong (bấm như không ăn)
- `LandingPage` loads eagerly; `/tasks`, `/focus`, `/collect`, `/finance`, `/body`, `/chon`, `/accounts`, `/settings`, `/fx-lab` are `React.lazy` chunks (`src/App.jsx` L17-30)
- `GlobalAudioPlayer` is currently commented out in `AppShell` (`src/App.jsx` L10-11, L82)
- Service worker `/sw.js` registered on mount (`src/App.jsx` L130-134)

Supabase client: `src/lib/supabase.js:supabase` (L8-18)
- Graceful disabled mode returns `null` when `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is missing; Tasks/Focus/Body keep in-memory fallback

Updated: 2026-12-22
