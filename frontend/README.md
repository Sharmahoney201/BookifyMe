# BookifyMe Frontend

React 19 + Vite frontend for the BookifyMe Spring Boot backend.

## Features

Same product as the original `index.html`, rebuilt as a proper React app:

- Home (hero, quick genres, cover fan, continue reading, **Recommended for you**, trending, new releases)
- For you page (`#/for-you`, signed in): personalised feed with strategy note, retry and “Tune your genres”
- Genre onboarding modal (shown once to signed-in users) and genre editor
- Book preview modal (Google Books embed when allowed, “More like this” similar books, preview tracking)
- Browse (search, live suggestions, sort / print-type / language filters)
- Categories (genre grid)
- My books (Currently reading, Want to read, Reading history)
- Community (stats + reading groups)
- Profile (reading statistics dashboard)
- Auth modal (sign in / create account, JWT stored in `localStorage`)
- Shelf picker modal
- Light/dark theme, mobile drawer, toasts, scroll-reveal footer

Recommendations degrade gracefully: if the recommender is unavailable or cold-starting, the
Home “Recommended for you” row and the For you page show popular picks instead, and the UI
keeps working with no error toasts.

## Prerequisites

- Node.js 18+ (Node 20+ recommended) and npm
- Backend running on `http://localhost:8081` (default)

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`).

`vite.config.js` proxies `/api` to `http://localhost:8081`, so no CORS setup is needed in development.

## Environment variables

Copy `.env.example` to `.env` (already created):

```env
VITE_API_BASE_URL=/api
```

- Dev with Vite proxy: keep `/api`.
- Frontend deployed separately from the backend: use the full URL, e.g. `https://your-backend.example.com/api` (see `.env.production.example`).
- Vite bakes `VITE_API_BASE_URL` in at build time — changing it requires a rebuild/redeploy.
- The app uses `HashRouter` (`/#/browse`, `/#/for-you`), so static hosts need no SPA rewrite rules.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server with HMR + API proxy |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run oxlint |

## Project structure

```text
frontend/
  index.html                    # HTML shell (fonts, theme boot script, #root)
  public/
    images/logo.png             # Logo served at /images/logo.png
  src/
    main.jsx                    # React bootstrap + initial theme
    App.jsx                     # Providers + routes
    api/                        # Backend access, one module per feature
      client.js                 #   fetch wrapper, base URL, error handling
      auth.js                   #   login / register
      books.js                  #   book search (normalizes Google Books items)
      bookshelf.js              #   get shelf / add or move book
      community.js              #   reading groups endpoints
      recommendations.js        #   home / for-you / popular / similar feeds,
                                #   genre preferences, preview tracking
    context/                    # Global state via React Context
      ThemeContext.jsx          #   light/dark theme (persisted)
      ToastContext.jsx          #   toast notifications
      AuthContext.jsx           #   session/user (JWT + user in localStorage)
      LibraryContext.jsx        #   shelves (optimistic updates), joined groups,
                                #   libraryVersion (bumps to refresh recommendation hooks)
      ModalContext.jsx          #   which global modal is open (auth/shelf/preview)
    hooks/
      useBodyScrollLock.js      #   body scroll lock (ref-counted)
      useScrollReveal.js        #   IntersectionObserver reveal animation
      useHomeRecommendations.js #   Home recommendation feed (abort + silent fallback)
      useSimilarBooks.js        #   "More like this" strip for the preview modal
    lib/                        # Pure helpers
      books.js                  #   normalizeBook, formatAuthors, preview helpers
      covers.js                 #   cover URL cleanup + fallback palette
      shelves.js                #   shelf parsing/normalization
      stats.js                  #   profile reading stats
      text.js                   #   plainText, formatNumber
    data/                       # Static UI data
      categories.js             #   genre cards
      groups.js                 #   community groups + stats
      heroBooks.js              #   hero cover fan config
      navigation.js             #   top nav + mobile drawer links
    components/
      layout/                   # Header, Sidebar, Footer, Layout (app shell)
      home/                     # Hero, HeroStack
      books/                    # BookCard, BookCover, BookRow, BookSection,
                                # BookCollection, BookSkeletons
      modals/                   # Modal shell, AuthModal, ShelfModal,
                                # PreviewModal, ModalRoot
      recommendations/          # GenreOnboardingGate, GenrePickerModal, SimilarBooks
      ui/                       # EmptyState, ToastStack
    pages/                      # One component per route
      HomePage.jsx
      ForYouPage.jsx
      BrowsePage.jsx
      CategoriesPage.jsx
      MyBooksPage.jsx
      CommunityPage.jsx
      ProfilePage.jsx
    routes/
      ProtectedRoute.jsx        # Redirects signed-out users to home
    styles/                     # Global CSS, split by section
      index.css                 #   imports the files below in order
      01-tokens.css             #   design tokens (colors, fonts, spacing)
      02-base.css               #   reset, base elements, buttons
      03-layout.css             #   header, sidebar, page layout
      04-hero.css               #   home hero + cover fan
      05-books.css              #   book cards, rows, grids, skeletons
      06-pages.css              #   browse, categories, my books, community, profile
      07-overlays.css           #   modals + toasts
      08-footer.css             #   footer
      09-animations.css         #   keyframes
      10-responsive.css         #   media queries
      11-recommendations.css    #   recommendations, similar books, genre picker
```

## Routes (HashRouter)

| URL | Page | Access |
| --- | --- | --- |
| `#/` | Home | Public (recommended row when signed in) |
| `#/for-you` | For you | Signed in |
| `#/browse?q=...` | Browse | Public |
| `#/categories` | Categories | Public |
| `#/my-books` | My books | Signed in |
| `#/community` | Community | Public (joining needs sign in) |
| `#/profile` | Profile | Signed in |

## Backend endpoints used

- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/books/search?q=&limit=&orderBy=&printType=&langRestrict=`
- `GET /api/bookshelf`
- `POST /api/bookshelf/add` (`{ book_id, shelf_type }` where `shelf_type` is `reading`, `wantToRead` or `finished`)
- `POST /api/books/{googleBookId}/preview` (preview tracking, fire-and-forget)
- `GET /api/users/me/genres`, `PUT /api/users/me/genres` (`{ genres, onboardingDone }`)
- `GET /api/recommendations/home?limit=`
- `GET /api/recommendations/for-you?limit=`
- `GET /api/recommendations/popular?limit=`
- `GET /api/recommendations/similar/{googleBookId}?limit=&exclude=`
- `GET /api/community`, `POST /api/community/{id}/join`, `DELETE /api/community/{id}/join`

The JWT is stored as `authToken` in `localStorage` and sent as `Authorization: Bearer <token>`.
The frontend only ever calls the Java backend (never the Python recommender directly).
