import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import {
  ArrowDownWideNarrow, ArrowLeft, ArrowRight, Bookmark, BookOpen, Check, ChevronDown, ChevronUp,
  CircleHelp, Compass, Feather, Globe2, Grid2X2, Heart, Home, Library, List, LockKeyhole,
  ListMusic, Menu, MoreHorizontal, Plus, Search, Settings, Share2,
  Sparkles, Sun, Users, X,
} from "lucide-react";
import { Link, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { authors, publications, readingPlaylists } from "./data";
import { publicationProvider } from "./services/api";
import { recommendPublications } from "./services/recommendations";
import { useLibbyStore, type ServerReadingHistoryItem } from "./store";
import { useAuthStore } from "./auth-store";
import {
  createChapterBookmark,
  getBookmarks,
  getReaderChapter,
  getReaderPublication,
  getReadingHistory,
  listReaderChapters,
  removeBookmark,
  saveReadingProgress,
  toReaderPublication,
  type BookmarkRecord,
  type ReaderChapterContent,
  type ReaderChapterSummary,
  type ReaderPublicationRecord,
} from "./services/reader";
import {
  createCreatorBook,
  createCreatorChapter,
  deleteCreatorBook,
  deleteCreatorChapter,
  getCreatorBook,
  listCreatorBooks,
  reorderCreatorChapters,
  setBookStatus,
  setChapterStatus,
  updateCreatorBook,
  updateCreatorChapter,
  uploadBookCover,
  type BookInput,
  type CreatorBook,
  type CreatorChapter,
} from "./services/creator";
import { AdminUsersPage } from "./components/AdminUsersPage";
import {
  forgotPassword,
  getAuthErrorMessage,
  login,
  logout,
  me,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from "./services/auth";
import type { Author, Publication, ReadingComment } from "./types";

const interests = ["Technology", "Climate", "Culture", "Science", "Education", "Health", "Fiction", "Design"];
const EMPTY_COMMENTS: ReadingComment[] = [];
const useLiveCatalogue = import.meta.env.PROD || import.meta.env.VITE_DATA_PROVIDER === "http";

function getPublication(id?: string) {
  return publications.find((publication) => publication.id === id);
}

function useCataloguePublications() {
  const [items, setItems] = useState(publications);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void publicationProvider.list(controller.signal)
      .then(setItems)
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        const message = typeof cause === "object" && cause !== null && "message" in cause
          ? String(cause.message)
          : "Unable to load publications.";
        setError(message);
      });
    return () => controller.abort();
  }, []);
  return { items, error };
}

function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="discover" element={<DiscoverPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="playlists" element={<PlaylistsPage />} />
        <Route path="playlists/create" element={<CreatePlaylistPage />} />
        <Route path="playlists/:id" element={<PlaylistPage />} />
        <Route path="documents/:id" element={<PublicationPage />} />
        <Route path="read/:id" element={<ReaderPage />} />
        <Route path="authors" element={<AuthorsPage />} />
        <Route path="authors/:id" element={<AuthorPage />} />
        <Route path="profile/me" element={<ProfilePage />} />
        <Route path="profile/edit" element={<ProfilePage editing />} />
        <Route path="following" element={<FollowingPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="clubs" element={<ClubsPage />} />
        <Route path="organizations" element={<OrganizationsPage />} />
        <Route path="studio" element={<CreatorAccess><StudioPage /></CreatorAccess>} />
        <Route path="studio/publications/new" element={<CreatorAccess><EditorPage /></CreatorAccess>} />
        <Route path="studio/publications/:id/edit" element={<CreatorAccess><EditorPage /></CreatorAccess>} />
        <Route path="studio/publications" element={<CreatorAccess><StudioPage /></CreatorAccess>} />
        <Route path="studio/analytics" element={<CreatorAccess><StudioPage /></CreatorAccess>} />
        <Route path="studio/earnings" element={<CreatorAccess><StudioPage /></CreatorAccess>} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<ProfilePage editing />} />
        <Route path="login" element={<AuthPage />} />
        <Route path="register" element={<AuthPage register />} />
        <Route path="forgot-password" element={<AuthPage forgot />} />
        <Route path="reset-password" element={<AuthPage reset />} />
        <Route path="verify-email" element={<AuthPage verify />} />
        <Route path="onboarding" element={<ProfilePage editing />} />
        <Route path="checkout/:id" element={<CheckoutPage />} />
        <Route path="purchases" element={<LibraryPage />} />
        <Route path="wallet" element={<CheckoutPage />} />
        <Route path="admin/*" element={<AdminPage />} />
        <Route path="*" element={<HomePage />} />
      </Route>
    </Routes>
  );
}

function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const playlists = useLibbyStore((state) => state.playlists);
  const currentId = useLibbyStore((state) => state.currentPublicationId);
  const savedCurrent = useLibbyStore((state) => state.currentPublication);
  const serverReadingHistory = useLibbyStore((state) => state.serverReadingHistory);
  const authUser = useAuthStore((state) => state.user);
  const hasServerCurrent = authUser && serverReadingHistory.some(
    (item) => item.slug === currentId && item.percentComplete < 100,
  );
  const current = useLiveCatalogue
    ? hasServerCurrent && savedCurrent?.id === currentId ? savedCurrent : null
    : savedCurrent?.id === currentId
      ? savedCurrent
      : getPublication(currentId ?? undefined);
  const setCurrentPublication = useLibbyStore((state) => state.setCurrentPublication);
  const setServerReadingHistory = useLibbyStore((state) => state.setServerReadingHistory);
  const setAuthUser = useAuthStore((state) => state.setUser);
  const setAuthInitialized = useAuthStore((state) => state.setInitialized);

  useEffect(() => {
    void me().then((user) => {
      setAuthUser(user);
      setAuthInitialized(true);
    });
  }, [setAuthInitialized, setAuthUser]);

  useEffect(() => {
    if (!authUser) return;
    let active = true;
    void getReadingHistory()
      .then(({ data }) => {
        if (!active) return;
        const history = data.map((item) => ({
          publicationId: item.publicationId,
          slug: item.publication.slug,
          title: item.publication.title,
          currentChapterId: item.currentChapterId,
          currentChapterTitle: item.currentChapter?.title ?? null,
          percentComplete: Number(item.percentComplete),
          lastReadAt: item.lastReadAt,
        }));
        setServerReadingHistory(history);
        const currentItem = history.find((item) => item.percentComplete < 100);
        if (!currentItem) return;
        void getReaderPublication(currentItem.slug)
          .then((record) => {
            if (active) setCurrentPublication(toReaderPublication(record));
          })
          .catch(() => {
            if (active) toast.error("Couldn't load your current read.");
          });
      })
      .catch(() => {
        if (active) toast.error("Couldn't sync your reading history.");
      });
    return () => {
      active = false;
    };
  }, [authUser, setCurrentPublication, setServerReadingHistory]);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query)}`);
    setSidebarOpen(false);
  }

  return (
    <div className="app-frame">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <Link className="brand" to="/" onClick={() => setSidebarOpen(false)}>
          <span className="brand-mark"><BookOpen size={20} strokeWidth={2.2} /></span>
          <span>libby<span className="brand-accent">app</span></span>
        </Link>
        <div className="side-primary">
          <SideLink to="/" icon={<Home />} label="Home" onClick={() => setSidebarOpen(false)} />
          <SideLink to="/search" icon={<Search />} label="Search" onClick={() => setSidebarOpen(false)} />
          <SideLink to="/discover" icon={<Compass />} label="Discover" onClick={() => setSidebarOpen(false)} />
        </div>
        <div className="side-library">
          <div className="side-heading"><Library size={18} /><span>Your space</span><Link to="/playlists/create" aria-label="Create a playlist"><Plus size={18} /></Link></div>
          <SideLink to="/library" icon={<BookOpen />} label="Your library" onClick={() => setSidebarOpen(false)} />
          <SideLink to="/playlists" icon={<ListMusic />} label="Reading playlists" onClick={() => setSidebarOpen(false)} />
          <SideLink to="/following" icon={<Heart />} label="Following" onClick={() => setSidebarOpen(false)} />
          <SideLink to="/activity" icon={<Users />} label="Reading activity" onClick={() => setSidebarOpen(false)} />
          <SideLink to="/clubs" icon={<Users />} label="Book clubs" onClick={() => setSidebarOpen(false)} />
          <SideLink to="/organizations" icon={<Globe2 />} label="Organizations" onClick={() => setSidebarOpen(false)} />
        </div>
        {!useLiveCatalogue && <div className="sidebar-playlists">
          <p className="eyebrow">YOUR PLAYLISTS</p>
          {playlists.map((playlist) => (
            <Link key={playlist.id} to={`/playlists/${playlist.id}`} className="sidebar-playlist" onClick={() => setSidebarOpen(false)}>
              {playlist.name}
            </Link>
          ))}
          <Link className="sidebar-playlist" to="/playlists/slow-sunday">A Slow Sunday</Link>
          <Link className="sidebar-playlist" to="/playlists/climate-hope">Climate, With Hope</Link>
        </div>}
        <div className="sidebar-bottom">
          <SideLink to="/studio" icon={<Feather />} label="Creator Studio" onClick={() => setSidebarOpen(false)} />
          {authUser?.role === "ADMIN" && <SideLink to="/admin" icon={<Users />} label="Manage users" onClick={() => setSidebarOpen(false)} />}
          <SideLink to="/settings" icon={<Settings />} label="Settings" onClick={() => setSidebarOpen(false)} />
          {authUser ? (
            <div className="account-chip">
              <span className="user-avatar">{authUser.profile?.displayName?.[0]?.toUpperCase() ?? authUser.username[0]?.toUpperCase()}</span>
              <span><strong>{authUser.profile?.displayName ?? authUser.username}</strong><small>{authUser.role.charAt(0) + authUser.role.slice(1).toLowerCase()} account</small></span>
              <button aria-label="Log out" onClick={() => { void logout().then(() => { setAuthUser(null); setServerReadingHistory([]); navigate("/"); }); }}><X size={16} /></button>
            </div>
          ) : (
            <div className="account-chip">
              <span className="user-avatar">G</span>
              <span><strong>Guest reader</strong><small>Free browsing</small></span>
              <Link to="/login" aria-label="Log in"><ChevronDown size={16} /></Link>
            </div>
          )}
        </div>
      </aside>
      {sidebarOpen && <button className="sidebar-scrim" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}

      <main className="main-column">
        <header className="topbar">
          <div className="topbar-start">
            <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu /></button>
            <div className="history-buttons">
              <button className="circle-button" onClick={() => navigate(-1)} aria-label="Go back"><ArrowLeft size={17} /></button>
              <button className="circle-button" onClick={() => navigate(1)} aria-label="Go forward"><ArrowRight size={17} /></button>
            </div>
            <form className="global-search" onSubmit={submitSearch}>
              <Search size={18} />
              <input ref={searchInputRef} aria-label="Search publications, authors, topics" placeholder="What would you like to read?" value={query} onChange={(event) => setQuery(event.target.value)} />
              <kbd>Ctrl K</kbd>
            </form>
          </div>
          <div className="topbar-actions">
            <Link className="quiet-link create-link" to="/studio/publications/new"><Plus size={17} /> Create</Link>
            <Link className="circle-button notification-button" to="/notifications" aria-label="Notifications"><span className="notification-dot" /><Sun size={17} /></Link>
            {authUser ? (
              <Link to="/profile/me" className="top-profile">
                <span className="user-avatar">{authUser.profile?.displayName?.[0]?.toUpperCase() ?? authUser.username[0]?.toUpperCase()}</span>
                <span>{authUser.profile?.displayName?.split(" ")[0] ?? authUser.username}</span>
              </Link>
            ) : (
              <Link to="/login" className="top-profile"><span className="user-avatar">G</span><span>Log in</span></Link>
            )}
          </div>
        </header>
        <div className="page-scroll"><Outlet /></div>
        {current && <MiniReader publication={current} />}
      </main>
      <aside className="right-rail">
        <div className="rail-header"><span className="eyebrow">YOUR READING</span></div>
        {current ? <RightNow publication={current} /> : <div className="rail-empty"><BookOpen size={23} /><p>Your reading corner</p><span>Start something good and your progress will live here.</span></div>}
        {!useLiveCatalogue && <>
          <div className="rail-divider" />
          <p className="eyebrow">A GOOD NEXT READ</p>
          <MiniRecommendation publication={publications[4]} />
          <div className="rail-note"><Sparkles size={16} /><span>Picked for your interest in <b>ideas that make a difference</b>.</span></div>
        </>}
      </aside>
      <nav className="mobile-nav">
        <MobileNav to="/" icon={<Home />} label="Home" />
        <MobileNav to="/search" icon={<Search />} label="Search" />
        <MobileNav to="/library" icon={<Library />} label="Library" />
        <MobileNav to="/studio/publications/new" icon={<Plus />} label="Create" />
        <MobileNav to="/profile/me" icon={<Users />} label="Profile" />
      </nav>
    </div>
  );
}

function SideLink({ to, icon, label, onClick }: { to: string; icon: ReactNode; label: string; onClick?: () => void }) {
  return <NavLink to={to} end={to === "/"} onClick={onClick} className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>{icon}<span>{label}</span></NavLink>;
}

function MobileNav({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return <NavLink to={to} end={to === "/"} className={({ isActive }) => `mobile-nav-link ${isActive ? "active" : ""}`}>{icon}<span>{label}</span></NavLink>;
}

function CreatorAccess({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);
  if (!initialized) return <div className="content-page"><p>Checking creator access…</p></div>;
  if (!user) {
    return <div className="content-page"><EmptyState title="Sign in to continue" detail="Sign in to access Creator Studio." icon={<LockKeyhole />} action={<Link className="primary-button" to="/login">Log in</Link>} /></div>;
  }
  if (!["AUTHOR", "ORGANIZATION", "ADMIN"].includes(user.role)) {
    return <div className="content-page"><EmptyState title="Creator access required" detail="An administrator must grant your account the Author role before you can open Creator Studio." icon={<Feather />} /></div>;
  }
  return children;
}

function HomePage() {
  const { items: catalogue, error: catalogueError } = useCataloguePublications();
  const savedIds = useLibbyStore((state) => state.savedIds);
  const progress = useLibbyStore((state) => state.progress);
  const serverHistory = useLibbyStore((state) => state.serverReadingHistory);
  const authUser = useAuthStore((state) => state.user);
  const interests = useLibbyStore((state) => state.interests);
  const followed = useLibbyStore((state) => state.followedAuthorIds);
  const bookmarks = useLibbyStore((state) => state.savedIds);
  const savedPublications = useLiveCatalogue
    ? catalogue.filter((book) => savedIds.includes(book.id))
    : savedIds.map(getPublication).filter((book): book is Publication => Boolean(book));
  const continueReading = useLiveCatalogue ? [] : publications.filter((item) => {
    const value = progress[item.id] ?? item.progress ?? 0;
    return value > 0 && value < 100;
  });
  const today = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const tailored = useMemo(() => {
    return recommendPublications(catalogue, {
      interests,
      savedIds: bookmarks,
      followedAuthorIds: followed,
      readingIds: Object.keys(progress),
      limit: 6,
    });
  }, [catalogue, interests, bookmarks, followed, progress]);
  const followedItems = catalogue.filter((publication) => followed.includes(publication.authorId));

  return <div className="content-page home-page">
    <section className="welcome-row">
      <div><p className="eyebrow">{today.toUpperCase()}</p><h1>Your next <em>great read</em> is here.</h1><p className="subheading">A little inspiration, chosen for your curious mind.</p></div>
      <Link to="/discover" className="text-button">Explore the world <ArrowRight size={16} /></Link>
    </section>
    {catalogueError && <p className="reader-access-note" role="alert">Couldn't load the catalogue: {catalogueError}</p>}
    {authUser ? (
      serverHistory.some((item) => item.percentComplete < 100) && <Shelf title="Pick up where you left off" action="Your reading" actionTo="/library">
        {serverHistory.filter((item) => item.percentComplete < 100).slice(0, 4).map((item) => <ServerHistoryCard key={item.publicationId} item={item} />)}
      </Shelf>
    ) : continueReading.length > 0 && <Shelf title="Pick up where you left off" action="Your reading" actionTo="/library">
      {continueReading.slice(0, 4).map((book) => <PublicationCard key={book.id} publication={book} progress={progress[book.id] ?? book.progress} />)}
    </Shelf>}
    <Shelf title="Made for you" subtitle="A thoughtful mix based on what you love" action="Tune your taste" actionTo="/profile/edit">
      {tailored.map((book) => <PublicationCard key={book.id} publication={book} />)}
    </Shelf>
    {!useLiveCatalogue && <Shelf title="Fresh perspectives" subtitle="Voices worth making room for" action="Meet the authors" actionTo="/authors">
      {authors.slice(0, 4).map((author) => <AuthorCard key={author.id} author={author} />)}
    </Shelf>}
    {!useLiveCatalogue && <Shelf title="Reading, in good company" subtitle="Curated paths through big ideas" action="All playlists" actionTo="/playlists">
      {readingPlaylists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}
    </Shelf>}
    {followedItems.length > 0 && <Shelf title="New from your people" subtitle="Latest from the authors you follow" action="Following" actionTo="/following">
      {followedItems.map((book) => <PublicationCard key={book.id} publication={book} />)}
    </Shelf>}
    {savedPublications.length > 0 && <Shelf title="Saved for a quieter moment" action="Open your library" actionTo="/library">
      {savedPublications.map((book) => <PublicationCard key={book.id} publication={book} />)}
    </Shelf>}
    <div className="region-note"><Globe2 size={17} /><span>Reading travels well. Discover ideas from around the world, in your language.</span><Link to="/discover">Find your next perspective <ArrowRight size={14} /></Link></div>
  </div>;
}

function ServerHistoryCard({ item }: { item: ServerReadingHistoryItem }) {
  return <Link to={`/read/${item.slug}`} className="server-history-card">
    <span className="eyebrow">{item.currentChapterTitle ?? "Continue reading"}</span>
    <strong>{item.title}</strong>
    <span className="history-card-progress"><i style={{ width: `${item.percentComplete}%` }} /></span>
    <small>{item.percentComplete}% complete</small>
  </Link>;
}

function Shelf({ title, subtitle, action, actionTo = "/discover", children }: { title: string; subtitle?: string; action?: string; actionTo?: string; children: ReactNode }) {
  return <section className="shelf">
    <div className="shelf-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action && <Link to={actionTo} className="shelf-action">{action}<ArrowRight size={14} /></Link>}</div>
    <div className="shelf-track">{children}</div>
  </section>;
}

function PublicationCard({ publication, progress }: { publication: Publication; progress?: number }) {
  const saved = useLibbyStore((state) => state.savedIds.includes(publication.id));
  const toggleSaved = useLibbyStore((state) => state.toggleSaved);
  const authUser = useAuthStore((state) => state.user);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const playlists = useLibbyStore((state) => state.playlists);
  const addToPlaylist = useLibbyStore((state) => state.addToPlaylist);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!menuOpen) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && !menuRef.current?.contains(target) && !menuButtonRef.current?.contains(target)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);
  return <article className="publication-card">
    <button className="cover-button" onClick={() => navigate(`/documents/${publication.id}`)} aria-label={`View ${publication.title}`}>
      <Cover publication={publication} />
      {progress !== undefined && <span className="cover-progress"><i style={{ width: `${progress}%` }} /></span>}
      <span className="cover-play"><BookOpen size={19} /></span>
    </button>
    <div className="card-title-row"><Link to={`/documents/${publication.id}`} className="card-title">{publication.title}</Link><button className={`tiny-action ${saved ? "saved" : ""}`} onClick={() => authUser ? toggleSaved(publication.id) : setAuthDialogOpen(true)} aria-label={saved ? "Remove from saved" : "Save publication"}><Bookmark size={15} fill={saved ? "currentColor" : "none"} /></button><button ref={menuButtonRef} className="tiny-action" aria-label={`More options for ${publication.title}`} aria-haspopup="menu" aria-expanded={menuOpen} onClick={(event) => {
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      setMenuPosition({
        top: Math.max(8, Math.min(rect.bottom + 6, window.innerHeight - 190)),
        left: Math.max(8, Math.min(rect.right - 220, window.innerWidth - 228)),
      });
      setMenuOpen(true);
    }}><MoreHorizontal size={15} /></button></div>
    {menuOpen && createPortal(<div ref={menuRef} className="card-context-menu" style={menuPosition} role="menu"><span className="eyebrow">ADD TO PLAYLIST</span>{playlists.length ? playlists.map((playlist) => {
      const alreadyAdded = playlist.items.includes(publication.id);
      return <button role="menuitem" key={playlist.id} disabled={alreadyAdded} onClick={() => { addToPlaylist(playlist.id, publication.id); setMenuOpen(false); toast.success(alreadyAdded ? "Already in this playlist" : `Added to ${playlist.name}`); }}>{alreadyAdded ? <Check size={14} /> : <Plus size={14} />}{playlist.name}</button>;
    }) : <Link to="/playlists/create" onClick={() => setMenuOpen(false)}>Create a playlist</Link>}<Link to="/playlists/create" onClick={() => setMenuOpen(false)}><Plus size={14} /> New playlist</Link></div>, document.body)}
    <Link to={`/authors/${publication.authorId}`} className="card-byline">{publication.author}</Link>
    <div className="card-meta"><span>{publication.kind}</span><span>·</span><span>{publication.minutes} min</span>{publication.price === "Premium" && <span className="premium-tag">PLUS</span>}</div>
    {authDialogOpen && createPortal(
      <div className="dialog-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) setAuthDialogOpen(false); }}>
        <section className="form-panel club-dialog" role="dialog" aria-modal="true" aria-labelledby="save-auth-title">
          <div className="dialog-heading"><div><span className="eyebrow">YOUR PERSONAL LIBRARY</span><h2 id="save-auth-title">Create your free account</h2></div><button className="icon-button" onClick={() => setAuthDialogOpen(false)} aria-label="Close dialog"><X size={17} /></button></div>
          <p>Create your free LibbyApp account to save this favourite read and access your personal library anywhere.</p>
          <div className="dialog-actions"><button className="secondary-button" onClick={() => setAuthDialogOpen(false)}>Continue exploring</button><button className="secondary-button" onClick={() => navigate("/login")}>Log in</button><button className="primary-button" onClick={() => navigate("/register")}>Create account</button></div>
        </section>
      </div>,
      document.body,
    )}
  </article>;
}

function Cover({ publication, className = "" }: { publication: Publication; className?: string }) {
  return <span className={`cover-art cover-${publication.category.toLowerCase()} ${className}`}>
    <img src={publication.cover} alt="" loading="lazy" />
    <span className="cover-shade" />
    <span className="cover-copy"><small>{publication.category}</small><strong>{publication.title}</strong><i>{publication.author}</i></span>
  </span>;
}

function AuthorCard({ author }: { author: Author }) {
  const followed = useLibbyStore((state) => state.followedAuthorIds.includes(author.id));
  const toggleFollow = useLibbyStore((state) => state.toggleFollow);
  return <article className="author-card">
    <Link to={`/authors/${author.id}`} className="author-avatar-wrap"><img src={author.avatar} alt={author.name} loading="lazy" /></Link>
    <Link to={`/authors/${author.id}`} className="author-card-name">{author.name}</Link>
    <p>{author.role}</p><small>{author.followers} readers</small>
    <button className={`follow-button ${followed ? "following" : ""}`} onClick={() => { toggleFollow(author.id); toast.success(followed ? `Unfollowed ${author.name}` : `Following ${author.name}`); }}>{followed ? <><Check size={14} /> Following</> : <><Plus size={14} /> Follow</>}</button>
  </article>;
}

function PlaylistCard({ playlist }: { playlist: { id: string; name: string; by: string; ids: string[]; color: string } }) {
  const count = playlist.ids.length;
  return <Link to={`/playlists/${playlist.id}`} className="playlist-card">
    <span className={`playlist-art art-${playlist.color}`}><ListMusic size={28} /><b>{playlist.name}</b></span>
    <span className="playlist-title">{playlist.name}</span><span className="card-byline">{count} reads · {playlist.by}</span>
  </Link>;
}

function DiscoverPage() {
  const { items: catalogue, error } = useCataloguePublications();
  const categories = ["All", "Technology", "Climate", "Culture", "Science", "Education"];
  const [category, setCategory] = useState("All");
  const matching = catalogue.filter((item) => category === "All" || item.category === category);
  return <div className="content-page">
    <PageHeading eyebrow="A WORLD OF IDEAS" title="Discover" description="Follow your curiosity. There’s always another perspective." />
    {error && <p className="reader-access-note" role="alert">Couldn't load the catalogue: {error}</p>}
    <div className="topic-tabs">{categories.map((item) => <button key={item} className={category === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <section className="discover-feature"><div><span className="eyebrow">THIS WEEK'S COLLECTION</span><h2>Small ideas.<br />Wider horizons.</h2><p>A handpicked reading journey through the things shaping our world.</p><Link to="/playlists/slow-sunday" className="primary-button">Explore the collection <ArrowRight size={16} /></Link></div><div className="feature-covers">{matching.slice(0, 3).map((publication) => <Link key={publication.id} to={`/documents/${publication.id}`}><Cover publication={publication} /></Link>)}</div></section>
    <Shelf title={`${category === "All" ? "Worth your time" : `${category} reads`}`} subtitle={`${matching.length} publications to explore`}>
      {matching.map((book) => <PublicationCard key={book.id} publication={book} />)}
    </Shelf>
    <Shelf title="Writers with something to say">{authors.map((author) => <AuthorCard key={author.id} author={author} />)}</Shelf>
  </div>;
}

function SearchPage() {
  const { items: catalogue, error: catalogueError } = useCataloguePublications();
  const [params, setParams] = useSearchParams();
  const [term, setTerm] = useState(params.get("q") ?? "");
  const [debouncedTerm, setDebouncedTerm] = useState(term);
  const [type, setType] = useState("All formats");
  const [language, setLanguage] = useState("Any language");
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedTerm(term), 250);
    return () => window.clearTimeout(timer);
  }, [term]);
  const normalized = debouncedTerm.trim().toLowerCase();
  const results = catalogue.filter((item) => {
    const matchesText = !normalized || `${item.title} ${item.author} ${item.category} ${item.description}`.toLowerCase().includes(normalized);
    const matchesType = type === "All formats" || item.kind === type;
    const matchesLanguage = language === "Any language" || item.language === language;
    return matchesText && matchesType && matchesLanguage;
  });
  function updateTerm(value: string) { setTerm(value); setParams(value ? { q: value } : {}); }
  return <div className="content-page">
    <PageHeading eyebrow="FIND YOUR NEXT READ" title="Search" description="Books, research, articles, and the people behind them." />
    {catalogueError && <p className="reader-access-note" role="alert">Couldn't load the catalogue: {catalogueError}</p>}
    <div className="search-page-input"><Search size={20} /><input autoFocus value={term} onChange={(event) => updateTerm(event.target.value)} placeholder="Try “climate”, an author, or a big question…" /></div>
    <div className="filter-row"><label>Format<select value={type} onChange={(event) => setType(event.target.value)}><option>All formats</option><option>Book</option><option>Article</option><option>Research</option></select></label><label>Language<select value={language} onChange={(event) => setLanguage(event.target.value)}><option>Any language</option><option>English</option><option>Italian</option><option>Swahili</option></select></label><button className="quiet-link" onClick={() => { updateTerm(""); setType("All formats"); setLanguage("Any language"); }}><X size={15} /> Clear filters</button></div>
    {normalized && <p className="results-caption">{results.length} results for <strong>“{term}”</strong></p>}
    {results.length ? <div className="card-grid">{results.map((book) => <PublicationCard key={book.id} publication={book} />)}</div> : <EmptyState title="No reads found just yet" detail="Try a different title, topic, or author name." icon={<Search />} />}
    {!normalized && <Shelf title="Popular right now">{catalogue.slice(0, 4).map((book) => <PublicationCard key={book.id} publication={book} />)}</Shelf>}
  </div>;
}

function LibraryPage() {
  const [filter, setFilter] = useState("All");
  const [sortByTitle, setSortByTitle] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [listView, setListView] = useState(false);
  const savedIds = useLibbyStore((state) => state.savedIds);
  const progress = useLibbyStore((state) => state.progress);
  const serverHistory = useLibbyStore((state) => state.serverReadingHistory);
  const authUser = useAuthStore((state) => state.user);
  const playlists = useLibbyStore((state) => state.playlists);
  const selected = publications.filter((item) => {
    if (filter === "Saved") return savedIds.includes(item.id);
    if (filter === "In progress") {
      const value = progress[item.id] ?? item.progress ?? 0;
      return value > 0 && value < 100;
    }
    if (filter === "Completed") return progress[item.id] === 100;
    if (filter === "Books" || filter === "Articles" || filter === "Research") return item.kind === filter.replace(/s$/, "");
    return savedIds.includes(item.id) || progress[item.id] !== undefined || item.progress !== undefined;
  }).filter((item) => `${item.title} ${item.author} ${item.category}`.toLowerCase().includes(searchText.trim().toLowerCase()))
    .sort((a, b) => sortByTitle ? a.title.localeCompare(b.title) : publications.indexOf(a) - publications.indexOf(b));
  return <div className="content-page">
    <PageHeading eyebrow="YOUR PERSONAL COLLECTION" title="Your library" description="Everything you’ve saved, started, and want to come back to." />
    {authUser && serverHistory.length > 0 && <section className="library-playlists">
      <div className="shelf-heading"><h2>Reading history</h2></div>
      <div className="server-history-list">{serverHistory.map((item) => <ServerHistoryCard key={item.publicationId} item={item} />)}</div>
    </section>}
    <div className="library-toolbar"><div className="topic-tabs">{["All", "Books", "Articles", "Research", "Saved", "In progress", "Completed"].map((item) => <button key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><div className="library-view-tools"><label className="library-search"><Search size={14} /><input value={searchText} onChange={(event) => setSearchText(event.target.value)} aria-label="Search your library" placeholder="Search library" /></label><button className="quiet-link" onClick={() => setSortByTitle(!sortByTitle)}><ArrowDownWideNarrow size={16} /> {sortByTitle ? "Title A–Z" : "Recently added"} <ChevronDown size={14} /></button><button className="view-toggle" onClick={() => setListView(!listView)} aria-label={listView ? "Switch to grid view" : "Switch to list view"}>{listView ? <Grid2X2 size={16} /> : <List size={17} />}</button></div></div>
    {selected.length ? <div className={`card-grid ${listView ? "card-list" : ""}`}>{selected.map((item) => <PublicationCard key={item.id} publication={item} progress={progress[item.id] ?? item.progress} />)}</div> : <EmptyState title={searchText ? "No matching reads" : "A fresh page"} detail={searchText ? "Try another title, author, or topic." : "Save a publication or start reading to build your personal library."} icon={<Library />} action={<Link to="/discover" className="primary-button">Explore reads</Link>} />}
    <div className="library-playlists"><div className="shelf-heading"><h2>Your reading playlists</h2><Link to="/playlists" className="shelf-action">See all <ArrowRight size={14} /></Link></div><div className="playlist-row">{playlists.map((playlist, index) => <Link key={playlist.id} to={`/playlists/${playlist.id}`} className="playlist-tile"><span className={`playlist-tile-icon tone-${index % 3}`}><ListMusic /></span><span><b>{playlist.name}</b><small>{playlist.items.length} publications</small></span><ArrowRight size={16} /></Link>)}</div></div>
  </div>;
}

function PlaylistsPage() {
  const personal = useLibbyStore((state) => state.playlists);
  return <div className="content-page">
    <PageHeading eyebrow="READING, YOUR WAY" title="Reading playlists" description="Curated paths through books, essays, and ideas." action={<Link className="primary-button" to="/playlists/create"><Plus size={17} /> Create playlist</Link>} />
    <Shelf title="Curated by LibbyApp" subtitle="A good place to begin">{readingPlaylists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}</Shelf>
    <section className="shelf"><div className="shelf-heading"><div><h2>Your playlists</h2><p>Collections you’ve put together</p></div></div>{personal.length ? <div className="card-grid playlist-grid">{personal.map((playlist, index) => <Link key={playlist.id} to={`/playlists/${playlist.id}`} className="playlist-card"><span className={`playlist-art art-${["lilac", "forest", "amber"][index % 3]}`}><ListMusic size={28} /><b>{playlist.name}</b></span><span className="playlist-title">{playlist.name}</span><span className="card-byline">{playlist.items.length} reads · {playlist.private ? "Private" : "Public"}</span></Link>)}</div> : <EmptyState title="Your first playlist is waiting" detail="Collect the things you want to read next." icon={<ListMusic />} action={<Link to="/playlists/create" className="primary-button">Create playlist</Link>} />}</section>
  </div>;
}

function CreatePlaylistPage() {
  const createPlaylist = useLibbyStore((state) => state.createPlaylist);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    createPlaylist(name.trim(), description.trim(), isPrivate);
    toast.success("Your playlist is ready");
    navigate("/playlists");
  }
  return <div className="content-page narrow-page">
    <Link to="/playlists" className="back-link"><ArrowLeft size={16} /> Back to playlists</Link>
    <PageHeading eyebrow="MAKE IT YOURS" title="Create a playlist" description="Gather the reads you want to return to." />
    <form className="form-panel" onSubmit={submit}>
      <label>Playlist name<input required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Ideas for a long train ride" /></label>
      <label>Description <span className="optional">Optional</span><textarea rows={4} maxLength={240} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What kind of reading belongs here?" /></label>
      <button type="button" className="privacy-note" onClick={() => setIsPrivate(!isPrivate)}><LockKeyhole size={17} /><span><b>{isPrivate ? "Private playlist" : "Public playlist"}</b><small>{isPrivate ? "Only you can see this playlist." : "Anyone can discover and follow this playlist."}</small></span><ChevronDown size={16} /></button>
      <button className="primary-button" type="submit"><Plus size={16} /> Create playlist</button>
    </form>
  </div>;
}

function PlaylistPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const personal = useLibbyStore((state) => state.playlists.find((item) => item.id === id));
  const featured = readingPlaylists.find((item) => item.id === id);
  const addToPlaylist = useLibbyStore((state) => state.addToPlaylist);
  const removeFromPlaylist = useLibbyStore((state) => state.removeFromPlaylist);
  const movePlaylistItem = useLibbyStore((state) => state.movePlaylistItem);
  const toggleSaved = useLibbyStore((state) => state.toggleSaved);
  const following = useLibbyStore((state) => state.followedPlaylistIds.includes(id));
  const togglePlaylistFollow = useLibbyStore((state) => state.togglePlaylistFollow);
  const savedIds = personal?.items ?? featured?.ids ?? [];
  const items = savedIds.map(getPublication).filter((item): item is Publication => Boolean(item));
  const name = personal?.name ?? featured?.name ?? "Reading playlist";
  const description = personal?.description ?? "A considered collection for curious minds.";
  return <div className="content-page playlist-detail">
    <div className="playlist-hero"><span className={`playlist-art large-art art-${featured?.color ?? "lilac"}`}><ListMusic size={40} /><b>{name}</b></span><div><span className="eyebrow">READING PLAYLIST</span><h1>{name}</h1><p>{description}</p><span className="playlist-byline"><span className="user-avatar small-avatar">L</span> Curated for curious minds · {items.length} reads</span><div className="hero-actions"><button className="primary-button" onClick={() => items[0] && navigate(`/read/${items[0].id}`)}><BookOpen size={16} /> Start reading</button><button className={`secondary-button ${following ? "following" : ""}`} onClick={() => { togglePlaylistFollow(id); toast.success(following ? "Playlist removed from your follows" : "Playlist followed"); }}>{following ? <Check size={15} /> : <Plus size={15} />}{following ? "Following" : "Follow"}</button><button className="secondary-button" onClick={() => { navigator.clipboard?.writeText(window.location.href); toast.success("Playlist link copied"); }}><Share2 size={16} /> Share</button></div></div></div>
    <div className="playlist-table-head"><span>#</span><span>Publication</span><span>Format</span><span>Length</span><span>Save</span></div>
    {items.map((item, index) => <div className="playlist-item" key={item.id}><span className="list-index">{String(index + 1).padStart(2, "0")}</span><Link to={`/documents/${item.id}`} className="playlist-item-main"><Cover publication={item} className="tiny-cover" /><span><b>{item.title}</b><small>{item.author}</small></span></Link><span className="muted-cell">{item.kind}</span><span className="muted-cell">{item.minutes} min</span>{personal ? <span className="playlist-row-actions"><button className="tiny-action" disabled={index === 0} onClick={() => movePlaylistItem(personal.id, item.id, -1)} aria-label={`Move ${item.title} up`}><ChevronUp size={14} /></button><button className="tiny-action" disabled={index === items.length - 1} onClick={() => movePlaylistItem(personal.id, item.id, 1)} aria-label={`Move ${item.title} down`}><ChevronDown size={14} /></button><button className="tiny-action" onClick={() => removeFromPlaylist(personal.id, item.id)} aria-label={`Remove ${item.title}`}><X size={14} /></button></span> : <button className="tiny-action" onClick={() => toggleSaved(item.id)} aria-label={`Save ${item.title} to library`}><Bookmark size={16} /></button>}</div>)}
    <div className="add-reads"><h3>Add something to the journey</h3><div className="add-read-options">{publications.filter((item) => !savedIds.includes(item.id)).slice(0, 4).map((item) => <button key={item.id} className="add-read-option" onClick={() => { if (personal) addToPlaylist(personal.id, item.id); else toast.message("Save this playlist to make your own, then add reads."); }}><Cover publication={item} className="tiny-cover" /><span>{item.title}<small>{item.author}</small></span><Plus size={16} /></button>)}</div></div>
  </div>;
}

function PublicationPage() {
  const { id } = useParams();
  const savedPublication = getPublication(id);
  const [remotePublication, setRemotePublication] = useState<Publication | null>(null);
  const [readerChapters, setReaderChapters] = useState<ReaderChapterSummary[]>([]);
  const [detailError, setDetailError] = useState<string | null>(null);
  const publication = useLiveCatalogue ? remotePublication : savedPublication ?? remotePublication;
  const saved = useLibbyStore((state) => state.savedIds.includes(id ?? ""));
  const progress = useLibbyStore((state) => state.progress[id ?? ""]);
  const comments = useLibbyStore((state) => state.comments[id ?? ""] ?? EMPTY_COMMENTS);
  const reacted = useLibbyStore((state) => state.reactedPublicationIds.includes(id ?? ""));
  const toggleSaved = useLibbyStore((state) => state.toggleSaved);
  const addComment = useLibbyStore((state) => state.addComment);
  const toggleReaction = useLibbyStore((state) => state.togglePublicationReaction);
  const navigate = useNavigate();
  const [commentText, setCommentText] = useState("");
  useEffect(() => {
    if (!id || (!useLiveCatalogue && savedPublication)) return;
    let active = true;
    setDetailError(null);
    setRemotePublication(null);
    setReaderChapters([]);
    void Promise.all([getReaderPublication(id), listReaderChapters(id)])
      .then(([record, response]) => {
        if (!active) return;
        setRemotePublication(toReaderPublication(record));
        setReaderChapters(response.chapters);
      })
      .catch((cause: unknown) => {
        if (active) setDetailError(cause instanceof Error ? cause.message : "Unable to load this publication.");
      });
    return () => {
      active = false;
    };
  }, [id, savedPublication]);
  if (!publication) return <EmptyState title={detailError ? "We couldn't load that read" : "Loading publication"} detail={detailError ?? "Retrieving the published book details."} icon={<BookOpen />} action={<Link to="/discover" className="primary-button">Discover reads</Link>} />;
  const author = authors.find((item) => item.id === publication.authorId);
  function submitComment(event: FormEvent) {
    event.preventDefault();
    const message = commentText.trim();
    if (!message || !id) return;
    addComment(id, message);
    setCommentText("");
    toast.success("Your thought was added");
  }
  return <div className="content-page">
    <div className="detail-hero"><Cover publication={publication} className="detail-cover" /><div className="detail-copy">
      <span className="eyebrow">{publication.kind.toUpperCase()} · {publication.category.toUpperCase()}</span><h1>{publication.title}</h1><Link to={`/authors/${publication.authorId}`} className="detail-author">{publication.author}</Link><p>{publication.description}</p>
      <div className="detail-facts"><span><BookOpen size={15} /> {publication.minutes} min read</span><span><Globe2 size={15} /> {publication.language}</span><span className={publication.price === "Free" ? "free-tag" : "premium-tag"}>{publication.price}</span></div>
      <div className="detail-actions"><button className="primary-button" onClick={() => navigate(`/read/${publication.id}`)}><BookOpen size={16} /> {progress ? "Continue reading" : "Read now"}</button><button className="secondary-button" onClick={() => { toggleSaved(publication.id); toast.success(saved ? "Removed from your library" : "Saved to your library"); }}><Bookmark size={16} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved" : "Save"}</button><button className="icon-button round-button" onClick={() => { navigator.clipboard?.writeText(window.location.href); toast.success("Link copied"); }} aria-label="Share publication"><Share2 size={17} /></button></div>
    </div></div>
    <div className="detail-lower"><section><div className="shelf-heading"><h2>About this read</h2></div><p className="body-copy">{publication.description}</p><h3>Published chapters</h3>{readerChapters.length ? readerChapters.map((chapter, index) => <button className="chapter-row" key={chapter.id} disabled={!chapter.accessible} onClick={() => chapter.accessible ? navigate(`/read/${publication.id}?chapter=${encodeURIComponent(chapter.id)}`) : toast.error("This chapter requires an active purchase or entitlement.")}><span>{String(index + 1).padStart(2, "0")}</span><b>{chapter.title}</b>{chapter.accessible ? <BookOpen size={15} /> : <LockKeyhole size={15} />}</button>) : <p className="reader-access-note">{detailError ?? "No published chapters are available yet."}</p>}</section>
      <aside className="about-author"><span className="eyebrow">ABOUT THE AUTHOR</span>{author && <><img src={author.avatar} alt={author.name} /><Link to={`/authors/${author.id}`}><h3>{author.name}</h3></Link><p>{author.bio}</p><FollowButton author={author} /></>}</aside>
    </div>
    <section className="comments-section">
      <div className="shelf-heading"><div><h2>Reader notes</h2><p>Share a thought with the reading community.</p></div><button className={`reaction-button ${reacted ? "reacted" : ""}`} onClick={() => toggleReaction(publication.id)}><Heart size={16} fill={reacted ? "currentColor" : "none"} /> {reacted ? "Recommended" : "Recommend"} · {Number(reacted) + 12}</button></div>
      <form className="comment-form" onSubmit={submitComment}><span className="user-avatar">A</span><input aria-label="Write a reader note" maxLength={500} value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="What stayed with you?" /><button className="primary-button" type="submit" disabled={!commentText.trim()}>Share note</button></form>
      <div className="comment-list">{comments.map((comment) => <article className="comment-card" key={comment.id}><span className="activity-avatar">{comment.author[0]}</span><div><div className="comment-byline"><b>{comment.author}</b><span>{comment.createdAt}</span></div><p>{comment.message}</p><button className="quiet-link" onClick={() => toast.message("Replies are available when connected to the LibbyApp community API.")}>Reply</button></div></article>)}</div>
    </section>
    <Shelf title="Keep exploring">{publications.filter((item) => item.id !== publication.id).slice(0, 4).map((item) => <PublicationCard key={item.id} publication={item} />)}</Shelf>
  </div>;
}

function ReaderPage() {
  const { id } = useParams();
  const [readerParams] = useSearchParams();
  const requestedChapterId = readerParams.get("chapter");
  const [record, setRecord] = useState<ReaderPublicationRecord | null>(null);
  const [chapters, setChapters] = useState<ReaderChapterSummary[]>([]);
  const [chapter, setChapter] = useState<ReaderChapterContent | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);
  const restoredChapterId = useRef<string | null>(null);
  const startReading = useLibbyStore((state) => state.startReading);
  const setCurrentPublication = useLibbyStore((state) => state.setCurrentPublication);
  const theme = useLibbyStore((state) => state.readerTheme);
  const setTheme = useLibbyStore((state) => state.setReaderTheme);
  const fontSize = useLibbyStore((state) => state.fontSize);
  const setFontSize = useLibbyStore((state) => state.setFontSize);
  const progress = useLibbyStore((state) => state.progress[id ?? ""] ?? 0);
  const setProgress = useLibbyStore((state) => state.setProgress);
  const updateServerReadingProgress = useLibbyStore((state) => state.updateServerReadingProgress);
  const authUser = useAuthStore((state) => state.user);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);
    setRecord(null);
    setChapters([]);
    setChapter(null);
    setSelectedChapterId(null);
    setHasInteracted(false);
    restoredChapterId.current = null;
    void Promise.all([getReaderPublication(id), listReaderChapters(id)])
      .then(async ([publication, chapterList]) => {
        if (!active) return;
        setRecord(publication);
        setChapters(chapterList.chapters);
        setCurrentPublication(toReaderPublication(publication));
        startReading(publication.slug);
        const accessible = chapterList.chapters.filter((item) => item.accessible);
        let resumeChapterId = accessible.some((item) => item.id === requestedChapterId)
          ? requestedChapterId
          : null;
        if (authUser) {
          try {
            const history = await getReadingHistory();
            const previous = history.data.find(
              (item) => item.publicationId === publication.id,
            );
            if (previous) {
              const previousChapterId = previous.currentChapterId;
              if (!resumeChapterId && previousChapterId && accessible.some((item) => item.id === previousChapterId)) {
                resumeChapterId = previousChapterId;
              }
              setProgress(publication.slug, Number(previous.percentComplete));
            }
          } catch {
            toast.error("Couldn't load your saved reading position.");
          }
          try {
            setBookmarks(await getBookmarks());
          } catch {
            toast.error("Couldn't load your bookmarks.");
          }
        }
        const initialChapter = accessible.find((item) => item.id === resumeChapterId)
          ?? accessible[0];
        setSelectedChapterId(initialChapter?.id ?? null);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load this publication.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, requestedChapterId, authUser, setCurrentPublication, setProgress, startReading]);

  useEffect(() => {
    if (!record || !selectedChapterId) return;
    let active = true;
    setChapter(null);
    void getReaderChapter(record.slug, selectedChapterId)
      .then((loadedChapter) => {
        if (active) {
          setChapter(loadedChapter);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load this chapter.");
        }
      });
    return () => {
      active = false;
    };
  }, [record, selectedChapterId]);

  const selectedIndex = chapters.findIndex((item) => item.id === selectedChapterId);
  const selectedSummary = chapters[selectedIndex];
  const currentBookmark = bookmarks.find((item) => item.chapterId === selectedChapterId);

  useEffect(() => {
    if (!authUser || !chapter || !record || !selectedSummary
      || chapter.id !== selectedSummary.id || hasInteracted
      || restoredChapterId.current === chapter.id || progress <= 0) return;
    const container = document.querySelector<HTMLElement>(".page-scroll");
    const content = document.querySelector<HTMLElement>(".reader-chapter-content");
    if (!container || !content) return;
    const fraction = Math.max(
      0,
      Math.min(1, (progress / 100) * chapters.length - selectedIndex),
    );
    const containerTop = container.getBoundingClientRect().top;
    const contentTop = content.getBoundingClientRect().top - containerTop + container.scrollTop;
    const target = Math.max(0, contentTop + content.offsetHeight * fraction);
    restoredChapterId.current = chapter.id;
    const frame = window.requestAnimationFrame(() => {
      container.scrollTo({ top: target, behavior: "auto" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [authUser, chapter, chapters.length, hasInteracted, progress, record, selectedIndex, selectedSummary]);

  useEffect(() => {
    if (!authUser || !record || !chapter || !selectedSummary
      || chapter.id !== selectedSummary.id || !hasInteracted) return;
    const timer = window.setTimeout(() => {
      void saveReadingProgress(record.id, {
        currentChapterId: chapter.id,
        percentComplete: Math.round(progress * 100) / 100,
      }).then((saved) => {
        updateServerReadingProgress({
          publicationId: saved.publicationId,
          slug: saved.publication.slug,
          title: saved.publication.title,
          currentChapterId: saved.currentChapterId,
          currentChapterTitle: saved.currentChapter?.title ?? null,
          percentComplete: Number(saved.percentComplete),
          lastReadAt: saved.lastReadAt,
        });
      }).catch(() => toast.error("Couldn't save your reading progress."));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [authUser, chapter, hasInteracted, progress, record, selectedSummary, updateServerReadingProgress]);

  useEffect(() => {
    if (!chapter || !record || !selectedSummary || chapter.id !== selectedSummary.id) return;
    const container = document.querySelector<HTMLElement>(".page-scroll");
    const content = document.querySelector<HTMLElement>(".reader-chapter-content");
    if (!container || !content) return;
    const updateProgress = () => {
      const containerTop = container.getBoundingClientRect().top;
      const contentTop = content.getBoundingClientRect().top - containerTop + container.scrollTop;
      const contentHeight = Math.max(content.offsetHeight, 1);
      const progressInChapter = Math.max(
        0,
        Math.min(1, (container.scrollTop - contentTop) / contentHeight),
      );
      const updatedProgress = Math.round(
        ((selectedIndex + progressInChapter) / Math.max(chapters.length, 1)) * 100,
      );
      setProgress(record.slug, updatedProgress);
      setHasInteracted(true);
    };
    container.addEventListener("scroll", updateProgress, { passive: true });
    return () => container.removeEventListener("scroll", updateProgress);
  }, [chapter, chapters.length, record, selectedIndex, selectedSummary, setProgress]);

  if (loading) {
    return <EmptyState title="Loading your reader" detail="Retrieving the published chapters." icon={<BookOpen />} />;
  }
  if (error && !record) {
    return <EmptyState title="This read is unavailable" detail={error} icon={<BookOpen />} action={<Link to="/discover" className="primary-button">Find a read</Link>} />;
  }
  if (!record) return null;

  const publication = toReaderPublication(record);
  const accessibleChapters = chapters.filter((item) => item.accessible);
  const handleChapterSelect = (nextChapter: ReaderChapterSummary) => {
    if (!nextChapter.accessible) {
      toast.error("This chapter requires an active purchase or entitlement.");
      return;
    }
    const nextIndex = chapters.findIndex((item) => item.id === nextChapter.id);
    setChapter(null);
    setError(null);
    setSelectedChapterId(nextChapter.id);
    setProgress(publication.id, Math.round((nextIndex / Math.max(chapters.length, 1)) * 100));
    setHasInteracted(true);
    const container = document.querySelector<HTMLElement>(".page-scroll");
    if (container) container.scrollTo({ top: 0, behavior: "smooth" });
  };
  const toggleChapterBookmark = async () => {
    if (!authUser || !selectedSummary || !record || !chapter || chapter.id !== selectedSummary.id) {
      toast.error("Sign in to save chapter bookmarks.");
      return;
    }
    try {
      if (currentBookmark) {
        await removeBookmark(currentBookmark.id);
        setBookmarks((items) => items.filter((item) => item.id !== currentBookmark.id));
        toast.success("Bookmark removed.");
      } else {
        const created = await createChapterBookmark({
          publicationId: record.id,
          chapterId: chapter.id,
          label: chapter.title,
          locator: chapter.id,
        });
        setBookmarks((items) => [created, ...items]);
        toast.success("Chapter bookmarked.");
      }
    } catch {
      toast.error("Couldn't update this bookmark.");
    }
  };
  const handleProgressScroll = () => {
    const nextChapter = chapters[selectedIndex + 1];
    if (nextChapter && !nextChapter.accessible) {
      toast.error("This chapter requires an active purchase or entitlement.");
    } else if (nextChapter?.accessible) handleChapterSelect(nextChapter);
    else if (selectedIndex === chapters.length - 1) {
      setProgress(publication.id, 100);
      setHasInteracted(true);
    }
  };
  return <div className={`reader-page reader-${theme}`}>
    <div className="reader-toolbar"><Link to="/library" className="back-link"><ArrowLeft size={16} /><span>Back to library</span></Link><div className="reader-tools">
      <button className="reader-control" onClick={() => setFontSize(Math.max(15, fontSize - 1))} aria-label="Decrease font size">A−</button><button className="reader-control" onClick={() => setFontSize(Math.min(25, fontSize + 1))} aria-label="Increase font size">A+</button>
      <select aria-label="Reader theme" value={theme} onChange={(event) => setTheme(event.target.value as "dark" | "light" | "sepia")}><option value="dark">Night</option><option value="light">Light</option><option value="sepia">Sepia</option></select>
      <button className={`reader-control ${currentBookmark ? "bookmark-active" : ""}`} onClick={() => void toggleChapterBookmark()} aria-label={currentBookmark ? "Remove chapter bookmark" : "Bookmark chapter"}><Bookmark size={16} /></button>
    </div></div>
    <article className="reading-content" style={{ fontSize: `${fontSize}px` }}>
      <div className="reader-kicker">{publication.category} <span>·</span> {publication.minutes} MIN READ</div>
      <h1>{publication.title}</h1><p className="reader-byline">By {publication.author} <span>·</span> {publication.language}</p>
      <div className="reading-progress-label"><span>YOUR PROGRESS</span><b>{progress}%</b></div><div className="reading-progress-track"><i style={{ width: `${progress}%` }} /></div>
      <nav className="reader-chapter-nav" aria-label="Published chapters">
        {chapters.map((item, index) => <button key={item.id} className={item.id === selectedChapterId ? "selected" : ""} disabled={!item.accessible} onClick={() => handleChapterSelect(item)}>
          <span>{String(index + 1).padStart(2, "0")}</span>{item.title}{!item.accessible && <LockKeyhole size={14} aria-label="Entitlement required" />}
        </button>)}
      </nav>
      {selectedSummary && <section className="reader-chapter-content" aria-live="polite">
        <h2>{selectedSummary.title}</h2>
        {chapter ? (chapter.body ?? "").split(/\r?\n\s*\r?\n/).filter(Boolean).map((paragraph, index) => <p key={`${chapter.id}-${index}`}>{paragraph}</p>) : <p>{error ?? "Loading chapter content…"}</p>}
      </section>}
      {!accessibleChapters.length && <p className="reader-access-note">No chapters are currently available to your account. Sign in with an entitled account to continue reading.</p>}
      {error && record && <p className="reader-access-note" role="alert">{error}</p>}
      {selectedSummary && <div className="reader-next">
        <span className="eyebrow">{selectedIndex === chapters.length - 1 ? "END OF PUBLICATION" : "UP NEXT"}</span>
        <h2>{chapters[selectedIndex + 1]?.title ?? "You’ve reached the final chapter."}</h2>
        <button className="primary-button" onClick={handleProgressScroll} disabled={!chapter}>
          {selectedIndex === chapters.length - 1 ? "Finish reading" : "Continue reading"} <ArrowRight size={16} />
        </button>
      </div>}
      {bookmarks.filter((item) => item.publicationId === record.id).length > 0 && <div className="bookmark-list"><Bookmark size={15} /> {bookmarks.filter((item) => item.publicationId === record.id).length} saved chapter {bookmarks.filter((item) => item.publicationId === record.id).length === 1 ? "bookmark" : "bookmarks"}</div>}
    </article>
    <div className="reader-footer"><span>Reading progress</span><div className="reading-progress-track"><i style={{ width: `${progress}%` }} /></div><span>{progress}%</span></div>
  </div>;
}

function MiniReader({ publication }: { publication: Publication }) {
  const progress = useLibbyStore((state) => state.progress[publication.id] ?? publication.progress ?? 0);
  const setProgress = useLibbyStore((state) => state.setProgress);
  const saved = useLibbyStore((state) => state.savedIds.includes(publication.id));
  const toggleSaved = useLibbyStore((state) => state.toggleSaved);
  const navigate = useNavigate();
  return <div className="mini-reader">
    <div className="mini-current"><Cover publication={publication} className="mini-cover" /><span><b>{publication.title}</b><small>{publication.author}</small></span><button className={`mini-save ${saved ? "saved" : ""}`} onClick={() => toggleSaved(publication.id)} aria-label={saved ? "Remove from library" : "Save current publication"}><Bookmark size={15} fill={saved ? "currentColor" : "none"} /></button></div>
    <div className="mini-controls"><button className="mini-play" onClick={() => navigate(`/read/${publication.id}`)} aria-label="Continue reading"><BookOpen size={17} /></button><span>Continue reading</span></div>
    <button className="mini-expand" onClick={() => navigate(`/read/${publication.id}`)}>Open reader <ArrowRight size={15} /></button>
    <div className="mini-progress"><i style={{ width: `${progress}%` }} /><button onClick={() => setProgress(publication.id, Math.min(100, progress + 12))} aria-label="Advance reading progress" /></div>
  </div>;
}

function RightNow({ publication }: { publication: Publication }) {
  const progress = useLibbyStore((state) => state.progress[publication.id] ?? publication.progress ?? 0);
  return <div className="right-now">
    <Link to={`/documents/${publication.id}`}><Cover publication={publication} className="rail-cover" /></Link>
    <Link to={`/documents/${publication.id}`} className="rail-book-title">{publication.title}</Link><span className="rail-book-author">{publication.author}</span>
    <div className="rail-progress-caption"><span>READING PROGRESS</span><b>{progress}%</b></div><div className="reading-progress-track"><i style={{ width: `${progress}%` }} /></div>
    <Link className="rail-continue" to={`/read/${publication.id}`}>Continue reading <ArrowRight size={14} /></Link>
  </div>;
}

function MiniRecommendation({ publication }: { publication: Publication }) {
  return <Link to={`/documents/${publication.id}`} className="rail-recommend"><Cover publication={publication} className="rail-recommend-cover" /><span><b>{publication.title}</b><small>{publication.author} · {publication.minutes} min</small><span className="rail-read-more">Take a look <ArrowRight size={12} /></span></span></Link>;
}

function AuthorsPage() {
  return <div className="content-page"><PageHeading eyebrow="PEOPLE BEHIND THE IDEAS" title="Meet the authors" description="Follow the voices that make you think, feel, and see things differently." /><div className="author-grid">{authors.map((author) => <AuthorCard key={author.id} author={author} />)}</div><Shelf title="Read their latest">{publications.slice(0, 4).map((item) => <PublicationCard key={item.id} publication={item} />)}</Shelf></div>;
}

function AuthorPage() {
  const { id } = useParams();
  const author = authors.find((item) => item.id === id);
  if (!author) return <EmptyState title="Author not found" detail="Discover another thoughtful voice." icon={<Users />} action={<Link to="/authors" className="primary-button">Meet authors</Link>} />;
  const items = publications.filter((item) => item.authorId === author.id);
  return <div className="content-page author-profile-page"><div className="author-profile-hero"><img src={author.avatar} alt={author.name} /><div><span className="eyebrow">{author.category.toUpperCase()} · CREATOR</span><h1>{author.name}</h1><p>{author.role} <span>·</span> {author.followers} followers</p><p className="author-bio">{author.bio}</p><FollowButton author={author} /><button className="secondary-button" onClick={() => { navigator.clipboard?.writeText(window.location.href); toast.success("Profile link copied"); }}><Share2 size={15} /> Share profile</button></div></div><Shelf title="Popular publications" subtitle={`${items.length} reads from ${author.name}`}>{items.map((item) => <PublicationCard key={item.id} publication={item} />)}</Shelf><Shelf title="A little more about them">{items.map((item) => <PublicationCard key={item.id} publication={item} />)}</Shelf></div>;
}

function FollowButton({ author }: { author: Author }) {
  const following = useLibbyStore((state) => state.followedAuthorIds.includes(author.id));
  const toggle = useLibbyStore((state) => state.toggleFollow);
  return <button className={`follow-button profile-follow ${following ? "following" : ""}`} onClick={() => { toggle(author.id); toast.success(following ? `Unfollowed ${author.name}` : `Following ${author.name}`); }}>{following ? <><Check size={15} /> Following</> : <><Plus size={15} /> Follow author</>}</button>;
}

function FollowingPage() {
  const ids = useLibbyStore((state) => state.followedAuthorIds);
  const people = authors.filter((author) => ids.includes(author.id));
  return <div className="content-page"><PageHeading eyebrow="YOUR READING CIRCLE" title="Following" description="New ideas from the people you choose to keep close." /><div className="author-grid">{people.map((author) => <AuthorCard key={author.id} author={author} />)}</div>{people.length === 0 && <EmptyState title="Your circle starts here" detail="Follow an author to see their new work here." icon={<Heart />} action={<Link to="/authors" className="primary-button">Discover authors</Link>} />}<Shelf title="Latest from your circle">{publications.filter((item) => ids.includes(item.authorId)).map((item) => <PublicationCard key={item.id} publication={item} />)}</Shelf></div>;
}

function ProfilePage({ editing = false }: { editing?: boolean }) {
  const [isEditing, setIsEditing] = useState(editing);
  const authUser = useAuthStore((state) => state.user);
  const selectedInterests = useLibbyStore((state) => state.interests);
  const setInterests = useLibbyStore((state) => state.setInterests);
  const saved = useLibbyStore((state) => state.savedIds);
  const playlists = useLibbyStore((state) => state.playlists);
  const profilePublic = useLibbyStore((state) => state.profilePublic);
  const readingActivityPublic = useLibbyStore((state) => state.readingActivityPublic);
  const setProfilePrivacy = useLibbyStore((state) => state.setProfilePrivacy);
  const toggle = (value: string) => setInterests(selectedInterests.includes(value) ? selectedInterests.filter((item) => item !== value) : [...selectedInterests, value]);
  function save() { setIsEditing(false); toast.success("Your reading preferences were saved"); }
  return <div className="content-page profile-page">
    <PageHeading eyebrow="YOUR READING LIFE" title={isEditing ? "Make it yours" : "Your profile"} description={isEditing ? "A few details help us find reads that feel like you." : "A space for the ideas you follow and the reads you share."} action={!isEditing && <button className="secondary-button" onClick={() => setIsEditing(true)}>Edit profile</button>} />
    <div className="profile-summary"><span className="profile-avatar-large">{authUser?.profile?.displayName?.[0]?.toUpperCase() ?? authUser?.username?.[0]?.toUpperCase() ?? "G"}</span><div><h2>{authUser?.profile?.displayName ?? "Guest reader"}</h2><span>{authUser ? `@${authUser.username} · ${authUser.role.charAt(0) + authUser.role.slice(1).toLowerCase()} account` : "Public browsing · no account required"}</span><p>{authUser?.profile?.bio ?? "Curious about technology, culture, and the ideas that make a life."}</p></div></div>
    {isEditing ? <section className="preferences-panel"><div className="shelf-heading"><div><h2>Topics you’re into</h2><p>Choose as many as you like. You can change these later.</p></div></div><div className="interest-chips">{interests.map((interest) => <button key={interest} className={selectedInterests.includes(interest) ? "selected" : ""} onClick={() => toggle(interest)}>{selectedInterests.includes(interest) && <Check size={14} />}{interest}</button>)}</div><label className="profile-bio-label">A little about you<textarea defaultValue="Curious about technology, culture, and how we make a better world together." rows={4} /></label><div className="privacy-options"><h3>Privacy</h3><label><input type="checkbox" checked={profilePublic} onChange={(event) => setProfilePrivacy("profilePublic", event.target.checked)} /><span><b>Public profile</b><small>Let other readers find and follow your profile.</small></span></label><label><input type="checkbox" checked={readingActivityPublic} onChange={(event) => setProfilePrivacy("readingActivityPublic", event.target.checked)} /><span><b>Share reading activity</b><small>Show your reading updates to your community.</small></span></label></div><button className="primary-button" onClick={save}><Check size={16} /> Save changes</button></section> : <>
      <div className="profile-stats"><div><b>{saved.length}</b><span>Saved reads</span></div><div><b>{playlists.length}</b><span>Playlists</span></div><div><b>{selectedInterests.length}</b><span>Interests</span></div></div>
      <Shelf title="Interests that guide your feed">{selectedInterests.map((interest) => <span className="interest-pill" key={interest}>{interest}</span>)}</Shelf>
      <Shelf title="A few saved favorites">{saved.slice(0, 4).map(getPublication).filter((item): item is Publication => Boolean(item)).map((item) => <PublicationCard key={item.id} publication={item} />)}</Shelf>
    </>}
  </div>;
}

function ActivityPage() {
  const serverHistory = useLibbyStore((state) => state.serverReadingHistory);
  const authUser = useAuthStore((state) => state.user);
  return <div className="content-page"><PageHeading eyebrow="A LITTLE INSPIRATION FROM OTHERS" title="Reading activity" description="See what thoughtful readers are exploring this week." />
    {authUser && <section className="library-playlists"><div className="shelf-heading"><div><h2>Your reading history</h2><p>Synced across your web and mobile devices.</p></div></div>
      {serverHistory.length ? <div className="server-history-list">{serverHistory.map((item) => <ServerHistoryCard key={item.publicationId} item={item} />)}</div> : <EmptyState title="No reading history yet" detail="Start a published chapter and your progress will appear here." icon={<BookOpen />} />}
    </section>}
    <div className="activity-feed">{[
    ["Maya Chen", "finished reading", "The Quiet Signal", "2 hours ago"],
    ["Samuel Okafor", "added a new read to", "Climate, With Hope", "Yesterday"],
    ["Elena Rossi", "shared a thought on", "Small Rituals, Big Days", "2 days ago"],
  ].map(([person, action, item, time]) => <div className="activity-item" key={person}><span className="activity-avatar">{person[0]}</span><div><p><b>{person}</b> {action} <strong>{item}</strong></p><span>{time}</span></div><Heart size={16} /></div>)}</div><Shelf title="People to follow">{authors.slice(0, 3).map((author) => <AuthorCard author={author} key={author.id} />)}</Shelf></div>;
}

function ClubsPage() {
  const clubs = useLibbyStore((state) => state.clubs);
  const joined = useLibbyStore((state) => state.joinedClubIds);
  const createClubInStore = useLibbyStore((state) => state.createClub);
  const toggleMembership = useLibbyStore((state) => state.toggleClubMembership);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [clubName, setClubName] = useState("");
  const [clubTopic, setClubTopic] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  function createClub() {
    const name = clubName.trim();
    if (!name) return;
    createClubInStore(name, clubTopic.trim() || "A new reading club", isPrivate);
    toast.success(`“${name}” club created`);
    setDialogOpen(false);
    setClubName("");
    setClubTopic("");
    setIsPrivate(false);
  }
  return <div className="content-page"><PageHeading eyebrow="READ TOGETHER" title="Book clubs" description="Good ideas grow when we talk about them." action={<button className="primary-button" onClick={() => setDialogOpen(true)}><Plus size={16} /> Start a club</button>} /><div className="demo-notice"><CircleHelp size={15} /><span>Club membership and new clubs are stored locally for this demo. Club discussions and invitations need the community API.</span></div><div className="club-grid">{clubs.map((club) => {
    const isJoined = joined.includes(club.id);
    return <article className="club-card" key={club.id}><span className={`club-icon art-${club.tone}`}><Users size={24} /></span><span className="eyebrow">{club.memberCount.toLocaleString()} {club.memberCount === 1 ? "READER" : "READERS"}{club.private ? " · PRIVATE" : ""}</span><h2>{club.name}</h2><p>{club.topic}</p><button className={`follow-button ${isJoined ? "following" : ""}`} onClick={() => { toggleMembership(club.id); toast.success(isJoined ? `Left ${club.name}` : `Joined ${club.name}`); }}>{isJoined ? <><Check size={14} /> Joined</> : <><Plus size={14} /> Join club</>}</button></article>;
  })}</div>{dialogOpen && <div className="dialog-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}><section className="form-panel club-dialog" role="dialog" aria-modal="true" aria-labelledby="create-club-title"><div className="dialog-heading"><div><span className="eyebrow">READ TOGETHER</span><h2 id="create-club-title">Start a book club</h2></div><button className="icon-button" onClick={() => setDialogOpen(false)} aria-label="Close dialog"><X size={17} /></button></div><label>Club name<input autoFocus required maxLength={60} value={clubName} onChange={(event) => setClubName(event.target.value)} placeholder="e.g. Sunday pages" /></label><label>What will you read together?<textarea rows={3} maxLength={200} value={clubTopic} onChange={(event) => setClubTopic(event.target.value)} placeholder="A short note about your club" /></label><label className="privacy-checkbox"><input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} /><span>Private club</span></label><div className="dialog-actions"><button className="secondary-button" onClick={() => setDialogOpen(false)}>Cancel</button><button className="primary-button" disabled={!clubName.trim()} onClick={createClub}><Plus size={15} /> Create club</button></div></section></div>}</div>;
}

function OrganizationsPage() {
  const following = useLibbyStore((state) => state.followedOrganizationNames);
  const toggleFollow = useLibbyStore((state) => state.toggleOrganizationFollow);
  const organizations = ["Global Climate Lab", "Open Knowledge Collective", "The Common Press"];
  const labels = ["RESEARCH INSTITUTE", "COMMUNITY", "INDEPENDENT PUBLISHER"];
  return <div className="content-page"><PageHeading eyebrow="IDEAS FROM EVERYWHERE" title="Organizations" description="Explore publications from institutions, independent presses, and research communities." /><div className="organization-list">{organizations.map((name, i) => {
    const isFollowing = following.includes(name);
    return <article className="organization-card" key={name}><span className={`organization-mark org-${i}`}>{name.split(" ").map((word) => word[0]).join("").slice(0, 2)}</span><div><span className="eyebrow">{labels[i]}</span><h2>{name}</h2><p>Publishing thoughtful work to help people understand and shape a changing world.</p><small><Globe2 size={13} /> Worldwide · Verified</small></div><button className={`follow-button ${isFollowing ? "following" : ""}`} onClick={() => { toggleFollow(name); toast.success(isFollowing ? `Unfollowed ${name}` : `Following ${name}`); }}>{isFollowing ? <><Check size={14} /> Following</> : <><Plus size={14} /> Follow</>}</button></article>;
  })}</div></div>;
}

function StudioPage() {
  const [books, setBooks] = useState<CreatorBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    try {
      setBooks(await listCreatorBooks());
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your books.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function changeStatus(book: CreatorBook, status: "publish" | "hide" | "draft") {
    try {
      await setBookStatus(book.id, status);
      await refresh();
      toast.success(status === "publish" ? "Book published" : status === "hide" ? "Book hidden" : "Book moved to drafts");
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : "Could not update book status.");
    }
  }

  async function removeBook(book: CreatorBook) {
    if (!window.confirm(`Delete “${book.title}”? This cannot be undone.`)) return;
    try {
      await deleteCreatorBook(book.id);
      setBooks((current) => current.filter((item) => item.id !== book.id));
      toast.success("Book deleted");
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : "Could not delete this book.");
    }
  }

  return (
    <div className="content-page">
      <PageHeading
        eyebrow="YOUR CREATOR SPACE"
        title="Creator Studio"
        description="Create a book, organize its chapters, and publish when it is ready."
        action={<Link className="primary-button" to="/studio/publications/new"><Plus size={16} /> New book</Link>}
      />
      {error && <p className="creator-error" role="alert">{error}</p>}
      {loading ? <p>Loading your books…</p> : books.length ? (
        <div className="creator-book-list">
          {books.map((book) => (
            <article className="creator-book-row" key={book.id}>
              {book.media[0]?.url
                ? <img src={book.media[0].url} alt="" />
                : <span className="creator-book-placeholder"><BookOpen size={22} /></span>}
              <div className="creator-book-summary">
                <span className={`creator-status status-${book.status.toLowerCase()}`}>{book.status}</span>
                <h2>{book.title}</h2>
                <p>{book.chapters.length} {book.chapters.length === 1 ? "chapter" : "chapters"} · {book.languageCode}</p>
              </div>
              <Link className="secondary-button" to={`/studio/publications/${book.id}/edit`}>Manage book</Link>
              {book.status === "PUBLISHED"
                ? <button className="secondary-button" onClick={() => void changeStatus(book, "hide")}>Hide</button>
                : (book.status === "DRAFT" || book.status === "HIDDEN")
                  ? <button className="secondary-button" onClick={() => void changeStatus(book, "publish")}>Publish</button>
                  : <span className="creator-status">{book.status}</span>}
              <button className="quiet-link" onClick={() => void removeBook(book)}>Delete</button>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Start your first book"
          detail="Add the details, write chapters, then publish when you are ready."
          icon={<Feather />}
          action={<Link className="primary-button" to="/studio/publications/new">Create a book</Link>}
        />
      )}
    </div>
  );
}

function EditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "new";
  const [book, setBook] = useState<CreatorBook | null>(null);
  const [form, setForm] = useState<BookInput>({
    title: "",
    languageCode: "en",
    access: "FREE",
    currency: "USD",
  });
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [chapterId, setChapterId] = useState<string | null>(null);
  const [chapterTitle, setChapterTitle] = useState("");
  const [chapterBody, setChapterBody] = useState("");
  const [chapterIsFree, setChapterIsFree] = useState(true);
  const coverInput = useRef<HTMLInputElement>(null);

  async function refreshBook(bookId: string) {
    const updated = await getCreatorBook(bookId);
    setBook(updated);
    setForm({
      title: updated.title,
      subtitle: updated.subtitle,
      description: updated.description,
      languageCode: updated.languageCode,
      isbn: updated.isbn,
      pageCount: updated.pageCount,
      access: updated.access,
      priceMinor: updated.priceMinor,
      currency: updated.currency,
    });
  }

  useEffect(() => {
    if (isNew || !id) return;
    let active = true;
    setLoading(true);
    void getCreatorBook(id)
      .then((loaded) => {
        if (!active) return;
        setBook(loaded);
        setForm({
          title: loaded.title,
          subtitle: loaded.subtitle,
          description: loaded.description,
          languageCode: loaded.languageCode,
          isbn: loaded.isbn,
          pageCount: loaded.pageCount,
          access: loaded.access,
          priceMinor: loaded.priceMinor,
          currency: loaded.currency,
        });
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Could not load this book.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, isNew]);

  function updateForm<Key extends keyof BookInput>(key: Key, value: BookInput[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveBook(event?: FormEvent) {
    event?.preventDefault();
    if (!form.title.trim()) {
      setError("Enter a book title before saving.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const input = { ...form, title: form.title.trim() };
      const saved = book
        ? await updateCreatorBook(book.id, input)
        : await createCreatorBook(input);
      setBook(saved);
      toast.success(book ? "Book details saved" : "Book draft created");
      if (!book) navigate(`/studio/publications/${saved.id}/edit`, { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save this book.");
    } finally {
      setBusy(false);
    }
  }

  async function changeBookStatus(status: "publish" | "hide" | "draft") {
    if (!book) return;
    setBusy(true);
    try {
      setBook(await setBookStatus(book.id, status));
      toast.success(status === "publish" ? "Book published" : status === "hide" ? "Book hidden" : "Book moved to drafts");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not change book status.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!book) {
      setError("Save the book before uploading its cover.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await uploadBookCover(file, book.id);
      await refreshBook(book.id);
      toast.success("Cover uploaded");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not upload the cover.");
    } finally {
      setBusy(false);
    }
  }

  function editChapter(chapter: CreatorChapter) {
    setChapterId(chapter.id);
    setChapterTitle(chapter.title);
    setChapterBody(chapter.body ?? "");
    setChapterIsFree(chapter.isFree);
  }

  function resetChapterForm() {
    setChapterId(null);
    setChapterTitle("");
    setChapterBody("");
    setChapterIsFree(true);
  }

  async function saveChapter(event: FormEvent) {
    event.preventDefault();
    if (!book || !chapterTitle.trim()) {
      setError("Enter a chapter title before saving.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const input = { title: chapterTitle.trim(), body: chapterBody, isFree: chapterIsFree };
      if (chapterId) await updateCreatorChapter(book.id, chapterId, input);
      else await createCreatorChapter(book.id, input);
      await refreshBook(book.id);
      resetChapterForm();
      toast.success(chapterId ? "Chapter saved" : "Chapter created");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save this chapter.");
    } finally {
      setBusy(false);
    }
  }

  async function changeChapterStatus(chapter: CreatorChapter, status: "publish" | "hide" | "draft") {
    if (!book) return;
    try {
      await setChapterStatus(book.id, chapter.id, status);
      await refreshBook(book.id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not change chapter status.");
    }
  }

  async function removeChapter(chapter: CreatorChapter) {
    if (!book || !window.confirm(`Delete “${chapter.title}”?`)) return;
    try {
      await deleteCreatorChapter(book.id, chapter.id);
      await refreshBook(book.id);
      if (chapterId === chapter.id) resetChapterForm();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not delete this chapter.");
    }
  }

  async function moveChapter(chapter: CreatorChapter, offset: -1 | 1) {
    if (!book) return;
    const ordered = [...book.chapters].sort((a, b) => a.position - b.position);
    const index = ordered.findIndex((item) => item.id === chapter.id);
    const target = index + offset;
    if (target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    try {
      setBook(await reorderCreatorChapters(book.id, ordered.map((item) => item.id)));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not reorder chapters.");
    }
  }

  if (loading) return <div className="content-page"><p>Loading book…</p></div>;

  return (
    <div className="content-page editor-page">
      <Link to="/studio" className="back-link"><ArrowLeft size={16} /> Creator Studio</Link>
      <div className="editor-header">
        <div>
          <span className="eyebrow">BOOK WORKSPACE</span>
          <h1>{book?.title ?? "Create a book"}</h1>
          <p>{book ? `Book status: ${book.status.toLowerCase()}` : "Save the book details to begin adding chapters and a cover."}</p>
        </div>
        <div className="creator-actions">
          <button className="secondary-button" onClick={() => void saveBook()} disabled={busy}>Save details</button>
          {book && (book.status === "DRAFT" || book.status === "HIDDEN") && <button className="primary-button" onClick={() => void changeBookStatus("publish")} disabled={busy}>Publish book</button>}
          {book?.status === "PUBLISHED" && <button className="secondary-button" onClick={() => void changeBookStatus("hide")} disabled={busy}>Hide book</button>}
          {book && book.status !== "DRAFT" && <button className="secondary-button" onClick={() => void changeBookStatus("draft")} disabled={busy}>Return to draft</button>}
        </div>
      </div>
      {error && <p className="creator-error" role="alert">{error}</p>}
      <div className="creator-book-editor">
        <form className="editor-workspace creator-metadata" onSubmit={(event) => void saveBook(event)}>
          <h2>Book details</h2>
          <label>Title<input required maxLength={300} value={form.title} onChange={(event) => updateForm("title", event.target.value)} /></label>
          <label>Subtitle<input maxLength={500} value={form.subtitle ?? ""} onChange={(event) => updateForm("subtitle", event.target.value)} /></label>
          <label>Description<textarea maxLength={10000} value={form.description ?? ""} onChange={(event) => updateForm("description", event.target.value)} rows={4} /></label>
          <div className="creator-field-row">
            <label>Language code<input required maxLength={16} value={form.languageCode ?? "en"} onChange={(event) => updateForm("languageCode", event.target.value)} /></label>
            <label>ISBN<input maxLength={17} value={form.isbn ?? ""} onChange={(event) => updateForm("isbn", event.target.value || null)} /></label>
            <label>Page count<input type="number" min={1} value={form.pageCount ?? ""} onChange={(event) => updateForm("pageCount", event.target.value ? Number(event.target.value) : null)} /></label>
          </div>
          <div className="creator-field-row">
            <label>Access<select value={form.access ?? "FREE"} onChange={(event) => updateForm("access", event.target.value as BookInput["access"])}><option value="FREE">Free</option><option value="FREEMIUM">Freemium</option><option value="PREMIUM">Premium</option></select></label>
            {form.access !== "FREE" && <>
              <label>Price (minor units)<input type="number" min={1} value={form.priceMinor ?? ""} onChange={(event) => updateForm("priceMinor", event.target.value ? Number(event.target.value) : null)} /></label>
              <label>Currency<input maxLength={3} value={form.currency ?? ""} onChange={(event) => updateForm("currency", event.target.value.toUpperCase())} /></label>
            </>}
          </div>
          <button className="primary-button" type="submit" disabled={busy}>Save book details</button>
        </form>
        <section className="editor-workspace creator-cover">
          <h2>Cover image</h2>
          {book?.media[0]?.url ? <img src={book.media[0].url} alt={`${book.title} cover`} /> : <span className="creator-book-placeholder"><BookOpen size={28} /></span>}
          <p>JPG, PNG, WebP, or AVIF · up to 5 MB</p>
          <button className="secondary-button" onClick={() => coverInput.current?.click()} disabled={!book || busy}>Upload cover</button>
          <input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(event) => void uploadCover(event)} />
        </section>
      </div>
      {book && (
        <section className="creator-chapters">
          <div className="shelf-heading"><div><h2>Chapters</h2><p>Write, edit, publish, hide, or reorder book chapters.</p></div></div>
          <form className="editor-workspace chapter-editor" onSubmit={(event) => void saveChapter(event)}>
            <h3>{chapterId ? "Edit chapter" : "New chapter"}</h3>
            <label>Chapter title<input required maxLength={300} value={chapterTitle} onChange={(event) => setChapterTitle(event.target.value)} /></label>
            <label>Chapter content<textarea rows={10} value={chapterBody} onChange={(event) => setChapterBody(event.target.value)} /></label>
            <label className="chapter-free-check"><input type="checkbox" checked={chapterIsFree} onChange={(event) => setChapterIsFree(event.target.checked)} /> Free sample chapter</label>
            <div className="creator-actions"><button className="primary-button" type="submit" disabled={busy}>{chapterId ? "Save chapter" : "Add chapter"}</button>{chapterId && <button type="button" className="secondary-button" onClick={resetChapterForm}>Cancel edit</button>}</div>
          </form>
          <div className="creator-chapter-list">
            {book.chapters.map((chapter, index) => (
              <article className="creator-chapter-row" key={chapter.id}>
                <div className="chapter-position">{index + 1}</div>
                <div className="creator-chapter-summary"><strong>{chapter.title}</strong><small>{chapter.status} · {chapter.wordCount ?? 0} words</small></div>
                <button className="quiet-link" disabled={index === 0} onClick={() => void moveChapter(chapter, -1)} aria-label="Move chapter up"><ChevronUp size={17} /></button>
                <button className="quiet-link" disabled={index === book.chapters.length - 1} onClick={() => void moveChapter(chapter, 1)} aria-label="Move chapter down"><ChevronDown size={17} /></button>
                <button className="secondary-button" onClick={() => editChapter(chapter)}>Edit</button>
                {chapter.status === "PUBLISHED"
                  ? <button className="secondary-button" onClick={() => void changeChapterStatus(chapter, "hide")}>Hide</button>
                  : <button className="secondary-button" onClick={() => void changeChapterStatus(chapter, "publish")}>Publish</button>}
                {chapter.status !== "DRAFT" && <button className="secondary-button" onClick={() => void changeChapterStatus(chapter, "draft")}>Draft</button>}
                <button className="quiet-link" onClick={() => void removeChapter(chapter)} aria-label="Delete chapter"><X size={16} /></button>
              </article>
            ))}
            {!book.chapters.length && <p className="creator-empty">Add your first chapter above. Publish a chapter before publishing the book.</p>}
          </div>
        </section>
      )}
    </div>
  );
}

function AuthPage({ register: registration = false, forgot = false, reset = false, verify = false }: { register?: boolean; forgot?: boolean; reset?: boolean; verify?: boolean }) {
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const setAuthUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    const token =
      new URLSearchParams(location.hash.slice(1)).get("token") ??
      new URLSearchParams(location.search).get("token") ??
      "";
    if (reset) setResetToken(token);
    if (verify) setVerificationToken(token);
    if (
      location.state &&
      typeof location.state === "object" &&
      "email" in location.state &&
      typeof location.state.email === "string"
    ) {
      setEmail(location.state.email);
    }
  }, [location.hash, location.search, location.state, reset, verify]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (verify) {
        if (verificationToken) {
          await verifyEmail(verificationToken);
          toast.success("Email verified. You can now log in.");
          navigate("/login");
        } else {
          const result = await resendVerification(email);
          toast.success(result.message);
        }
      } else if (forgot) {
        const result = await forgotPassword(email);
        toast.success(result.message);
        if (result.developmentResetToken) {
          navigate(`/reset-password#token=${encodeURIComponent(result.developmentResetToken)}`);
        } else {
          navigate("/login");
        }
      } else if (reset) {
        await resetPassword({ token: resetToken, password, confirmPassword });
        toast.success("Password reset. Please log in.");
        navigate("/login");
      } else if (registration) {
        const result = await register({ displayName, username, email, password, confirmPassword });
        toast.success("Check your email to verify your account.");
        navigate(
          result.developmentEmailVerificationToken
            ? `/verify-email#token=${encodeURIComponent(result.developmentEmailVerificationToken)}`
            : "/verify-email",
          { state: { email } },
        );
      } else {
        const result = await login({ email, password });
        setAuthUser(result.user);
        toast.success("Welcome back");
        navigate("/");
      }
    } catch (error: unknown) {
      toast.error(getAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  const title = verify ? "Verify your email." : reset ? "Choose a new password." : forgot ? "Reset your password." : registration ? "Find your next favorite." : "Welcome back.";
  return <div className="auth-page"><div className="auth-brand"><span className="brand-mark"><BookOpen size={19} /></span> libby<span>app</span></div><div className="auth-card"><span className="eyebrow">{reset || forgot || verify ? "ACCOUNT RECOVERY" : registration ? "YOUR WORLD OF READING" : "GOOD TO SEE YOU AGAIN"}</span><h1>{title}</h1><p>{verify ? verificationToken ? "Confirm the address you used to create your account." : "Enter your email and we’ll send a verification link if your account needs one." : forgot ? "Enter your email and we’ll prepare secure reset instructions." : reset ? "Use the secure link from your recovery email." : registration ? "Make room for ideas that move you." : "Your next great read is waiting."}</p>
    <form onSubmit={submit}>
      {registration && <><label>Full name<input required maxLength={100} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Alex Morgan" /></label><label>Username<input required maxLength={32} value={username} onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} placeholder="alexmorgan" /></label></>}
      {!reset && (!verify || !verificationToken) && <label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>}
      {reset && <label>Reset token<input required minLength={32} value={resetToken} onChange={(event) => setResetToken(event.target.value)} /></label>}
      {verify && verificationToken && <label>Verification token<input required minLength={32} value={verificationToken} onChange={(event) => setVerificationToken(event.target.value)} /></label>}
      {!forgot && !verify && <label>Password<div className="password-field"><input required type={showPassword ? "text" : "password"} minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 12 characters" /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button></div></label>}
      {(registration || reset) && <label>Confirm password<input required type={showPassword ? "text" : "password"} minLength={12} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>}
      <button className="primary-button full-button" type="submit" disabled={submitting}>{verify ? verificationToken ? "Verify email" : "Resend verification" : forgot ? "Prepare reset" : reset ? "Reset password" : registration ? "Create your account" : "Log in"} <ArrowRight size={16} /></button>
    </form>
    <div className="auth-switch">{verify ? <>Already verified? <Link to="/login">Log in</Link>{verificationToken && <> · <Link to="/verify-email" state={{ email }}>Resend a link</Link></>}</> : <>{registration ? "Already have an account?" : "New to LibbyApp?"} <Link to={registration ? "/login" : "/register"}>{registration ? "Log in" : "Create an account"}</Link>{!registration && !forgot && !reset && <> · <Link to="/forgot-password">Forgot password?</Link> · <Link to="/verify-email">Resend verification</Link></>}</>}</div>
  </div></div>;
}

function CheckoutPage() {
  const { id } = useParams();
  const publication = getPublication(id);
  return <div className="content-page narrow-page"><PageHeading eyebrow="SECURE CHECKOUT" title="Support great work" description="Payment is simulated in this frontend demo." /><div className="form-panel checkout-panel">{publication && <div className="checkout-book"><Cover publication={publication} className="tiny-cover" /><span><b>{publication.title}</b><small>Digital access · One-time purchase</small></span><strong>$4.99</strong></div>}<div className="demo-notice"><LockKeyhole size={16} /><span>This demo never processes a real payment or grants protected content access.</span></div><button className="primary-button full-button" onClick={() => toast.message("Demo checkout only — no payment was made.")}>Simulate checkout <ArrowRight size={16} /></button><Link to="/library" className="secondary-button full-button">Return to your library</Link></div></div>;
}

function NotificationsPage() {
  return <div className="content-page"><PageHeading eyebrow="YOUR UPDATES" title="Notifications" description="A few things have been happening in your reading circle." /><div className="notification-list">{[["New work from Maya Chen", "The Quiet Signal author added a new essay to their profile.", "1h ago", "M"], ["A playlist for a rainy afternoon", "Elena Rossi added three thoughtful essays to Small Rituals.", "Yesterday", "E"], ["Your reading streak is growing", "You’ve shown up for your curiosity 3 days this week.", "2 days ago", "✦"]].map(([title, detail, time, initial]) => <article className="notification-item" key={title}><span className="notification-avatar">{initial}</span><span><b>{title}</b><small>{detail}</small><i>{time}</i></span><span className="unread-dot" /></article>)}</div></div>;
}

function AdminPage() {
  const [tab, setTab] = useState("Users");
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);
  if (!initialized) return <div className="content-page"><p>Checking administrator access…</p></div>;
  if (user?.role !== "ADMIN") {
    return <div className="content-page"><EmptyState title="Administrator access required" detail="Sign in with an administrator account to manage platform users." icon={<LockKeyhole />} action={!user && <Link className="primary-button" to="/login">Log in</Link>} /></div>;
  }
  const tabs = ["Overview", "Users", "Publications", "Reports", "Organizations", "Payments"];
  return <div className="content-page"><PageHeading eyebrow="ADMINISTRATION" title={tab === "Users" ? "Manage users" : "Platform overview"} description={tab === "Users" ? "Review account roles and grant or revoke Author access." : "Platform information and moderation tools."} /><div className="topic-tabs">{tabs.map((item) => <button key={item} className={tab === item ? "selected" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>{tab === "Users" ? <AdminUsersPage /> : <><div className="admin-cards"><div><span>{tab} to review</span><b>{tab === "Overview" ? "12" : "4"}</b><small>Sample demo value</small></div><div><span>Active readers</span><b>8,420</b><small>Across 54 countries</small></div><div><span>Published this week</span><b>186</b><small>Sample demo value</small></div></div><div className="demo-notice"><LockKeyhole size={16} /><span>Non-user administration views are still demo data.</span></div><Shelf title={`${tab} queue`}>{publications.slice(0, 3).map((item) => <PublicationCard key={item.id} publication={item} />)}</Shelf></>}</div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}

function EmptyState({ title, detail, icon, action }: { title: string; detail: string; icon: ReactNode; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><h2>{title}</h2><p>{detail}</p>{action}</div>;
}

export default App;
