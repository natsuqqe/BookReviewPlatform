# Folio · BookReviewPlatform Lab 3

Folio is the React and TypeScript client for the existing .NET 8 API. It uses Vite, React Router, TanStack Query, Lucide SVG icons and plain CSS. All books, ratings, reviews and comments come from the API.

## Start in PowerShell

Use the existing MySQL database and .NET user secrets described in the [repository README](../README.md). The client was built with Node.js 22.22.2 and npm 10.9.7.

### Terminal 1 · API

Skip this command if the API is already running on port 5074.

```powershell
Set-Location 'C:\Users\danil\Documents\BookReviewPlatform\BookReviewPlatform.Api'
dotnet run --launch-profile http
```

### Terminal 2 · Frontend

```powershell
Set-Location 'C:\Users\danil\Documents\BookReviewPlatform\BookReviewPlatform.Client'
npm ci
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Open [Folio](http://127.0.0.1:5174/). Run `npm ci` on a fresh checkout or after the lockfile changes. Use `Ctrl+C` in the relevant terminal to stop either server.

### Check the build and the proxy

In another PowerShell terminal while both servers are running, run the following commands.

```powershell
Set-Location 'C:\Users\danil\Documents\BookReviewPlatform\BookReviewPlatform.Client'
npm run typecheck
npm run build
Invoke-RestMethod -Uri 'http://127.0.0.1:5174/api/books?page=1&pageSize=4'
```

A successful build writes `dist/`. The last command returns `total`, `page`, `pageSize` and `books`.

## How the client connects

- [vite.config.ts](vite.config.ts) forwards `/api` in development and preview to `http://localhost:5074`. No backend CORS change is needed. Set `$env:API_PROXY_TARGET` before starting Vite to use a different backend host.
- [src/api/client.ts](src/api/client.ts) uses `/api` by default. An optional `VITE_API_BASE_URL` sets the entire client API prefix, including `/api`. An absolute URL bypasses the Vite proxy. A production web server needs a matching API route and an SPA fallback for deep links. Keep secrets out of client environment variables.
- [Catalog](src/pages/Catalog.tsx) sends `search`, `genre`, `page` and `pageSize` to the server. It displays four records per page and preserves the filters in the URL. [useLibrary](src/api/library.ts) reads the paginated book list in batches of up to 100 for genre options, discovery and the local shelf. Featured books use average rating, with the illustrated collection first for ties.
- [Book details](src/pages/Details.tsx) reads the reviews returned by `GET /api/books/{id}`. [Discussion](src/components/Discussion.tsx) loads comments from `GET /api/books/{bookId}/reviews/{reviewId}/comments`. Review writes use `/api/reviews` and comment writes use `/api/comments`, with resource IDs for updates and deletes.
- [AppContext](src/AppContext.tsx) keeps the token and expiry in tab-scoped session storage. Reloading retrieves the current user from `/api/users/me`. Logout, expiration and an authenticated 401 end the session. Registration creates a Member and then logs in. A 403 keeps the session and displays a permission error.
- Members edit their own reviews and comments. Administrators can also remove others’ posts, add books from Catalog, and edit or delete books from the detail page. The API makes the final authorization decision. Deleting a book also deletes its reviews and comments. Deleting a review also deletes its comments.
- [My shelf](src/pages/Shelf.tsx) stores only book IDs, optional target dates and finished flags in local storage, separately for guests and each account. These plans stay in the current browser and origin. They do not sync across devices.
- [BookCard](src/components/BookCard.tsx) matches local illustrations by title and author. A title, author and vector motif provide a fallback for new titles or failed images. [Artwork notes](ARTWORK.md) list the assets and generation prompts.

## Official Lab 3 checklist

| # | Requirement | Where to demonstrate it |
|---|---|---|
| 1 | Responsive design with at least two breakpoints | [layout.css](src/styles/layout.css) changes the navigation at 990px and stacks the hero at 740px. [books.css](src/styles/books.css) also adapts the grid, filters and details. |
| 2 | Responsive images | [base.css](src/styles/base.css) sets `max-width: 100%` and automatic height. [Home](src/pages/Home.tsx) uses `srcSet` and `sizes`. [BookCard](src/components/BookCard.tsx) uses local WebP and SVG covers. |
| 3 | Header, content and footer | [App](src/App.tsx) wraps routed content in `main`. [Navigation](src/components/Navigation.tsx) has the brand, links, search, account controls, footer links and copyright. |
| 4 | Multiple form controls | [AuthDialog](src/components/AuthDialog.tsx) uses email and password. [BookEditor](src/components/BookEditor.tsx) uses text, number and textarea. [Catalog](src/pages/Catalog.tsx) uses search and select. [ReadingPlan](src/components/ReadingPlan.tsx) uses date and checkbox. [Discussion](src/components/Discussion.tsx) uses rating radios. |
| 5 | Smooth, purposeful animation | [base.css](src/styles/base.css), [layout.css](src/styles/layout.css) and [books.css](src/styles/books.css) animate dialogs, feedback, menus, loading and book hover. Reduced motion is supported. |
| 6 | Responsive navigation | [Navigation](src/components/Navigation.tsx) provides a desktop bar and a collapsible menu with Escape, outside-click dismissal and `aria-expanded`. |
| 7 | Vector icons | [Folio mark](public/folio.svg), [local cover art](public/covers) and Lucide icons in the navigation, planner, catalog and rating controls. |
| 8 | Non-standard fonts | [base.css](src/styles/base.css) loads DM Sans and Source Serif 4 from locally bundled Fontsource variable fonts. |
| 9 | Informational modal | Select About in the header or About & help in the footer. [App](src/App.tsx) uses [Modal](src/components/Modal.tsx) with a native modal dialog, title and close button. |
| 10 | Responsive alignment | [books.css](src/styles/books.css) uses grid and scroll snapping for the featured row, a responsive catalog grid and stacked mobile details. [layout.css](src/styles/layout.css) aligns the shared page wrappers. |
| 11 | Accessible, consistent forms | [base.css](src/styles/base.css) provides shared field styles and visible focus. [Discussion](src/components/Discussion.tsx), [BookEditor](src/components/BookEditor.tsx) and [AuthDialog](src/components/AuthDialog.tsx) use labels, native constraints and announced errors. |

## Suggested walkthrough

1. Open About and dismiss it with Escape. Resize to a phone width and open the menu.
2. Browse featured books, search by author, filter by genre and clear the filters. Move between catalog pages.
3. Open a book, read its reviews and expand a comment thread. Bookmark the book and set a target date. Reload My shelf to verify persistence.
4. With a Member account, choose a book you have not reviewed. Submit a rating and review, edit it and add a comment. Check that other members’ posts have no edit controls.
5. With an Administrator account, create a temporary book, edit it, and check the deletion confirmation. Only confirm deletion for disposable records.
