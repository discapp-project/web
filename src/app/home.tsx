'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { Blocks, Grid2X2, Image, Search, Star, ShieldCheck, UsersRound, Wrench, ChevronRight, Webhook, Library, BadgePlus, UserSearch, Link2, Newspaper, Package, Snowflake, Palette, PencilLine, ArrowDownWideNarrow, FileMusic, Scaling, Calculator, CalendarDays, TypeOutline, Space, KeyRound, BrickWallShield, Regex, Puzzle, Braces, Baseline, BookText, QrCode, FileText, Video, Shapes, Hash, MessageSquare, SplinePointer, AtSign, LayoutTemplate, Eye, FlaskConical } from 'lucide-react';
import { ServerSearch } from './components/icons/ServerSearch';

const FAVORITES_STORAGE_KEY = 'discapp-favorite-tools';
const SNOW_STORAGE_KEY = 'discapp-snow-enabled';
const eventSnowEnabled = process.env.NEXT_PUBLIC_EVENT_SNOW?.trim().toLowerCase() === 'true';

const officialPages = [
  {
    title: 'About Us',
    description: 'Learn about Discapp, our tools, and our goals.',
    href: '/about',
    icon: UsersRound,
    iconClass: 'docs-icon'
  },
  {
    title: 'Discapp Experiments',
    description: 'Explore experimental Discapp projects and tools.',
    href: 'https://experiments.discapp.org',
    icon: FlaskConical,
    iconClass: 'docs-icon'
  },
  {
    title: 'Discapp News',
    description: 'Latest updates, feature releases, and announcements.',
    href: '/news',
    icon: Newspaper,
    iconClass: 'news-icon'
  },
  {
    title: 'Discapp Docs',
    description: 'Documentation for Discapp tools and features.',
    href: 'https://docs.discapp.org',
    icon: BookText,
    iconClass: 'docs-icon'
  }
];

const tools = [
  {
    title: 'Webhook Builder',
    description: 'Create Discord messages with embeds, delivery options, and live preview.',
    category: 'Webhooks & Integrations',
    href: '/webhook-builder',
    icon: Webhook,
    iconClass: 'webhook-icon'
  },
  {
    title: 'Modal Builder',
    description: 'Design Discord modal forms and export interaction response JSON.',
    category: 'Webhooks & Integrations',
    href: '/modal-builder',
    icon: FileText,
    iconClass: 'webhook-icon'
  },
  {
    title: 'Meta Component Builder',
    description: 'Create website embeds for Discord with full component support.',
    category: 'Webhooks & Integrations',
    href: '/meta-component-builder',
    icon: LayoutTemplate,
    iconClass: 'webhook-icon'
  },
  {
    title: 'Link Preview',
    description: 'Preview website links and Discord components before sharing them.',
    category: 'Webhooks & Integrations',
    href: '/link-preview',
    icon: Eye,
    iconClass: 'webhook-icon'
  },
  {
    title: 'Automod Library',
    description: 'View and copy automod rules and regexes.',
    category: 'Moderation & Permissions',
    href: '/automod-library',
    icon: Library,
    iconClass: 'library-icon'
  },
  {
    title: 'Role Icon Maker',
    description: 'Create custom role icons for your Discord server.',
    category: 'Assets & Media',
    href: '/role-icon-maker',
    icon: BadgePlus,
    iconClass: 'badge-plus'
  },
  {
    title: 'User Lookup',
    description: 'Get information about a discord user by ID.',
    category: 'Lookups & Utilities',
    href: '/user-lookup',
    icon: UserSearch,
    iconClass: 'user-search'
  },
  {
    title: 'Server Lookup',
    description: 'Get information about a discord server by invite.',
    category: 'Lookups & Utilities',
    href: '/server-lookup',
    icon: ServerSearch,
    iconClass: 'server-search'
  },
  {
    title: 'Vanity URL Checker',
    description: 'Check if a custom invite code or vanity URL is currently available.',
    category: 'Lookups & Utilities',
    href: '/vanity-checker',
    icon: Link2,
    iconClass: 'vanity-icon'
  },
  {
    title: 'Custom Vanity Link',
    description: 'Claim one custom Discapp link for a Discord invite.',
    category: 'Lookups & Utilities',
    href: '/vanity-url',
    icon: SplinePointer,
    iconClass: 'vanity-icon'
  },
  {
    title: 'Asset stealer',
    description: 'Steal assets from a Discord server.',
    category: 'Assets & Media',
    href: '/asset-stealer',
    icon: Package,
    iconClass: 'package'
  },
  {
    title: 'Snowflake Decoder',
    description: 'Decode a Discord snowflake to get the internal information.',
    category: 'Lookups & Utilities',
    href: '/snowflake-decoder',
    icon: Snowflake,
    iconClass: 'snowflake'
  },
  {
    title: 'Gradient Finder',
    description: 'Find and customize beautiful color gradients for your roles.',
    category: 'Assets & Media',
    href: '/gradient-finder',
    icon: Palette,
    iconClass: 'palette'
  },
  {
    title: 'Markdown Cheatsheet',
    description: 'Quick reference for Discord markdown formatting.',
    category: 'Text & Formatting',
    href: '/markdown-cheatsheet',
    icon: PencilLine,
    iconClass: 'pencil-line'
  },
  {
    title: 'Symbol Library',
    description: 'Browse and copy hundreds of uncommon symbols for Discord.',
    category: 'Text & Formatting',
    href: '/symbol-library',
    icon: Shapes,
    iconClass: 'symbol-library-icon'
  },
  {
    title: 'Channel Beautifier',
    description: 'Style channel names and copy separator bars, brackets, and decorations.',
    category: 'Text & Formatting',
    href: '/channel-beautifier',
    icon: Hash,
    iconClass: 'hash'
  },
  {
    title: 'Message Spoofer',
    description: 'Create a spoofed message for mockups, stories, and design previews.',
    category: 'Text & Formatting',
    href: '/message-spoofer',
    icon: MessageSquare,
    iconClass: 'pencil-line'
  },
  {
    title: 'Asset Compressor',
    description: 'Compress stickers and emojis.',
    category: 'Assets & Media',
    href: '/asset-compressor',
    icon: ArrowDownWideNarrow,
    iconClass: 'arrow-down-wide-narrow'
  },
  {
    title: 'Video Compressor',
    description: 'Compress videos for Discord upload limits with adjustable quality and resolution.',
    category: 'Assets & Media',
    href: '/video-compressor',
    icon: Video,
    iconClass: 'file-music'
  },
  {
    title: 'Soundboard Studio',
    description: 'Create and edit soundboard clips for your server.',
    category: 'Assets & Media',
    href: '/soundboard-studio',
    icon: FileMusic,
    iconClass: 'file-music'
  },
  {
    title: 'Asset Resizer',
    description: 'Resize assets for a server or profile.',
    category: 'Assets & Media',
    href: '/asset-resizer',
    icon: Scaling,
    iconClass: 'scaling'
  },
  {
    title: 'Invite QR Code Generator',
    description: 'Create a custom QR code for a Discord invite with colors, logos, and more.',
    category: 'Assets & Media',
    href: '/invite-qr-code',
    icon: QrCode,
    iconClass: 'qr-code'
  },
  {
    title: 'Permission Calculator',
    description: 'Easily setup permissions for your applications.',
    category: 'Moderation & Permissions',
    href: '/permission-calculator',
    icon: Calculator,
    iconClass: 'calculator'
  },
  {
    title: 'Timestamp Generator',
    description: 'Generate Discord-compatible timestamps for messages and events.',
    category: 'Lookups & Utilities',
    href: '/timestamp-generator',
    icon: CalendarDays,
    iconClass: 'CalendarDays'
  },
  {
    title: 'Mention Generator',
    description: 'Generate Discord mention syntax for users, roles, channels, server navigation, custom emojis, slash commands, game profiles, and broadcast mentions.',
    category: 'Text & Formatting',
    href: '/mention-generator',
    icon: AtSign,
    iconClass: 'pencil-line'
  },
  {
    title: 'Font Generator',
    description: 'Get custom fonts for your Discord display names.',
    category: 'Text & Formatting',
    href: '/font-generator',
    icon: TypeOutline,
    iconClass: 'type-outline'
  },
  {
    title: 'Space Generator',
    description: 'Inject zero-width spaces into your text for Discord.',
    category: 'Text & Formatting',
    href: '/space-generator',
    icon: Space,
    iconClass: 'space'
  },
  {
    title: 'Automod Permission Decoder',
    description: 'Decode and understand automod permissions for your server.',
    category: 'Moderation & Permissions',
    href: '/automod-permission-decoder',
    icon: KeyRound,
    iconClass: 'key-round'
  },
  {
    title: 'Automod Tester',
    description: 'Test automod regexes and keywords before implementation.',
    category: 'Moderation & Permissions',
    href: '/automod-tester',
    icon: BrickWallShield,
    iconClass: 'brick-wall-shield'
  },
  {
    title: 'Regex Creator',
    description: 'Create regexes for your Discord automod.',
    category: 'Moderation & Permissions',
    href: '/regex-creator',
    icon: Regex,
    iconClass: 'regex'
  },
  {
    title: 'RPC Builder',
    description: 'Build custom rich presence states for your Discord account.',
    category: 'Webhooks & Integrations',
    href: '/rpc-builder',
    icon: Puzzle,
    iconClass: 'puzzle'
  },
  {
    title: 'JSON Formatter',
    description: 'Fix and format webhook JSON payloads.',
    category: 'Text & Formatting',
    href: '/webhook-json-formatter',
    icon: Braces,
    iconClass: 'braces'
  },
  {
    title: 'ANSI Builder',
    description: 'Design custom Discord ANSI-colored code blocks for Discord.',
    category: 'Text & Formatting',
    href: '/ansi-builder',
    icon: Baseline,
    iconClass: 'baseline'
  }
];

const sidebarCategories = [
  { title: 'Builders', icon: Blocks },
  { title: 'Moderation', icon: ShieldCheck },
  { title: 'Server & Users', icon: UsersRound },
  { title: 'Design & Text', icon: Palette },
  { title: 'Media & Assets', icon: Image },
  { title: 'Utilities', icon: Wrench }
];

function getSidebarCategory(tool: (typeof tools)[number]) {
  if (tool.category === 'Webhooks & Integrations') return 'Builders';
  if (tool.category === 'Moderation & Permissions') return 'Moderation';
  if (tool.category === 'Assets & Media') return tool.href === '/role-icon-maker' ? 'Design & Text' : 'Media & Assets';
  if (tool.category === 'Text & Formatting') return 'Design & Text';
  if (tool.href === '/user-lookup' || tool.href === '/server-lookup' || tool.href.includes('vanity')) return 'Server & Users';
  return 'Utilities';
}

function readFavoriteHrefs() {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '[]');
    return Array.isArray(stored)
      ? stored.filter((href): href is string => typeof href === 'string' && tools.some((tool) => tool.href === href))
      : [];
  } catch {
    return [];
  }
}

function subscribeToLocation(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

function getLocationSearch() {
  return window.location.search;
}

function getServerLocationSearch() {
  return '';
}

export default function Home() {
  const search = useSyncExternalStore(subscribeToLocation, getLocationSearch, getServerLocationSearch);
  const searchParams = new URLSearchParams(search);
  const searchQuery = searchParams.get('q') ?? '';
  const query = searchQuery.trim().toLowerCase();
  const [activeView, setActiveView] = useState('All Tools');
  const [favoriteHrefs, setFavoriteHrefs] = useState<string[]>([]);
  const [snowEnabled, setSnowEnabled] = useState(() =>
    typeof window === 'undefined' || window.localStorage.getItem(SNOW_STORAGE_KEY) !== 'false'
  );

  useEffect(() => {
    const handleSnowChange = (event: Event) => {
      const customEvent = event as CustomEvent<boolean>;
      setSnowEnabled(customEvent.detail);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SNOW_STORAGE_KEY) {
        setSnowEnabled(event.newValue !== 'false');
      }
    };

    window.addEventListener('discapp-snow-change', handleSnowChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('discapp-snow-change', handleSnowChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    const syncFavorites = () => setFavoriteHrefs(readFavoriteHrefs());
    syncFavorites();
    window.addEventListener('storage', syncFavorites);
    return () => window.removeEventListener('storage', syncFavorites);
  }, []);

  const activeCategory = sidebarCategories.some((category) => category.title === activeView) ? activeView : '';
  const showingFavorites = activeView === 'Favorites';

  const filteredTools = tools.filter((tool) => {
    const matchesSearch =
      !query ||
      tool.title.toLowerCase().includes(query) ||
      tool.description.toLowerCase().includes(query) ||
      tool.category.toLowerCase().includes(query) ||
      getSidebarCategory(tool).toLowerCase().includes(query);
    const matchesCategory = !activeCategory || getSidebarCategory(tool) === activeCategory;
    const matchesFavorites = !showingFavorites || favoriteHrefs.includes(tool.href);
    return matchesSearch && matchesCategory && matchesFavorites;
  });

  function toggleFavorite(href: string) {
    const nextFavorites = favoriteHrefs.includes(href)
      ? favoriteHrefs.filter((favoriteHref) => favoriteHref !== href)
      : [...favoriteHrefs, href];
    setFavoriteHrefs(nextFavorites);
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(nextFavorites));
    } catch {}
  }

  const heading = showingFavorites ? 'Favorites' : activeCategory || 'All Tools';

  return (
    <main className="workspace-page">
      {eventSnowEnabled && snowEnabled && <div className="home-snow home-snow-force" aria-hidden="true">
        {Array.from({ length: 48 }, (_, index) => (
          <span
            key={index}
            style={{
              '--snow-left': `${(index * 37) % 100}%`,
              '--snow-delay': `${-((index * 0.37) % 14)}s`,
              '--snow-duration': `${10 + (index * 7) % 9}s`,
              '--snow-size': `${3 + (index * 3) % 5}px`,
              '--snow-drift': `${((index * 19) % 81) - 40}px`,
            } as CSSProperties}
          />
        ))}
        <span className="home-snowman" aria-hidden="true" />
      </div>}

      <aside className="workspace-sidebar" aria-label="Tool navigation">
        <button className={`workspace-nav-item${activeView === 'All Tools' ? ' is-active' : ''}`} onClick={() => setActiveView('All Tools')} type="button">
          <Grid2X2 size={17} aria-hidden="true" />
          <span>All Tools</span>
          <small>{tools.length}</small>
        </button>
        <button className={`workspace-nav-item${showingFavorites ? ' is-active' : ''}`} onClick={() => setActiveView('Favorites')} type="button">
          <Star size={17} aria-hidden="true" />
          <span>Favorites</span>
          <small>{favoriteHrefs.length}</small>
        </button>

        <p className="workspace-nav-label workspace-category-label">Categories</p>
        {sidebarCategories.map(({ title, icon: IconComponent }) => (
          <button key={title} className={`workspace-nav-item${activeCategory === title ? ' is-active' : ''}`} onClick={() => setActiveView(title)} type="button">
            <IconComponent size={17} aria-hidden="true" />
            <span>{title}</span>
            <small>{tools.filter((tool) => getSidebarCategory(tool) === title).length}</small>
          </button>
        ))}

        <p className="workspace-nav-label workspace-category-label">Resources</p>
        {officialPages.map(({ title, href, icon: IconComponent }) => (
          <Link className="workspace-nav-item workspace-resource-link" href={href} key={href}>
            <IconComponent size={17} aria-hidden="true" />
            <span>{title.replace('Discapp ', '')}</span>
          </Link>
        ))}
      </aside>

      <section className="workspace-main" aria-labelledby="workspace-heading">
        <header className="workspace-heading-row">
          <div>
            <h1 id="workspace-heading">{heading}</h1>
          </div>
          <form className="workspace-search" action="/" method="get" role="search">
            <Search size={16} aria-hidden="true" />
            <label className="sr-only" htmlFor="workspace-search-input">Search tools</label>
            <input id="workspace-search-input" type="search" name="q" key={search} defaultValue={searchQuery} placeholder="Search tools..." />
          </form>
        </header>

        {filteredTools.length > 0 ? (
          <div className="workspace-tool-grid">
            {filteredTools.map((tool) => {
              const IconComponent = tool.icon;
              const isFavorite = favoriteHrefs.includes(tool.href);
              return (
                <article className="workspace-tool-card" key={tool.href}>
                  <Link className="workspace-tool-main" href={tool.href}>
                    <span className={`workspace-tool-icon ${tool.iconClass}`} aria-hidden="true">
                      <IconComponent size={21} />
                    </span>
                    <span className="workspace-tool-copy">
                      <span className="workspace-tool-title">{tool.title}</span>
                      <span className="workspace-tool-description">{tool.description}</span>
                    </span>
                  </Link>
                  <button
                    className={`workspace-favorite${isFavorite ? ' is-favorite' : ''}`}
                    type="button"
                    aria-label={`${isFavorite ? 'Remove' : 'Add'} ${tool.title} ${isFavorite ? 'from' : 'to'} favorites`}
                    aria-pressed={isFavorite}
                    onClick={() => toggleFavorite(tool.href)}
                  >
                    <Star size={18} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>
                  <ChevronRight className="workspace-tool-chevron" size={17} aria-hidden="true" />
                </article>
              );
            })}
          </div>
        ) : (
          <div className="workspace-empty-state" role="status">
            {showingFavorites && favoriteHrefs.length === 0
              ? 'You have not saved any favorites yet.'
              : `No tools found${query ? ` matching "${searchQuery}"` : ''}.`}
          </div>
        )}
      </section>
    </main>
  );
}