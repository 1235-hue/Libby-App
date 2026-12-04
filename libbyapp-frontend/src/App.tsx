import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import {
  ArrowDownWideNarrow, ArrowLeft, ArrowRight, Bookmark, BookOpen, Check, ChevronDown, ChevronUp,
  CircleHelp, Compass, Feather, FileText, Globe2, Grid2X2, Heart, Home, Library, List,
  ListMusic, LockKeyhole, Menu, MoreHorizontal, Plus, Search, Settings, Share2,
  Sparkles, Sun, Users, X,
} from "lucide-react";
import { Link, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { authors, publications, readingPlaylists } from "./data";
import { createLocalMediaPreview, validateMediaFile } from "./services/media";
import { recommendPublications } from "./services/recommendations";
import { useLibbyStore } from "./store";
import type { Author, Publication, ReadingComment } from "./types";

const interests = ["Technology", "Climate", "Culture", "Science", "Education", "Health", "Fiction", "Design"];
const EMPTY_BOOKMARKS: number[] = [];
const EMPTY_COMMENTS: ReadingComment[] = [];

function getPublication(id?: string) {
  return publications.find((publication) => publication.id === id);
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
        <Route path="studio" element={<StudioPage />} />
        <Route path="studio/publications/new" element={<EditorPage />} />
        <Route path="studio/publications/:id/edit" element={<EditorPage />} />
        <Route path="studio/publications" element={<StudioPage />} />
        <Route path="studio/analytics" element={<StudioPage />} />
        <Route path="studio/earnings" element={<StudioPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<ProfilePage editing />} />
        <Route path="login" element={<AuthPage />} />
        <Route path="register" element={<AuthPage register />} />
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
  const current = getPublication(currentId ?? undefined);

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
        <div className="sidebar-playlists">
          <p className="eyebrow">YOUR PLAYLISTS</p>
          {playlists.map((playlist) => (
            <Link key={playlist.id} to={`/playlists/${playlist.id}`} className="sidebar-playlist" onClick={() => setSidebarOpen(false)}>
              {playlist.name}
            </Link>
          ))}
          <Link className="sidebar-playlist" to="/playlists/slow-sunday">A Slow Sunday</Link>
          <Link className="sidebar-playlist" to="/playlists/climate-hope">Climate, With Hope</Link>
        </div>
        <div className="sidebar-bottom">
          <SideLink to="/studio" icon={<Feather />} label="Creator Studio" onClick={() => setSidebarOpen(false)} />
          <SideLink to="/settings" icon={<Settings />} label="Settings" onClick={() => setSidebarOpen(false)} />
          <div className="account-chip">
            <span className="user-avatar">A</span>
            <span><strong>Alex Morgan</strong><small>Reader account</small></span>
            <Link to="/profile/me" aria-label="View profile"><ChevronDown size={16} /></Link>
          </div>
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
            <Link to="/profile/me" className="top-profile"><span className="user-avatar">A</span><span>Alex</span></Link>
          </div>
        </header>
        <div className="page-scroll"><Outlet /></div>
        {current && <MiniReader publication={current} />}
      </main>
      <aside className="right-rail">
        <div className="rail-header"><span className="eyebrow">YOUR READING</span></div>
        {current ? <RightNow publication={current} /> : <div className="rail-empty"><BookOpen size={23} /><p>Your reading corner</p><span>Start something good and your progress will live here.</span></div>}
        <div className="rail-divider" />
        <p className="eyebrow">A GOOD NEXT READ</p>
        <MiniRecommendation publication={publications[4]} />
        <div className="rail-note"><Sparkles size={16} /><span>Picked for your interest in <b>ideas that make a difference</b>.</span></div>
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

function HomePage() {
  const savedIds = useLibbyStore((state) => state.savedIds);
  const progress = useLibbyStore((state) => state.progress);
  const interests = useLibbyStore((state) => state.interests);
  const followed = useLibbyStore((state) => state.followedAuthorIds);
  const bookmarks = useLibbyStore((state) => state.savedIds);
  const continueReading = publications.filter((item) => {
    const value = progress[item.id] ?? item.progress ?? 0;
    return value > 0 && value < 100;
  });
  const today = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const tailored = useMemo(() => {
    return recommendPublications(publications, {
      interests,
      savedIds: bookmarks,
      followedAuthorIds: followed,
      readingIds: Object.keys(progress),
      limit: 6,
    });
  }, [interests, bookmarks, followed, progress]);
  const followedItems = publications.filter((publication) => followed.includes(publication.authorId));

  return <div className="content-page home-page">
    <section className="welcome-row">
      <div><p className="eyebrow">{today.toUpperCase()}</p><h1>Your next <em>great read</em> is here.</h1><p className="subheading">A little inspiration, chosen for your curious mind.</p></div>
      <Link to="/discover" className="text-button">Explore the world <ArrowRight size={16} /></Link>
    </section>
    {continueReading.length > 0 && <Shelf title="Pick up where you left off" action="Your reading" actionTo="/library">
      {continueReading.slice(0, 4).map((book) => <PublicationCard key={book.id} publication={book} progress={progress[book.id] ?? book.progress} />)}
    </Shelf>}
    <Shelf title="Made for you" subtitle="A thoughtful mix based on what you love" action="Tune your taste" actionTo="/profile/edit">
      {tailored.map((book) => <PublicationCard key={book.id} publication={book} />)}
    </Shelf>
    <Shelf title="Fresh perspectives" subtitle="Voices worth making room for" action="Meet the authors" actionTo="/authors">
      {authors.slice(0, 4).map((author) => <AuthorCard key={author.id} author={author} />)}
    </Shelf>
    <Shelf title="Reading, in good company" subtitle="Curated paths through big ideas" action="All playlists" actionTo="/playlists">
      {readingPlaylists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}
    </Shelf>
    {followedItems.length > 0 && <Shelf title="New from your people" subtitle="Latest from the authors you follow" action="Following" actionTo="/following">
      {followedItems.map((book) => <PublicationCard key={book.id} publication={book} />)}
    </Shelf>}
    <Shelf title="Saved for a quieter moment" action="Open your library" actionTo="/library">
      {(savedIds.map(getPublication).filter((book): book is Publication => Boolean(book))).map((book) => <PublicationCard key={book.id} publication={book} />)}
    </Shelf>
    <div className="region-note"><Globe2 size={17} /><span>Reading travels well. Discover ideas from around the world, in your language.</span><Link to="/discover">Find your next perspective <ArrowRight size={14} /></Link></div>
  </div>;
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
    <div className="card-title-row"><Link to={`/documents/${publication.id}`} className="card-title">{publication.title}</Link><button className={`tiny-action ${saved ? "saved" : ""}`} onClick={() => toggleSaved(publication.id)} aria-label={saved ? "Remove from saved" : "Save publication"}><Bookmark size={15} fill={saved ? "currentColor" : "none"} /></button><button ref={menuButtonRef} className="tiny-action" aria-label={`More options for ${publication.title}`} aria-haspopup="menu" aria-expanded={menuOpen} onClick={(event) => {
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
  const categories = ["All", "Technology", "Climate", "Culture", "Science", "Education"];
  const [category, setCategory] = useState("All");
  const matching = publications.filter((item) => category === "All" || item.category === category);
  return <div className="content-page">
    <PageHeading eyebrow="A WORLD OF IDEAS" title="Discover" description="Follow your curiosity. There’s always another perspective." />
    <div className="topic-tabs">{categories.map((item) => <button key={item} className={category === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <section className="discover-feature"><div><span className="eyebrow">THIS WEEK'S COLLECTION</span><h2>Small ideas.<br />Wider horizons.</h2><p>A handpicked reading journey through the things shaping our world.</p><Link to="/playlists/slow-sunday" className="primary-button">Explore the collection <ArrowRight size={16} /></Link></div><div className="feature-covers">{matching.slice(0, 3).map((publication) => <Link key={publication.id} to={`/documents/${publication.id}`}><Cover publication={publication} /></Link>)}</div></section>
    <Shelf title={`${category === "All" ? "Worth your time" : `${category} reads`}`} subtitle={`${matching.length} publications to explore`}>
      {matching.map((book) => <PublicationCard key={book.id} publication={book} />)}
    </Shelf>
    <Shelf title="Writers with something to say">{authors.map((author) => <AuthorCard key={author.id} author={author} />)}</Shelf>
  </div>;
}

function SearchPage() {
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
  const results = publications.filter((item) => {
    const matchesText = !normalized || `${item.title} ${item.author} ${item.category} ${item.description}`.toLowerCase().includes(normalized);
    const matchesType = type === "All formats" || item.kind === type;
    const matchesLanguage = language === "Any language" || item.language === language;
    return matchesText && matchesType && matchesLanguage;
  });
  function updateTerm(value: string) { setTerm(value); setParams(value ? { q: value } : {}); }
  return <div className="content-page">
    <PageHeading eyebrow="FIND YOUR NEXT READ" title="Search" description="Books, research, articles, and the people behind them." />
    <div className="search-page-input"><Search size={20} /><input autoFocus value={term} onChange={(event) => updateTerm(event.target.value)} placeholder="Try “climate”, an author, or a big question…" /></div>
    <div className="filter-row"><label>Format<select value={type} onChange={(event) => setType(event.target.value)}><option>All formats</option><option>Book</option><option>Article</option><option>Research</option></select></label><label>Language<select value={language} onChange={(event) => setLanguage(event.target.value)}><option>Any language</option><option>English</option><option>Italian</option><option>Swahili</option></select></label><button className="quiet-link" onClick={() => { updateTerm(""); setType("All formats"); setLanguage("Any language"); }}><X size={15} /> Clear filters</button></div>
    {normalized && <p className="results-caption">{results.length} results for <strong>“{term}”</strong></p>}
    {results.length ? <div className="card-grid">{results.map((book) => <PublicationCard key={book.id} publication={book} />)}</div> : <EmptyState title="No reads found just yet" detail="Try a different title, topic, or author name." icon={<Search />} />}
    {!normalized && <Shelf title="Popular right now">{publications.slice(0, 4).map((book) => <PublicationCard key={book.id} publication={book} />)}</Shelf>}
  </div>;
}

function LibraryPage() {
  const [filter, setFilter] = useState("All");
  const [sortByTitle, setSortByTitle] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [listView, setListView] = useState(false);
  const savedIds = useLibbyStore((state) => state.savedIds);
  const progress = useLibbyStore((state) => state.progress);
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
  const publication = getPublication(id);
  const saved = useLibbyStore((state) => state.savedIds.includes(id ?? ""));
  const progress = useLibbyStore((state) => state.progress[id ?? ""]);
  const comments = useLibbyStore((state) => state.comments[id ?? ""] ?? EMPTY_COMMENTS);
  const reacted = useLibbyStore((state) => state.reactedPublicationIds.includes(id ?? ""));
  const toggleSaved = useLibbyStore((state) => state.toggleSaved);
  const addComment = useLibbyStore((state) => state.addComment);
  const toggleReaction = useLibbyStore((state) => state.togglePublicationReaction);
  const navigate = useNavigate();
  const [commentText, setCommentText] = useState("");
  if (!publication) return <EmptyState title="We couldn't find that read" detail="It may have moved. Explore something else instead." icon={<BookOpen />} action={<Link to="/discover" className="primary-button">Discover reads</Link>} />;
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
    <div className="detail-lower"><section><div className="shelf-heading"><h2>About this read</h2></div><p className="body-copy">{publication.description} This {publication.kind.toLowerCase()} is part of LibbyApp’s growing collection of independent voices and meaningful ideas. Read at your pace, save a passage, and share what stays with you.</p><h3>Inside this publication</h3>{["A question worth asking", "What the evidence tells us", "Room for a different future"].map((chapter, i) => <button className="chapter-row" key={chapter} onClick={() => navigate(`/read/${publication.id}#chapter-${i + 1}`)}><span>0{i + 1}</span><b>{chapter}</b><span>{Math.max(3, Math.round(publication.minutes / 3))} min</span><BookOpen size={15} /></button>)}</section>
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
  const location = useLocation();
  const publication = getPublication(id);
  const startReading = useLibbyStore((state) => state.startReading);
  const theme = useLibbyStore((state) => state.readerTheme);
  const setTheme = useLibbyStore((state) => state.setReaderTheme);
  const fontSize = useLibbyStore((state) => state.fontSize);
  const setFontSize = useLibbyStore((state) => state.setFontSize);
  const progress = useLibbyStore((state) => state.progress[id ?? ""] ?? publication?.progress ?? 0);
  const setProgress = useLibbyStore((state) => state.setProgress);
  const bookmarks = useLibbyStore((state) => state.bookmarks[id ?? ""] ?? EMPTY_BOOKMARKS);
  const toggleBookmark = useLibbyStore((state) => state.toggleBookmark);
  useEffect(() => {
    if (publication) startReading(publication.id);
  }, [publication, startReading]);
  useEffect(() => {
    const sectionId = location.hash.slice(1);
    if (sectionId) document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash, publication?.id]);
  if (!publication) return <EmptyState title="This page is missing" detail="Choose a publication to start reading." icon={<BookOpen />} action={<Link to="/discover" className="primary-button">Find a read</Link>} />;
  const sections = ["A question worth asking", "What the evidence tells us", "Room for a different future"];
  const nextProgress = Math.min(progress + 12, 100);
  return <div className={`reader-page reader-${theme}`}>
    <div className="reader-toolbar"><Link to={`/documents/${publication.id}`} className="back-link"><ArrowLeft size={16} /><span>Back to publication</span></Link><div className="reader-tools">
      <button className="reader-control" onClick={() => setFontSize(Math.max(15, fontSize - 1))} aria-label="Decrease font size">A−</button><button className="reader-control" onClick={() => setFontSize(Math.min(25, fontSize + 1))} aria-label="Increase font size">A+</button>
      <select aria-label="Reader theme" value={theme} onChange={(event) => setTheme(event.target.value as "dark" | "light" | "sepia")}><option value="dark">Night</option><option value="light">Light</option><option value="sepia">Sepia</option></select>
      <button className={`reader-control ${bookmarks.includes(progress) ? "bookmark-active" : ""}`} onClick={() => { toggleBookmark(publication.id, progress); toast.success(bookmarks.includes(progress) ? "Bookmark removed" : "Passage bookmarked"); }} aria-label="Bookmark this passage"><Bookmark size={16} /></button>
    </div></div>
    <article className="reading-content" style={{ fontSize: `${fontSize}px` }}>
      <div className="reader-kicker">{publication.category} <span>·</span> {publication.minutes} MIN READ</div>
      <h1>{publication.title}</h1><p className="reader-byline">By {publication.author} <span>·</span> {publication.language}</p>
      <div className="reading-progress-label"><span>YOUR PROGRESS</span><b>{progress}%</b></div><div className="reading-progress-track"><i style={{ width: `${progress}%` }} /></div>
      <p className="reader-lead">{publication.description}</p>
      <p>Every meaningful change begins with attention: the choice to notice what is here, before rushing toward what comes next. In a world that rewards speed, this small act can feel almost radical.</p>
      <p>Across communities and disciplines, people are finding new ways to make space for the questions that matter. Their work is rarely a straight line. It is a practice of listening, testing an idea, and being open to what the evidence reveals.</p>
      {sections.map((section, index) => <section id={`chapter-${index + 1}`} key={section}><h2>{section}</h2><p>{index === 0 ? publication.description : "The strongest ideas are generous enough to be questioned. When we bring different experiences to the same table, the picture grows more honest—and our possible futures grow wider."}</p><p>It asks us to think carefully about the systems we inherit and the ones we can still shape. Not with certainty, but with curiosity, care, and a willingness to learn together.</p>{index === 0 && <blockquote>“Pay attention to what you pay attention to. It is the beginning of every change.”</blockquote>}</section>)}
      <div className="reader-next"><span className="eyebrow">UP NEXT</span><h2>A new way to see the familiar</h2><button className="primary-button" onClick={() => setProgress(publication.id, nextProgress)}>{progress >= 88 ? "Finish reading" : "Continue reading"} <ArrowRight size={16} /></button></div>
      {bookmarks.length > 0 && <div className="bookmark-list"><Bookmark size={15} /> {bookmarks.length} saved {bookmarks.length === 1 ? "bookmark" : "bookmarks"} in this read</div>}
    </article>
    <div className="reader-footer"><span>Reading progress</span><div className="reading-progress-track"><i style={{ width: `${progress}%` }} /></div><button onClick={() => setProgress(publication.id, nextProgress)}>{progress}% <ArrowRight size={15} /></button></div>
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
    <div className="profile-summary"><span className="profile-avatar-large">A</span><div><h2>Alex Morgan</h2><span>@alexmorgan · Reader since 2024</span><p>Curious about technology, culture, and how we make a better world together.</p></div></div>
    {isEditing ? <section className="preferences-panel"><div className="shelf-heading"><div><h2>Topics you’re into</h2><p>Choose as many as you like. You can change these later.</p></div></div><div className="interest-chips">{interests.map((interest) => <button key={interest} className={selectedInterests.includes(interest) ? "selected" : ""} onClick={() => toggle(interest)}>{selectedInterests.includes(interest) && <Check size={14} />}{interest}</button>)}</div><label className="profile-bio-label">A little about you<textarea defaultValue="Curious about technology, culture, and how we make a better world together." rows={4} /></label><div className="privacy-options"><h3>Privacy</h3><label><input type="checkbox" checked={profilePublic} onChange={(event) => setProfilePrivacy("profilePublic", event.target.checked)} /><span><b>Public profile</b><small>Let other readers find and follow your profile.</small></span></label><label><input type="checkbox" checked={readingActivityPublic} onChange={(event) => setProfilePrivacy("readingActivityPublic", event.target.checked)} /><span><b>Share reading activity</b><small>Show your reading updates to your community.</small></span></label></div><button className="primary-button" onClick={save}><Check size={16} /> Save changes</button></section> : <>
      <div className="profile-stats"><div><b>{saved.length}</b><span>Saved reads</span></div><div><b>{playlists.length}</b><span>Playlists</span></div><div><b>{selectedInterests.length}</b><span>Interests</span></div></div>
      <Shelf title="Interests that guide your feed">{selectedInterests.map((interest) => <span className="interest-pill" key={interest}>{interest}</span>)}</Shelf>
      <Shelf title="A few saved favorites">{saved.slice(0, 4).map(getPublication).filter((item): item is Publication => Boolean(item)).map((item) => <PublicationCard key={item.id} publication={item} />)}</Shelf>
    </>}
  </div>;
}

function ActivityPage() {
  return <div className="content-page"><PageHeading eyebrow="A LITTLE INSPIRATION FROM OTHERS" title="Reading activity" description="See what thoughtful readers are exploring this week." /><div className="activity-feed">{[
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
  const title = useLibbyStore((state) => state.draftTitle);
  const publicationStatus = useLibbyStore((state) => state.publicationStatus);
  return <div className="content-page"><PageHeading eyebrow="YOUR CREATOR SPACE" title="Creator Studio" description="Bring your ideas to readers around the world." action={<Link className="primary-button" to="/studio/publications/new"><Plus size={16} /> New publication</Link>} /><section className="studio-welcome"><div><span className="eyebrow">YOUR CREATOR OVERVIEW</span><h2>A good idea deserves a reader.</h2><p>Write, publish, and grow your audience—all in one thoughtful space.</p><Link to="/studio/publications/new" className="text-button">Start writing <ArrowRight size={15} /></Link></div><span className="studio-mark"><Feather size={40} /></span></section><div className="studio-metrics"><div><span>Reads this month</span><b>1,284</b><small>↑ 18% from last month</small></div><div><span>Followers</span><b>248</b><small>Readers who follow your work</small></div><div><span>Estimated earnings</span><b>$42.80</b><small>Demo estimate · not a real payout</small></div></div><div className="shelf-heading"><div><h2>Your publications</h2><p>Manage drafts and published work</p></div><Link to="/studio/publications/new" className="shelf-action">New draft <Plus size={14} /></Link></div><div className="studio-publication">{title ? <><span className="draft-icon"><FileText /></span><span><b>{title}</b><small>{publicationStatus === "published" ? "Published in demo · Saved on this device" : "Draft · Saved on this device"}</small></span><Link to="/studio/publications/new" className="secondary-button">{publicationStatus === "published" ? "Edit publication" : "Continue editing"}</Link></> : <><span className="draft-icon"><FileText /></span><span><b>Your first story starts here</b><small>Drafts are saved on this device</small></span><Link to="/studio/publications/new" className="secondary-button">Write a draft</Link></>}</div><div className="demo-notice"><CircleHelp size={16} /><span>Creator metrics and earnings shown here are sample data for the demo. No real payments are made.</span></div></div>;
}

function EditorPage() {
  const draftTitle = useLibbyStore((state) => state.draftTitle);
  const draftBody = useLibbyStore((state) => state.draftBody);
  const publicationStatus = useLibbyStore((state) => state.publicationStatus);
  const saveDraft = useLibbyStore((state) => state.saveDraft);
  const publishDraft = useLibbyStore((state) => state.publishDraft);
  const [title, setTitle] = useState(draftTitle);
  const [body, setBody] = useState(draftBody);
  const [published, setPublished] = useState(publicationStatus === "published");
  const save = () => { saveDraft(title, body); setPublished(false); toast.success("Draft saved on this device"); };
  function publish() {
    if (!title.trim() || !body.trim()) { toast.error("Add a title and a little writing before publishing."); return; }
    publishDraft(title, body);
    setPublished(true);
    toast.success("Your demo publication is live");
  }
  return <div className="content-page editor-page"><Link to="/studio" className="back-link"><ArrowLeft size={16} /> Creator Studio</Link><div className="editor-header"><div><span className="eyebrow">ARTICLE EDITOR</span><h1>{published ? "Your story is ready" : "Start with a story"}</h1><p>Drafts are saved in this browser. Publishing is simulated in demo mode.</p></div><div><button className="secondary-button" onClick={save}>Save draft</button><button className="primary-button" onClick={publish}><Sparkles size={15} /> Publish</button></div></div><div className="editor-workspace"><MediaUploadPanel /><label>Publication title<input value={title} onChange={(event) => { const value = event.target.value; setTitle(value); saveDraft(value, body); setPublished(false); }} placeholder="A title that invites someone in" /></label><div className="editor-toolbar"><button aria-label="Bold" onClick={() => { const value = `${body} **bold text**`; setBody(value); saveDraft(title, value); setPublished(false); }}><b>B</b></button><button aria-label="Italic" onClick={() => { const value = `${body} *emphasis*`; setBody(value); saveDraft(title, value); setPublished(false); }}><i>I</i></button><button aria-label="Add heading" onClick={() => { const value = `${body}\n\n## A new section\n`; setBody(value); saveDraft(title, value); setPublished(false); }}>H2</button><span>Markdown-friendly editor</span></div><textarea className="writing-area" value={body} onChange={(event) => { const value = event.target.value; setBody(value); saveDraft(title, value); setPublished(false); }} placeholder="The first sentence is a beginning. Put your thoughts here…" /><div className="editor-footer"><span>{body.trim() ? body.trim().split(/\s+/).length : 0} words · Auto-saved locally</span><button className="quiet-link" onClick={() => { setTitle(""); setBody(""); saveDraft("", ""); setPublished(false); toast.message("Draft cleared"); }}>Clear draft</button></div></div><div className="demo-notice"><LockKeyhole size={16} /><span>Demo mode: selected media is previewed locally only, and publishing does not send content to a server. Real creator accounts and uploads require backend authorization.</span></div></div>;
}

function MediaUploadPanel() {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverName, setCoverName] = useState("");
  const [documentName, setDocumentName] = useState("");
  const [error, setError] = useState("");
  const coverInput = useRef<HTMLInputElement>(null);
  const documentInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!coverUrl) return;
    return () => URL.revokeObjectURL(coverUrl);
  }, [coverUrl]);

  function chooseFile(event: ChangeEvent<HTMLInputElement>, kind: "cover" | "document") {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const validationError = validateMediaFile(file, kind);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    if (kind === "cover") {
      setCoverUrl(createLocalMediaPreview(file));
      setCoverName(file.name);
    } else {
      setDocumentName(file.name);
    }
  }

  return <section className="media-picker" aria-label="Publication media">
    <div className="media-picker-heading"><span className="eyebrow">PUBLICATION MEDIA</span><span>Local preview only</span></div>
    <div className="media-picker-controls">
      <div className="cover-picker">
        {coverUrl ? <img src={coverUrl} alt="Selected cover preview" /> : <span className="cover-placeholder"><BookOpen size={20} />Cover</span>}
        <div><b>{coverName || "Add a cover"}</b><small>JPG, PNG, WebP, AVIF · Up to 5 MB</small><button type="button" className="quiet-link" onClick={() => coverInput.current?.click()}>{coverName ? "Replace cover" : "Choose cover"}</button></div>
        {coverName && <button type="button" className="tiny-action" aria-label="Remove cover preview" onClick={() => { setCoverUrl(null); setCoverName(""); }}><X size={15} /></button>}
        <input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(event) => chooseFile(event, "cover")} />
      </div>
      <div className="document-picker">
        <FileText size={19} /><span><b>{documentName || "Attach a PDF or EPUB"}</b><small>PDF or EPUB · Up to 100 MB</small></span><button type="button" className="secondary-button" onClick={() => documentInput.current?.click()}>{documentName ? "Replace" : "Choose file"}</button>
        <input ref={documentInput} type="file" accept=".pdf,.epub,application/pdf,application/epub+zip" hidden onChange={(event) => chooseFile(event, "document")} />
      </div>
    </div>
    {error && <p className="media-error" role="alert">{error}</p>}
  </section>;
}

function AuthPage({ register = false }: { register?: boolean }) {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  function submit(event: FormEvent) { event.preventDefault(); toast.success(register ? "Demo account created" : "Welcome back"); navigate("/onboarding"); }
  return <div className="auth-page"><div className="auth-brand"><span className="brand-mark"><BookOpen size={19} /></span> libby<span>app</span></div><div className="auth-card"><span className="eyebrow">{register ? "YOUR WORLD OF READING" : "GOOD TO SEE YOU AGAIN"}</span><h1>{register ? "Find your next favorite." : "Welcome back."}</h1><p>{register ? "Make room for ideas that move you." : "Your next great read is waiting."}</p><form onSubmit={submit}><label>Email address<input required type="email" placeholder="you@example.com" /></label><label>Password<div className="password-field"><input required type={showPassword ? "text" : "password"} minLength={8} placeholder="At least 8 characters" /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button></div></label><button className="primary-button full-button" type="submit">{register ? "Create your account" : "Log in"} <ArrowRight size={16} /></button></form><div className="auth-switch">{register ? "Already have an account?" : "New to LibbyApp?"} <Link to={register ? "/login" : "/register"}>{register ? "Log in" : "Create an account"}</Link></div><div className="demo-notice"><LockKeyhole size={15} /><span>This is a frontend demo. No real account or password is created.</span></div></div></div>;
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
  const [tab, setTab] = useState("Overview");
  return <div className="content-page"><PageHeading eyebrow="DEMO ADMIN · MOCK DATA" title="Platform overview" description="Sample moderation and platform information. Real authorization belongs on the backend." /><div className="topic-tabs">{["Overview", "Publications", "Reports", "Organizations", "Payments"].map((item) => <button key={item} className={tab === item ? "selected" : ""} onClick={() => setTab(item)}>{item}</button>)}</div><div className="admin-cards"><div><span>{tab} to review</span><b>{tab === "Overview" ? "12" : "4"}</b><small>Sample demo value</small></div><div><span>Active readers</span><b>8,420</b><small>Across 54 countries</small></div><div><span>Published this week</span><b>186</b><small>Sample demo value</small></div></div><div className="demo-notice"><LockKeyhole size={16} /><span>Admin screens are mock interfaces. No privileged action is authorized by frontend state.</span></div><Shelf title={`${tab} queue`}>{publications.slice(0, 3).map((item) => <PublicationCard key={item.id} publication={item} />)}</Shelf></div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}

function EmptyState({ title, detail, icon, action }: { title: string; detail: string; icon: ReactNode; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><h2>{title}</h2><p>{detail}</p>{action}</div>;
}

export default App;
