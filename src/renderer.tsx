import { jsxRenderer } from 'hono/jsx-renderer'

export interface LayoutProps {
  title?: string
  description?: string
  currentPath?: string
}

const NAV_ITEMS = [
  { href: '/', label: 'Accueil', icon: 'fa-house' },
  { href: '/eglises', label: 'Églises', icon: 'fa-church' },
  { href: '/pasteurs', label: 'Pasteurs', icon: 'fa-user-tie' },
  { href: '/organisations', label: 'Organisations', icon: 'fa-people-group' },
  { href: '/infos', label: 'Infos', icon: 'fa-bullhorn' },
  { href: '/medias', label: 'Médias', icon: 'fa-photo-film' },
  { href: '/collecte', label: 'Collecte', icon: 'fa-clipboard-list' },
  { href: '/a-propos', label: 'À propos', icon: 'fa-circle-info' },
]

function isActive(currentPath: string, href: string): boolean {
  if (href === '/') return currentPath === '/'
  return currentPath.startsWith(href)
}

export const renderer = jsxRenderer(({ children }, c) => {
  const props = (c.get('layoutProps') || {}) as LayoutProps
  const title = props.title ? `${props.title} — Christici` : 'Christici — Annuaire & Communauté Chrétienne'
  const description =
    props.description ||
    "Christici révèle l'environnement chrétien : églises, pasteurs, capacités d'accueil, organisations, profils, messages, radio et événements. Jusqu'au bout du monde !"
  const currentPath = props.currentPath || new URL(c.req.url).pathname
  const canonical = `https://christici.com${currentPath}`

  return (
    <html lang="fr">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="theme-color" content="#1d4ed8" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <link rel="canonical" href={canonical} />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" type="image/png" href="/static/images/favicon.png" />
        <link rel="apple-touch-icon" href="/static/images/apple-touch-icon.png" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Christici" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:image" content="https://christici.com/static/images/og-image.jpg" />
        <meta name="twitter:card" content="summary_large_image" />
        <link href="/static/tailwind.css?v=20261230" rel="stylesheet" />
        <link href="/static/vendor/fontawesome/css/all.min.css" rel="stylesheet" />
        <link href="/static/style.css?v=20261231" rel="stylesheet" />
      </head>
      <body class="bg-slate-50 text-slate-800 font-sans antialiased flex flex-col min-h-screen has-mobile-bottom-nav">
        {/* ===== Bandeau slogan ===== */}
        <div class="bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700 text-white text-center text-xs sm:text-sm py-1.5 px-3 font-medium tracking-wide">
          Christici — 100% chrétien au Togo · <span class="italic whitespace-nowrap">Jusqu'au bout du monde&nbsp;!</span>
        </div>

        {/* ===== Navigation ===== */}
        <header id="site-header" class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
          <nav class="max-w-7xl mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 py-2.5" aria-label="Navigation principale">
            <a href="/" class="flex-shrink-0 inline-flex items-center min-h-[44px]" aria-label="Christici — Accueil">
              <img src="/static/images/logo.png" alt="Christici" class="h-9 sm:h-10 w-auto" />
            </a>
            <ul class="hidden lg:flex items-center gap-1 text-sm font-medium">
              {NAV_ITEMS.map((item) => (
                <li>
                  <a
                    href={item.href}
                    class={`nav-link px-3 py-2 rounded-lg ${isActive(currentPath, item.href) ? 'active' : ''}`}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <div class="flex items-center gap-1.5 sm:gap-2">
              <a
                href="/recherche"
                class="w-11 h-11 flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-blue-700 transition-colors"
                aria-label="Rechercher"
              >
                <i class="fas fa-search"></i>
              </a>
              <a
                href="/compte"
                class="w-11 h-11 flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-blue-700 transition-colors"
                aria-label="Mon compte"
              >
                <i class="fas fa-user-circle text-lg"></i>
              </a>
              <a href="/collecte" class="hidden sm:inline-flex btn-cta text-sm px-4 py-2.5">
                <i class="fas fa-plus mr-2"></i>Collecter / Inscrire
              </a>
              <button
                id="nav-toggle"
                type="button"
                class="lg:hidden w-11 h-11 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 border border-slate-200"
                aria-label="Ouvrir le menu"
                aria-expanded="false"
                aria-controls="nav-menu"
              >
                <i class="fas fa-bars text-lg"></i>
              </button>
            </div>
          </nav>

          {/* Tiroir mobile */}
          <div id="nav-menu" class="hidden lg:hidden border-t border-slate-100 bg-white shadow-xl max-h-[80vh] overflow-y-auto">
            <div class="px-4 py-3 space-y-1 text-sm font-medium">
              {NAV_ITEMS.map((item) => (
                <a
                  href={item.href}
                  class={`flex items-center gap-3 px-4 py-3 rounded-xl min-h-[44px] ${
                    isActive(currentPath, item.href) ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <i class={`fas ${item.icon} w-5 text-center text-blue-600`}></i>
                  <span>{item.label}</span>
                </a>
              ))}
              <div class="border-t border-slate-100 pt-2 mt-2 grid grid-cols-2 gap-1.5 text-xs">
                <a href="/profils" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Profils chrétiens</a>
                <a href="/affaires" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Affaires &amp; Services</a>
                <a href="/messages" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Messages &amp; Enseignements</a>
                <a href="/temoignages" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Témoignages</a>
                <a href="/ressources" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Films &amp; Ebooks</a>
                <a href="/radio" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Radio en ligne</a>
                <a href="/bible" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Verset du jour</a>
                <a href="/boutique" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Boutique</a>
                <a href="/discussions" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Discussions</a>
                <a href="/contacts" class="px-3 py-2.5 rounded-lg bg-slate-50 text-slate-700 font-semibold">Contacts</a>
              </div>
              <div class="pt-3 flex gap-2">
                <a href="/compte" class="btn-ghost-sm flex-1 justify-center text-sm min-h-[44px]">
                  <i class="fas fa-user-circle mr-2"></i>Mon compte
                </a>
                <a href="/collecte" class="btn-cta flex-1 justify-center text-sm min-h-[44px]">
                  <i class="fas fa-plus mr-2"></i>Collecter
                </a>
              </div>
            </div>
          </div>
        </header>

        <main class="flex-1">{children}</main>

        {/* ===== Pied de page ===== */}
        <footer class="bg-slate-900 text-slate-300 mt-16">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <img src="/static/images/logo.png" alt="Christici" class="h-10 w-auto bg-white rounded-lg px-3 py-1.5 mb-4" />
              <p class="text-sm leading-relaxed text-slate-400">
                Christici révèle l'environnement chrétien au monde : églises, pasteurs, organisations, capacités d'accueil et services réunis sur une seule plateforme.
              </p>
              <p class="text-sm mt-3 italic text-amber-300">Avec Christici, chaque jour est un nouveau pas vers notre Seigneur Jésus.</p>
              <div class="mt-4 text-xs text-slate-400 space-y-1">
                <p><i class="fas fa-location-dot mr-1.5 text-amber-400"></i>769, Rue de Pya, Djidjolé, Lomé-Togo</p>
                <p><i class="fas fa-phone mr-1.5 text-amber-400"></i>(+228) 23 20 41 73 / 91 07 25 62</p>
                <p><i class="fas fa-envelope mr-1.5 text-amber-400"></i><a href="mailto:christici2016@gmail.com" class="hover:text-amber-300">christici2016@gmail.com</a></p>
              </div>
            </div>
            <nav aria-label="Annuaire">
              <h4 class="footer-title">Annuaire &amp; Collecte</h4>
              <ul class="space-y-1 text-sm">
                <li><a href="/eglises" class="footer-link">Trouver une église</a></li>
                <li><a href="/pasteurs" class="footer-link">Trouver un pasteur</a></li>
                <li><a href="/organisations" class="footer-link">Organisations chrétiennes</a></li>
                <li><a href="/profils" class="footer-link">Profils chrétiens</a></li>
                <li><a href="/affaires" class="footer-link">Affaires chrétiennes</a></li>
                <li><a href="/collecte" class="footer-link">Collecter / Inscrire une fiche</a></li>
              </ul>
            </nav>
            <nav aria-label="Contenus">
              <h4 class="footer-title">Contenus &amp; Vie</h4>
              <ul class="space-y-1 text-sm">
                <li><a href="/messages" class="footer-link">Messages &amp; Enseignements</a></li>
                <li><a href="/temoignages" class="footer-link">Témoignages</a></li>
                <li><a href="/ressources" class="footer-link">Ressources (Films, Ebooks)</a></li>
                <li><a href="/radio" class="footer-link">Radio en ligne</a></li>
                <li><a href="/bible" class="footer-link">Bible &amp; Verset du jour</a></li>
                <li><a href="/infos" class="footer-link">Événements, nouvelles &amp; emplois</a></li>
                <li><a href="/medias" class="footer-link">Médias &amp; Chansons gospel</a></li>
              </ul>
            </nav>
            <nav aria-label="Christici">
              <h4 class="footer-title">Plateforme</h4>
              <ul class="space-y-1 text-sm">
                <li><a href="/boutique" class="footer-link">Business / Boutique</a></li>
                <li><a href="/discussions" class="footer-link">Discussion instantanée</a></li>
                <li><a href="/compte" class="footer-link">Mon compte &amp; Capacité</a></li>
                <li><a href="/a-propos" class="footer-link">Qui sommes-nous&nbsp;?</a></li>
                <li><a href="/contacts" class="footer-link">Contacts &amp; Suggestions</a></li>
                <li><a href="/recherche" class="footer-link">Recherche globale</a></li>
              </ul>
            </nav>
          </div>
          <div class="border-t border-slate-800 py-5 px-4">
            <p class="text-center text-xs text-slate-400">
              © {new Date().getFullYear()} Christici — christici.com · Facebook : Christici · @Christicii · Données cartographiques ©{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" class="underline hover:text-amber-300">
                OpenStreetMap contributors
              </a>{' '}
              (ODbL)
            </p>
          </div>
        </footer>

        {/* ===== Barre de navigation mobile Android ===== */}
        <nav class="mobile-bottom-nav lg:hidden" aria-label="Navigation mobile rapide">
          <a href="/" class={`mbn-item ${currentPath === '/' ? 'active' : ''}`}>
            <i class="fas fa-house"></i><span>Accueil</span>
          </a>
          <a href="/eglises" class={`mbn-item ${currentPath.startsWith('/eglises') ? 'active' : ''}`}>
            <i class="fas fa-church"></i><span>Églises</span>
          </a>
          <a href="/collecte" class={`mbn-item mbn-primary ${currentPath.startsWith('/collecte') || currentPath.startsWith('/inscription') ? 'active' : ''}`}>
            <i class="fas fa-circle-plus"></i><span>Collecter</span>
          </a>
          <a href="/pasteurs" class={`mbn-item ${currentPath.startsWith('/pasteurs') ? 'active' : ''}`}>
            <i class="fas fa-user-tie"></i><span>Pasteurs</span>
          </a>
          <a href="/compte" class={`mbn-item ${currentPath.startsWith('/compte') || currentPath.startsWith('/mon-espace') ? 'active' : ''}`}>
            <i class="fas fa-user-circle"></i><span>Espace</span>
          </a>
        </nav>

        <script src="/static/api.js?v=20261230"></script>
        <script src="/static/offline-db.js?v=20261230"></script>
        <script src="/static/app.js?v=20261230"></script>
        <script src="/static/pwa.js?v=20261230"></script>
      </body>
    </html>
  )
})
