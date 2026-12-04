# Feature checklist

## Implemented demo flows

- [x] Responsive app shell, side navigation, mobile navigation, content shelves, and mini reading controller
- [x] Personalized homepage and weighted/diverse mock recommendations
- [x] Discovery topic filters and search text/format/language filters
- [x] Publication detail and author profiles
- [x] Save/unsave publications and follow/unfollow authors
- [x] Personal library search, filters, sorting, grid/list views, and playlist create/detail/add/remove/reorder/follow flows
- [x] Publication-card save and add-to-playlist actions
- [x] Reader themes, font sizing, progress, bookmarks, and resume entry points
- [x] Profile interests and privacy demo toggles; reader notes, reactions, club membership/creation, and organization follows persist locally
- [x] Creator drafts/publication status and validated local cover/document selection with image preview
- [x] Clearly simulated auth, checkout, creator analytics, and admin views
- [x] Recommendation and media validation unit tests; production service worker shell caching

## Not yet implemented

- [ ] Server-side authentication, sessions, authorization, privacy, and protected routes
- [ ] PDF.js/EPUB.js document rendering and rich chapter/table-of-contents data
- [ ] TipTap rich-text editor, production media transfer, Cloudinary authorization, and publishing API
- [ ] Server-backed comments/replies, collaborative playlists, club discussions/invitations, and organization APIs
- [ ] Real payments, wallets, purchases, and payment-provider integrations
- [ ] Full WCAG audit, end-to-end Playwright coverage, and route-level lazy loading

## Demo-only simulations

- Login/registration accepts demo form input but creates no real account or session.
- Checkout, creator analytics/earnings, and admin moderation use sample values only.
- Publication notes/reactions, follows, club membership, profile privacy, playlists, and reader state persist in this browser; they are not shared with other users or enforced as access controls.
- Creator media selection validates local files and previews a cover; it does not upload the selected files or publish content to a server.
- The reader displays sample text. The local PDF/EPUB chooser does not parse or render those formats.

## Requires backend integration

- Identity, sessions, authorization, privacy enforcement, premium entitlements, and payment status.
- Shared publication/search/recommendation data, user activity, comments/replies, follows, clubs, and organizations.
- Signed media uploads, publication lifecycle, analytics, purchase history, wallets, and regional payment providers.
- Admin role checks and moderation actions. Client-side demo state is never an authorization boundary.
