# App Shell & Auth Session Gate
> SPA boot order, lazy routes, and authLoading guard preventing guest flicker

Entry: `src/App.jsx:App()` (L125-144)
Provider tree: `ThemeProvider` -> `ToastProvider` -> `AuthProvider` -> `BrowserRouter` -> `AppShell` (`src/App.jsx` L134-142)

Shell & routing: `src/App.jsx:AppShell()` (L64-123)
- `authLoading` guard holds `<PageSkeleton />` until session restores so hooks don't boot as guest first (`src/App.jsx` L87-90)
- `LandingPage` loads eagerly; `/tasks`, `/focus`, `/collect`, `/finance`, `/body`, `/chon`, `/accounts`, `/settings`, `/fx-lab` are `React.lazy` chunks (`src/App.jsx` L17-30)
- `GlobalAudioPlayer` is currently commented out in `AppShell` (`src/App.jsx` L10-11, L82)
- Service worker `/sw.js` registered on mount (`src/App.jsx` L127-131)

Supabase client: `src/lib/supabase.js:supabase` (L8-18)
- Graceful disabled mode returns `null` when `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is missing; Tasks/Focus/Body keep in-memory fallback

Updated: 2026-12-17
