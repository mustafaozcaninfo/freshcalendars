/**
 * Shared Fresh Calendars chrome — tokens, fonts, header/footer, nav + AdSense loaders.
 * Single source for the calendar generator (`packages/generator`) and the news app (`apps/news`).
 */
import { SITE_NAME, THEME_COLOR, resolvePlanningYear, resolveMonthYear, MONTH_SLUGS } from "@freshcalendars/engine";
import { DESIGN_CSS } from "./design.js";
import { SITE_SEARCH_JS } from "./search.js";
import { iconHtml } from "./icons.js";
import { STUDIO_JS } from "./studio-client.js";
export { THEME_BOOT_HTML } from "./studio-client.js";
export { iconHtml } from "./icons.js";
export { NOT_FOUND_JS } from "./not-found.js";
export { breadcrumbNavHtml, pageWorkspaceHtml, sectionRailHtml } from "./page-shell.js";

const BLUE = "#007b48";

export function esc(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Fresh Calendars AdSense — publisher + slots from legacy `backup/public_html/config.php`
 * and `rightmenu.php`. Do NOT reuse ItsCalendar slot IDs.
 */
export const ADSENSE_CLIENT = "ca-pub-2597035827677267";
export const ADS = {
  /** rightmenu.php sticker */
  sidebar: "6770670949",
  /** $ads_new_index */
  homeTop: "1841994350",
  /** $ads_middle FreshCalendars_Middle */
  homeMid: "3908808396",
  /** $ads_new_month_header */
  monthTop: "4642459656",
  /** $ads_new_month_footer */
  monthMid: "3497359365",
  /** $ads_new_year */
  yearTop: "9783105692",
  /** $ads_year_middle */
  yearMid: "6155697786",
  /** $ads_new_blank */
  blankTop: "3848252738",
  /** $ads_new_blank_middle */
  blankMid: "2986311794",
  /** $ads_middle_inarticle */
  inArticle: "1984071374",
  /** $ads_new_holidays */
  holiday: "3705740360",
  /** $ads_middle_footer */
  footer: "5772554403",
  /** $ads_header_fresh / gallery — responsive 300×250 → 728×90 */
  headerUnit: "7115858299",
} as const;

export type AdVariant = "auto" | "banner" | "sidebar" | "header" | "square" | "lead";

export function adUnit(slot: string, label: string, variant: AdVariant = "auto"): string {
  const cls =
    variant === "banner"
      ? "ads ad-unit ad-unit--banner"
      : variant === "sidebar"
        ? "ads ad-unit ad-unit--sidebar"
        : variant === "header"
          ? "ads ad-unit ad-unit--header"
          : variant === "square"
            ? "ads ad-unit ad-unit--square"
            : variant === "lead"
              ? "ads ad-unit ad-unit--lead"
              : "ads ad-unit";
  const formatAttrs =
    variant === "header" || variant === "square" || variant === "lead"
      ? ""
      : variant === "sidebar"
        ? `data-ad-format="auto"\n       data-full-width-responsive="true"`
        : `data-ad-format="auto"\n       data-full-width-responsive="true"`;
  const sizeClass =
    variant === "header"
      ? " FreshCalendars_Header_New_Unit"
      : variant === "sidebar"
        ? " FreshCalendars_Sidebar"
        : "";
  return `
<aside class="${cls}" aria-label="Advertisement">
  <ins class="adsbygoogle${sizeClass}"
       style="display:block"
       data-ad-client="${ADSENSE_CLIENT}"
       data-ad-slot="${esc(slot)}"
       ${formatAttrs}
       data-ad-label="${esc(label)}"></ins>
</aside>`;
}

/** Full-width band under hero / above footer — legacy `.ads` centered band. */
export function adBand(slot: string, label: string, variant: AdVariant = "lead"): string {
  return `<div class="wrap ad-band">${adUnit(slot, label, variant)}</div>`;
}

/** Load AdSense after window load (LCP-safe). Manual units only (Auto top off in dashboard). */
export const ADSENSE_JS = `
(function(){
  var booted=false;
  function pushPending(){
    var nodes=document.querySelectorAll('.ad-unit ins.adsbygoogle:not([data-adsbygoogle-status])');
    if(!nodes.length) return;
    window.adsbygoogle=window.adsbygoogle||[];
    for(var i=0;i<nodes.length;i++){
      try{ window.adsbygoogle.push({}); }
      catch(e){}
    }
  }
  function boot(){
    if(booted) return;
    booted=true;
    var existing=document.querySelector('script[src*="adsbygoogle.js"]');
    if(existing){
      pushPending();
      return;
    }
    var s=document.createElement('script');
    s.async=true;
    /* No ?client= — avoids enabling account Auto ads from the script tag alone */
    s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
    /* Anchor ads only at the bottom: a top anchor pads <body> and pushes the page down (CLS) */
    s.setAttribute('data-overlays','bottom');
    s.crossOrigin='anonymous';
    s.onload=pushPending;
    document.head.appendChild(s);
  }
  /* The ad code waits for the reader's first scroll, tap or key (or 8 s after load for one who reads
     without touching the page). On a slow phone it cost 400-900 ms of blocked main thread at load and,
     arriving late, became the page's largest paint (LCP 5-9 s instead of 1-2 s); LCP stops being
     measured at the first interaction, so the ads now load after it. Download pages show an ad on the
     first screen, so on wide screens they wait 1.5 s: their preview image is painted by then and larger
     than the ad. On a phone the preview is smaller than the ad, so the wait stays. */
  function arm(){
    var evs=['scroll','pointerdown','keydown','touchstart'],t=setTimeout(go,innerWidth>640&&document.querySelector('.ad-unit--square')?1500:8000);
    function go(){
      clearTimeout(t);
      evs.forEach(function(e){ window.removeEventListener(e,go,true); });
      if('requestIdleCallback' in window) window.requestIdleCallback(boot,{timeout:1000});
      else setTimeout(boot,200);
    }
    evs.forEach(function(e){ window.addEventListener(e,go,{capture:true,passive:true}); });
  }
  if(document.readyState==='complete') arm();
  else window.addEventListener('load',arm);
})();
`;

/**
 * Inline CSS ships on every page, so it is minified once at load: comments go, whitespace
 * collapses, and spaces around { } ; , and after ":" are dropped. Spaces inside values (calc,
 * shorthands) and before ":" (descendant pseudo-class selectors) are kept, so meaning is unchanged;
 * scripts/check-css-minify.mjs compares the result with esbuild's minifier.
 */
export function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{};,])\s*/g, "$1")
    .replace(/:\s+/g, ":")
    .replace(/;}/g, "}")
    .trim();
}

/**
 * Critical webfonts — inlined + preloaded.
 * `optional` avoids late-swap CLS (PSI culprit: display font on monthly hero).
 * Fallback faces use size/metric overrides so Arial/Georgia match webfont boxes.
 * One semibold file per family carries every bold weight (the declared range), so headings and
 * labels set at 700 or 800 render at 600 without a synthesized bold or a second download.
 */
export const FONTS_CSS = minifyCss(`
@font-face{font-family:"Sora Fallback";src:local("Arial Bold"),local("Arial");size-adjust:98%;ascent-override:92%;descent-override:22%;line-gap-override:0%}
@font-face{font-family:"Manrope Fallback";src:local("Arial"),local("Helvetica Neue");size-adjust:100%;ascent-override:95%;descent-override:24%;line-gap-override:0%}
@font-face{font-family:"Source Sans 3 Fallback";src:local("Arial");size-adjust:100%;ascent-override:92%;descent-override:24%;line-gap-override:0%}
@font-face{font-family:Sora;font-style:normal;font-weight:600 800;font-display:optional;src:url("/fonts/sora-latin-600-normal.woff2") format("woff2")}
@font-face{font-family:Manrope;font-style:normal;font-weight:400;font-display:optional;src:url("/fonts/manrope-latin-400-normal.woff2") format("woff2")}
@font-face{font-family:Manrope;font-style:normal;font-weight:500 800;font-display:optional;src:url("/fonts/manrope-latin-600-normal.woff2") format("woff2")}
@font-face{font-family:"Source Sans 3";font-style:normal;font-weight:400;font-display:optional;src:url("/fonts/source-sans-3-latin-400-normal.woff2") format("woff2")}
@font-face{font-family:"Source Sans 3";font-style:normal;font-weight:700;font-display:optional;src:url("/fonts/source-sans-3-latin-700-normal.woff2") format("woff2")}
`);

export const FONT_PRELOAD = `
<link rel="preload" as="font" type="font/woff2" href="/fonts/sora-latin-600-normal.woff2" crossorigin />
<link rel="preload" as="font" type="font/woff2" href="/fonts/manrope-latin-400-normal.woff2" crossorigin />
<link rel="preload" as="font" type="font/woff2" href="/fonts/manrope-latin-600-normal.woff2" crossorigin />
`;

export const CSS = minifyCss(`
:root{
  /* Tokens from legacy css/app.css — Fresh, not ItsCalendar */
  --ink:#37474f;
  --ink-strong:#2e2f2f;
  --paper:#ffffff;
  --panel:#ffffff;
  --wash:#e0e0e0;
  /* Text-safe brand blue: white on it and it on white both pass WCAG AA (5.8:1). */
  --accent:#0062cc;
  --gold:#fccc00;
  --gold-soft:#f5cc3e;
  --cyan:#00729f;
  --red:#ec1d00;
  --muted:#5f6368;
  --line:#cccccc;
  --line-soft:#dddddd;
  --footer:#37474f;
  --yearly-ink:#0b3d66;
  --yearly-accent:#0062cc;
  --yearly-eyebrow:#004f9e;
  --monthly-ink:#1c2430;
  --monthly-accent:#00729f;
  --monthly-eyebrow:#005a80;
  --blank-ink:#2a3439;
  --blank-accent:#5a6b75;
  --blank-eyebrow:#465560;
  --home-accent:#0062cc;
  --home-fg:#ffffff;
  --home-muted:#e8eef3;
  --home-eyebrow:#fccc00;
  --focus:#004a7f;
  --danger:#b52b1c;
  --btn-on-dark:#ffffff;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth; overflow-x:clip}
html.nav-open,html.nav-open body{overflow:hidden}
html,body{margin:0;padding:0}
body{
  font-family:Manrope,"Manrope Fallback","Source Sans 3",ui-sans-serif,system-ui,sans-serif; color:var(--muted);
  background:var(--wash);
  line-height:1.6;
  -webkit-text-size-adjust:100%;
  text-size-adjust:100%;
  overflow-x:clip;
  padding-left:env(safe-area-inset-left,0);
  padding-right:env(safe-area-inset-right,0);
  padding-bottom:calc(96px + env(safe-area-inset-bottom,0px));
  -webkit-tap-highlight-color:rgba(0,98,204,.12);
  min-height:100dvh; display:flex; flex-direction:column;
}
#main{
  background:var(--paper);
  box-shadow:0 1px 0 rgba(0,0,0,.04);
  flex:1 0 auto; width:100%;
}
img,svg{max-width:100%; height:auto; display:block}
a{color:inherit}
:focus-visible{
  outline:3px solid var(--focus); outline-offset:2px;
}
.wrap{
  width:min(1180px,calc(100% - 2rem));
  margin:0 auto;
  padding-left:max(0px, env(safe-area-inset-left,0px));
  padding-right:max(0px, env(safe-area-inset-right,0px));
}
.site-header-bar{
  background:var(--accent);
  border-bottom:4px solid var(--gold);
  position:sticky; top:0; z-index:60;
  box-shadow:0 2px 12px rgba(0,74,127,.18);
  flex:0 0 auto;
}
.site-header{
  display:flex; justify-content:space-between; align-items:center; gap:.75rem;
  padding:.55rem 0;
  min-height:56px;
  position:relative; z-index:60;
  background:transparent;
}
.brand{
  text-decoration:none; min-height:44px; display:inline-flex; align-items:center; flex:0 1 auto; min-width:0;
}
.brand img{
  height:clamp(32px, 5.5vw, 44px); width:auto; display:block;
}
.brand-text{
  font-family:Sora,"Sora Fallback",Manrope,sans-serif; font-size:clamp(1.15rem,3.2vw,1.45rem); font-weight:700;
  letter-spacing:-.03em; color:#fff; text-transform:lowercase;
}
.nav-drawer{position:relative; margin-left:auto; flex:0 0 auto; align-self:center; z-index:61}
.nav-toggle{
  list-style:none; cursor:pointer; font-weight:700; color:#fff;
  min-height:44px; min-width:44px; display:inline-flex; align-items:center; justify-content:center; gap:.45rem;
  padding:0 .75rem; border:2px solid rgba(255,255,255,.85); border-radius:4px; background:transparent;
  touch-action:manipulation; user-select:none; -webkit-user-select:none;
}
.nav-toggle::-webkit-details-marker{display:none}
.nav-toggle-bars{
  width:1.1rem; height:.75rem; display:inline-grid; gap:3px; align-content:center;
}
.nav-toggle-bars i{
  display:block; height:2px; background:#fff; border-radius:1px;
}
.nav-toggle-label{font-size:.9rem; letter-spacing:.02em}
.nav-drawer[open] .nav-toggle-label{display:none}
.nav-drawer[open] .nav-toggle::after{content:"Close"; font-size:.9rem}
.nav-drawer[open]::before{
  content:""; position:fixed; inset:0; z-index:62;
  background:rgba(10,16,22,.42);
}
.nav{
  display:none; position:fixed; z-index:63;
  top:max(4.25rem, calc(env(safe-area-inset-top) + 3.5rem)); right:max(.75rem, env(safe-area-inset-right));
  width:min(20rem, calc(100vw - 1.5rem));
  max-height:min(70dvh, calc(100dvh - 5rem));
  overflow:auto; -webkit-overflow-scrolling:touch;
  flex-direction:column; gap:0; flex-wrap:nowrap;
  background:var(--panel); border:1px solid var(--line);
  padding:.4rem; box-shadow:0 20px 50px rgba(0,74,127,.28);
  font-size:.95rem; border-radius:6px;
}
.nav-drawer[open] .nav{display:flex}
.nav a{
  text-decoration:none; color:var(--ink); font-weight:700;
  min-height:48px; display:inline-flex; align-items:center; width:100%;
  padding:.7rem .9rem; border-radius:4px;
  touch-action:manipulation;
}
.nav a:hover,.nav a:focus-visible{background:rgba(0,98,204,.1); color:var(--accent)}
.hero{
  min-height:auto; display:grid; align-content:start; gap:1rem;
  padding:clamp(1.1rem,3.5vw,3.25rem) 0 clamp(1rem,3vw,2.25rem); position:relative;
}
.family-home .hero{
  background:
    linear-gradient(125deg, #00395f 0%, #00509e 52%, #005a85 100%);
  color:var(--home-fg); min-height:auto; padding:clamp(1.5rem,5vw,3.25rem) 0 clamp(1.25rem,4vw,2.25rem);
  border-bottom:4px solid var(--gold);
}
.family-yearly .hero{background:linear-gradient(165deg,#e8f1fa,#c5d8e4 70%); color:var(--yearly-ink)}
.family-monthly .hero{background:linear-gradient(180deg,#eef6fb,#d4e8f4); color:var(--monthly-ink)}
.family-blank .hero{background:linear-gradient(160deg,#f2f4f6,#dce3e8); color:var(--blank-ink)}
.family-default .hero{background:linear-gradient(160deg,#ffffff,#e8eef3); color:var(--ink)}
.hero-inner{width:min(1180px,calc(100% - 2rem)); margin:0 auto; display:grid; gap:1.1rem; min-width:0; max-width:100%}
.hero-inner > *{min-width:0; max-width:100%}
.family-home .hero-inner{max-width:720px; margin-left:auto; margin-right:auto; text-align:left}
.eyebrow{letter-spacing:.16em; text-transform:uppercase; font-size:.8rem; font-weight:700}
.family-home .hero .eyebrow{color:var(--home-eyebrow)}
.family-yearly .hero .eyebrow{color:var(--yearly-eyebrow)}
.family-monthly .hero .eyebrow{color:var(--monthly-eyebrow)}
.family-blank .hero .eyebrow{color:var(--blank-eyebrow)}
h1{
  font-family:Sora,"Sora Fallback",Manrope,sans-serif; font-size:clamp(2.1rem,6vw,4.2rem);
  line-height:1.12; text-wrap:balance; margin:0; max-width:16ch; font-weight:700;
}
.family-home .hero h1{max-width:18ch; color:var(--btn-on-dark)}
.lead{max-width:44ch; font-size:clamp(1.02rem,2.4vw,1.12rem); color:var(--muted); margin:0}
/* Hero tints end darker than white, where --muted drops under 4.5:1. */
.hero .lead{color:var(--ink)}
.family-home .hero .lead{color:var(--home-muted); max-width:48ch}
.family-home .hero a:not(.btn){color:var(--gold-soft); font-weight:700; text-decoration:underline; text-underline-offset:3px}
.family-home .hero a:not(.btn):hover{color:#fff}
.cta{display:flex; flex-direction:row; flex-wrap:wrap; gap:.65rem; margin-top:.35rem}
/* Mobile-first: each CTA on its own row (avoid column+wrap — wraps sideways in grid tracks) */
.cta .btn{flex:1 1 100%; max-width:100%; text-align:center; min-width:0; box-sizing:border-box}
.btn{
  appearance:none; border:2px solid transparent; text-decoration:none; display:inline-flex; align-items:center; justify-content:center;
  min-height:44px; padding:.75rem 1.2rem; border-radius:4px; font-weight:700;
  transition:transform .15s ease, filter .15s ease; cursor:pointer;
  touch-action:manipulation; max-width:100%;
}
/* <button> does not inherit the page font (browsers default to ~13px system font); links already do. */
button.btn{font:inherit; font-weight:700}
.btn:active{transform:scale(.98)}
.btn:hover{filter:brightness(1.06)}
.btn:focus-visible{outline:3px solid var(--focus); outline-offset:2px}
.btn-primary{background:var(--cyan); color:var(--btn-on-dark); border-color:var(--cyan)}
.family-home .hero .btn-primary{background:var(--gold-soft); color:var(--ink); border-color:var(--gold-soft)}
.family-yearly .hero .btn-primary{background:var(--accent); color:var(--btn-on-dark); border-color:var(--accent)}
.family-monthly .hero .btn-primary{background:var(--cyan); color:var(--btn-on-dark); border-color:var(--cyan)}
.family-blank .hero .btn-primary{background:var(--blank-accent); color:var(--btn-on-dark); border-color:var(--blank-accent)}
.btn-ghost{
  background:var(--panel); border:2px solid var(--accent); color:var(--accent);
}
.family-home .hero .btn-ghost{
  background:rgba(0,74,127,.35); border-color:var(--home-fg); color:var(--home-fg);
}
.family-yearly .hero .btn-ghost{
  background:rgba(255,255,255,.78); border-color:var(--yearly-ink); color:var(--yearly-ink);
}
.family-monthly .hero .btn-ghost{
  background:rgba(255,255,255,.78); border-color:var(--monthly-ink); color:var(--monthly-ink);
}
.family-blank .hero .btn-ghost{
  background:rgba(255,255,255,.78); border-color:var(--blank-ink); color:var(--blank-ink);
}
.btn-sm{min-height:44px; padding:.65rem 1rem; font-size:.95rem}
.hero-visual-section{padding:0 0 clamp(1.5rem,4vw,2.25rem)}
.hero-visual{
  margin:0; overflow:hidden;
  box-shadow:0 24px 60px rgba(0,74,127,.18);
  max-width:min(540px,100%);
  /* Reserve preview box before image/fonts settle (preview 540×697) */
  aspect-ratio:540 / 697;
  background:var(--panel);
}
.hero-visual a.img-link{height:100%}
.hero-visual img,.hero-visual a.img-link img{display:block; width:100%; height:100%; object-fit:contain; background:var(--panel)}
@keyframes fadein{from{opacity:0} to{opacity:1}}
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important; transition:none!important}
}
.section{padding:clamp(1.75rem,4vw,2.75rem) 0; border-top:1px solid var(--line-soft)}
.section h2{font-family:Sora,"Sora Fallback",Manrope,sans-serif; font-size:clamp(1.5rem,3.5vw,1.85rem); margin:0 0 .85rem; color:var(--ink); line-height:1.2; letter-spacing:-.02em}
.section h3{font-family:Sora,"Sora Fallback",Manrope,sans-serif; font-size:1.15rem; margin:1.4rem 0 .55rem; color:var(--accent); line-height:1.25; font-weight:700}
.latest-news{list-style:none; margin:0 0 .75rem; padding:0; display:grid; gap:.55rem}
.latest-news a{font-weight:700; color:var(--focus)}
.latest-news time{display:block; font-size:.85rem; color:var(--muted)}
.prose p{max-width:68ch; color:var(--ink); margin:0 0 1rem}
.prose ul{max-width:68ch; padding-left:1.2rem; margin:0 0 1rem; color:var(--ink)}
.prose li{margin:.35rem 0}
.prose a{color:var(--accent); font-weight:700; text-decoration-thickness:1px; text-underline-offset:2px}
.prose a:hover{color:var(--ink)}
.dates-table{border-collapse:collapse; width:100%; max-width:34rem; margin:0 0 1.25rem; font-variant-numeric:tabular-nums}
.dates-table th,.dates-table td{text-align:left; padding:.45rem .75rem; border-bottom:1px solid var(--line-soft)}
.dates-table th{font-weight:700; color:var(--muted); border-bottom-color:var(--line)}
/* Buttons inside .prose must keep button colors — .prose a is more specific than .btn-* */
.prose a.btn{text-decoration:none; font-weight:700}
.prose a.btn-primary,
.prose a.btn-primary:hover{
  color:var(--btn-on-dark); background:var(--cyan); border-color:var(--cyan);
}
.prose a.btn-ghost,
.prose a.btn-ghost:hover{
  color:var(--accent); background:var(--panel); border-color:var(--accent);
}
.family-home .hero .prose a.btn-primary,
.family-home .hero .prose a.btn-primary:hover{
  color:var(--ink); background:var(--gold-soft); border-color:var(--gold-soft);
}
.family-home .hero .prose a.btn-ghost,
.family-home .hero .prose a.btn-ghost:hover{
  color:var(--home-fg); background:rgba(0,74,127,.35); border-color:var(--home-fg);
}
.family-yearly .hero .prose a.btn-primary,
.family-yearly .hero .prose a.btn-primary:hover{
  color:var(--btn-on-dark); background:var(--yearly-accent); border-color:var(--yearly-accent);
}
.family-yearly .hero .prose a.btn-ghost,
.family-yearly .hero .prose a.btn-ghost:hover{
  color:var(--yearly-ink); background:rgba(255,255,255,.78); border-color:var(--yearly-ink);
}
.family-monthly .hero .prose a.btn-primary,
.family-monthly .hero .prose a.btn-primary:hover{
  color:var(--btn-on-dark); background:var(--monthly-accent); border-color:var(--monthly-accent);
}
.family-monthly .hero .prose a.btn-ghost,
.family-monthly .hero .prose a.btn-ghost:hover{
  color:var(--monthly-ink); background:rgba(255,255,255,.78); border-color:var(--monthly-ink);
}
.family-blank .hero .prose a.btn-primary,
.family-blank .hero .prose a.btn-primary:hover{
  color:var(--btn-on-dark); background:var(--blank-accent); border-color:var(--blank-accent);
}
.family-blank .hero .prose a.btn-ghost,
.family-blank .hero .prose a.btn-ghost:hover{
  color:var(--blank-ink); background:rgba(255,255,255,.78); border-color:var(--blank-ink);
}
.prose code{
  font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; font-size:.9em;
  background:rgba(20,33,43,.06); padding:.1em .35em; border-radius:3px;
}
.legal-doc h2{margin-top:1.75rem}
.legal-doc h3{font-size:1.05rem; margin-top:1.1rem}
.today-card{font-size:.95rem}
.today-card strong{display:block; font-size:1.05rem; margin:.15rem 0 .35rem}
.week-print{
  display:grid; grid-template-columns:1fr; gap:1px;
  border:1px solid var(--line); background:var(--line); margin:1rem 0 1.5rem;
  width:100%; max-width:100%;
}
.week-print .day{
  background:var(--panel); min-height:0; padding:.65rem .75rem;
  display:grid; grid-template-columns:4.25rem minmax(0,1fr); gap:.65rem; align-items:start;
  min-width:0;
}
.week-print .dow{font-size:.72rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); grid-column:1; align-self:end}
.week-print .dom{font-family:Sora,"Sora Fallback",Manrope,sans-serif; font-size:1.35rem; font-weight:700; grid-column:1; line-height:1}
.week-print .lines{border-top:0; border-left:1px dashed var(--line); min-height:3.25rem; padding-left:.75rem; grid-column:2; grid-row:1 / span 2}
.school-months{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.65rem; margin:1rem 0}
.school-months a{
  text-decoration:none; border:1px solid var(--line); background:var(--panel);
  padding:.75rem .85rem; font-weight:700; min-height:44px; display:flex; align-items:center;
}
.school-months a:hover{border-color:var(--ink)}
@media print{
  .site-header-bar,.site-footer-bar,.site-header,.site-footer,.sidebar,.ad-unit,.cta,.nav,.nav-drawer,.faq,.google-auto-placed{display:none!important}
  body{padding-bottom:0!important; display:block}
  .week-print{break-inside:avoid}
  .hero{min-height:auto!important; padding:0 0 1rem; background:#fff!important; color:#000!important}
}
.month-chips{display:flex; flex-wrap:wrap; gap:.5rem}
.month-chips a{
  text-decoration:none; min-height:44px; display:inline-flex; align-items:center;
  padding:.45rem .75rem; border:1px solid var(--line);
  font-size:.9rem; font-weight:700; color:var(--ink); background:var(--panel);
  transition:background .15s ease, border-color .15s ease;
  touch-action:manipulation;
}
.month-chips a:hover,.month-chips a.is-current{border-color:var(--ink); background:#fff}
.faq details{border-top:1px solid var(--line-soft); padding:.85rem 0}
.faq summary{cursor:pointer; font-weight:700; min-height:44px; display:flex; align-items:center; color:var(--ink)}
.faq details p{color:var(--ink)}
.site-footer-bar{
  flex:0 0 auto; width:100%;
  background:var(--footer); color:#ccc;
  border-top:10px solid var(--gold);
  margin-top:auto;
}
.site-footer{
  padding:1.35rem 0 max(1.5rem, calc(1rem + env(safe-area-inset-bottom,0px)));
  font-size:.9rem;
}
.site-footer .footer-copy{margin:0 0 .85rem; max-width:70ch; color:#ccc; line-height:1.45}
.footer-nav{
  display:flex; flex-wrap:wrap; gap:.35rem .85rem; align-items:center;
}
.footer-nav a{
  font-weight:700; color:#f5f3f3; text-decoration:none;
  min-height:36px; display:inline-flex; align-items:center;
  padding:.15rem 0;
}
.footer-nav a:hover,.footer-nav a:focus-visible{color:var(--gold)}
.table-scroll{
  width:100%; max-width:100%; overflow-x:auto; -webkit-overflow-scrolling:touch;
  overscroll-behavior-x:contain; border:1px solid var(--line-soft); border-radius:4px;
}
.table-scroll .hol-table{min-width:32rem; display:table; width:100%}
.hol-table{width:100%; border-collapse:collapse; min-width:0}
.hol-table th,.hol-table td{text-align:left; padding:.75rem .4rem; border-bottom:1px solid var(--line); color:var(--ink)}
.hol-table th{color:#fff; background:var(--accent); font-size:.9rem; font-weight:700}
.hol-table a{color:var(--accent); font-weight:700}
.gallery{display:grid; gap:2rem; min-width:0; width:100%}
.gallery-item{
  display:grid; grid-template-columns:minmax(0,1fr); gap:1.25rem; align-items:center;
  min-width:0;
}
.gallery-visual,.gallery-copy{min-width:0; max-width:100%}
.gallery-item:nth-child(even) .gallery-copy{order:0}
.gallery-visual{
  aspect-ratio:540 / 697;
  background:var(--panel);
  overflow:hidden;
}
.gallery-visual a.img-link{height:100%}
.gallery-visual img,.gallery-visual a.img-link img{
  display:block; width:100%; height:100%; object-fit:contain;
  box-shadow:0 16px 40px rgba(0,74,127,.12);
}
.gallery-copy h3{margin:0 0 .4rem; font-family:Sora,"Sora Fallback",Manrope,sans-serif; font-size:1.4rem; line-height:1.25}
.gallery-copy p{margin:0 0 1rem; color:var(--muted); max-width:40ch}
.facts{display:grid; gap:.5rem; margin:1rem 0 0; padding:0; list-style:none}
.facts li{padding:.55rem 0; border-bottom:1px solid var(--line); max-width:68ch}
.facts strong{display:inline-block; min-width:9ch; color:var(--monthly-accent)}

.content-shell{padding:2.25rem 0 1rem; max-width:100%}
.layout{
  display:grid; grid-template-columns:minmax(0,1fr); gap:clamp(1.25rem,3vw,2.5rem); align-items:start;
  width:100%; max-width:100%;
}
.main{min-width:0; max-width:100%}
.main > .section:first-child{padding-top:0; border-top:0}
.sidebar{position:sticky; top:1rem; display:grid; gap:1rem; min-width:0; max-width:100%}
.side-card{
  background:#f5f5f5; border:0; padding:0 0 .5rem; overflow:hidden;
}
.side-card > h2,.side-card > h3{
  font-family:Sora,"Sora Fallback",Manrope,sans-serif; font-size:.95rem; margin:0 0 .65rem;
  background:var(--accent); color:#fff; padding:.45rem .75rem; letter-spacing:-.02em;
}
.side-card > *:not(h2):not(h3){padding-left:.75rem; padding-right:.75rem}
.side-card > .cta{padding-bottom:.5rem}
.side-card.ad-side{background:transparent; padding:0}
.side-card.ad-side > *{padding:0}
.side-card p{margin:0 0 .75rem; color:var(--muted); font-size:.95rem}
.side-card .month-chips a{font-size:.85rem}
.side-links{display:grid; gap:.15rem}
.side-links a{
  text-decoration:none; font-weight:700; font-size:.9rem; color:var(--accent);
  min-height:40px; display:flex; align-items:center; padding:.2rem 0;
  touch-action:manipulation;
}
.side-links a:hover{color:var(--ink-strong)}

.showcase{
  display:grid; grid-template-columns:1fr; gap:1.25rem;
  min-width:0; width:100%;
}
.showcase-card{
  background:var(--panel); border:1px solid var(--line); overflow:hidden;
  min-width:0;
}
.showcase-card a.visual,.showcase-card .visual{display:block; min-width:0; max-width:100%; aspect-ratio:540 / 697; background:var(--panel)}
.showcase-card .visual a.img-link{height:100%}
.showcase-card img,.showcase-card .visual a.img-link img{display:block; width:100%; max-width:100%; height:100%; object-fit:contain; background:var(--panel)}
.showcase-card .meta{padding:1rem 1.1rem 1.15rem}
.showcase-card .meta .label{
  letter-spacing:.12em; text-transform:uppercase; font-size:.78rem; font-weight:700; color:var(--accent);
}
.showcase-card h3{font-family:Sora,"Sora Fallback",Manrope,sans-serif; margin:.35rem 0 .5rem; font-size:clamp(1.25rem,3vw,1.45rem); line-height:1.25}
.showcase-card .meta p{color:var(--muted)}
.yearly-band{
  display:grid; grid-template-columns:minmax(0,1fr); gap:1.25rem; align-items:center;
  background:var(--panel); border:1px solid var(--line); padding:clamp(1rem,2.5vw,1.25rem);
  min-width:0; max-width:100%;
}
.yearly-band a.img-link{max-width:100%}
.yearly-band img,.yearly-band a.img-link img{display:block; width:100%; height:auto; aspect-ratio:540 / 697; object-fit:contain; box-shadow:0 14px 36px rgba(0,74,127,.12); background:var(--panel)}
.feature-list{display:grid; gap:.65rem; margin:1rem 0 0; padding:0; list-style:none; max-width:60ch}
.feature-list li{
  padding:.7rem .85rem; border-left:3px solid var(--accent); background:rgba(0,98,204,.06);
}
a.img-link{display:block; text-decoration:none; color:inherit; max-width:100%}
a.img-link img{display:block; width:100%; height:auto}
a.zoomable,img.zoomable{cursor:zoom-in}
/* Zoom viewer (PhotoSwipe, packages/generator LIGHTBOX_JS): design name under the calendar, on a dark
   pill so it stays readable over a white page when zoomed in. */
.pswp{--pswp-bg:#0a1016}
.pswp .pswp__counter{height:28px;line-height:28px;margin:16px 0 0 12px;padding:0 10px;border-radius:999px;background:rgba(10,16,22,.78);text-shadow:none;opacity:1;font:600 12px/28px Manrope,system-ui,sans-serif}
.pswp-fc-caption{position:absolute;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);max-width:calc(100% - 32px);padding:6px 12px;border-radius:999px;background:rgba(10,16,22,.78);color:#fff;font:600 12px/1.35 Manrope,system-ui,sans-serif;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.lightbox{
  position:fixed; inset:0; z-index:80; display:none; align-items:center; justify-content:center;
  width:100%;height:100%;max-width:none;max-height:none;border:0;margin:0;
  background:rgba(10,16,22,.9);
  padding:max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
  cursor:zoom-out;
}
.lightbox.is-open{display:flex}
.lightbox::backdrop{background:transparent}
.lightbox img{
  max-width:min(1100px,100%); max-height:min(92vh,100%); width:auto; height:auto;
  box-shadow:0 24px 80px rgba(0,0,0,.45); background:#fff; cursor:default;
}
.lightbox-close{
  position:absolute; top:max(.75rem, env(safe-area-inset-top)); right:max(.75rem, env(safe-area-inset-right));
  border:2px solid var(--ink); background:var(--panel); color:var(--ink);
  font-weight:700; min-height:44px; padding:.55rem .95rem; cursor:pointer; border-radius:4px;
  touch-action:manipulation;
}
.contact-form{
  display:grid; gap:1rem; max-width:34rem; margin:1.25rem 0 0;
}
.contact-form label{display:grid; gap:.35rem; font-weight:700; font-size:.95rem}
.contact-form input,.contact-form textarea,.contact-form select{
  font:inherit; font-size:16px; padding:.75rem .85rem; border:1px solid var(--line); background:#fff;
  border-radius:4px; color:var(--ink); min-height:44px; width:100%; max-width:100%;
}
.contact-form textarea{min-height:140px; resize:vertical}
.contact-form select{-webkit-appearance:none; appearance:none; padding-right:2.6rem; cursor:pointer;
  background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 6l4.5 4.5L12.5 6' fill='none' stroke='%2337474f' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right .85rem center/16px 16px}
.contact-form .hp{position:absolute; left:-9999px; opacity:0; height:0; width:0; overflow:hidden}
.contact-form .form-msg{margin:.25rem 0 0; font-weight:700}
.contact-form .form-msg.ok{color:var(--focus)}
.contact-form .form-msg.err{color:var(--danger)}
.kind-pill{
  display:inline-block; font-size:.75rem; font-weight:700; letter-spacing:.08em;
  text-transform:uppercase; padding:.25rem .5rem; border:1px solid var(--line); color:var(--muted);
  background:var(--panel);
}
/* Legacy .ads — centered, reserved height (config.php size classes) */
.ads,.ad-band{padding-bottom:10px; text-align:center; max-width:100%}
.ad-band{margin:clamp(.5rem,2vw,1rem) auto}
.ad-unit{
  display:grid; place-items:center; margin:.75rem auto;
  min-height:100px; width:100%; max-width:100%;
  background:#f5f5f5; overflow:hidden;
}
.ad-unit ins{width:100%!important; max-width:100%; display:block; margin:0 auto}
.sidebar .ad-unit,.ad-unit--sidebar{margin:.25rem 0 0; min-height:250px; background:#fff}
.ad-unit--banner{min-height:90px; max-width:min(728px,100%); margin-left:auto; margin-right:auto}
.ad-unit--header{min-height:250px; max-width:min(728px,100%)}
/* Fixed 300x250 in the download panel: the box never changes height, so nothing below it moves */
.ad-unit--square{box-sizing:border-box; height:282px; min-height:0; margin:0 0 16px; padding:0 0 8px; align-content:start; border-radius:var(--r-lg)}
.ad-unit--square::before{content:"Advertisement"; font-size:11px; line-height:24px; color:var(--muted)}
.ad-unit--square ins{width:300px!important; height:250px!important}
/* First ad of the other pages, near the top: 300x250, or 728x90 where the column has room */
.ad-unit--lead{min-height:250px; max-width:300px; margin:0 auto}
.ad-unit--lead ins{width:300px!important; height:250px!important}
@media(min-width:1100px){.ad-unit--lead{min-height:90px; max-width:728px} .ad-unit--lead ins{width:728px!important; height:90px!important}}
.FreshCalendars_Header_New_Unit{width:300px; height:250px; max-width:100%}
@media(min-width:500px){.FreshCalendars_Header_New_Unit{width:336px; height:280px}}
@media(min-width:600px){.FreshCalendars_Header_New_Unit{width:580px; height:400px}}
@media(min-width:800px){.FreshCalendars_Header_New_Unit{width:728px; height:90px; min-height:90px}}
.FreshCalendars_Sidebar{width:100%; min-height:250px}
/*
 * Residual In-page Auto ads (account-level) still inject intermittently and shove <main>.
 * Pin every .google-auto-placed to a fixed bottom strip so they never move in-flow content.
 */
.google-auto-placed{
  position:fixed!important; left:0; right:0; bottom:0; top:auto!important;
  width:100%; max-width:100%!important;
  height:90px!important; min-height:90px!important; max-height:90px!important;
  margin:0!important; z-index:70; overflow:hidden; box-sizing:border-box;
  contain:strict;
}
.google-auto-placed iframe,
ins.adsbygoogle-noablate{
  max-width:100%!important; box-sizing:border-box;
}
ins.adsbygoogle[data-anchor-status],
ins.adsbygoogle[data-ad-status="filled"]{
  max-width:100vw!important;
}
/* ——— Responsive breakpoints (mobile-first base above) ——— */

/* Compact phone: SE / 360–480 */
@media (max-width:480px){
  .wrap,.hero-inner{width:min(calc(100% - 1.25rem),1180px)}
  .site-header{padding:.45rem 0; gap:.5rem; min-height:52px}
  .brand img{height:32px}
  .nav-toggle{padding:0 .55rem}
  .nav-toggle-label{font-size:.85rem}
  .cta{gap:.55rem}
  .hero-visual{max-width:100%}
  h1{font-size:clamp(1.55rem,8vw,2.05rem); max-width:14ch}
  .lead{font-size:1rem; max-width:36ch}
  .section{padding:1.35rem 0}
  .btn{padding:.7rem 1rem}
  .month-chips{gap:.4rem}
  .month-chips a{font-size:.85rem; padding:.4rem .65rem}
  .facts strong{min-width:0}
  .hol-table th,.hol-table td{padding:.6rem .4rem; font-size:.9rem}
  .content-shell{padding:1rem 0 .35rem}
  .footer-nav{gap:.25rem .65rem}
  .site-footer{padding:1.1rem 0 1.25rem}
}

/* Phones + small phablets */
@media (max-width:720px){
  .hero-visual{max-width:min(100%,420px)}
}

/* Short landscape phones — keep hero compact */
@media (max-height:480px) and (orientation:landscape){
  .family-home .hero,.hero{min-height:0!important; padding:.85rem 0 .75rem}
  .hero-visual-section{padding:0 0 1rem}
  h1{font-size:clamp(1.5rem,6vw,2rem)}
}

/* Side-by-side CTAs once there is room */
@media (min-width:721px){
  .cta .btn{flex:0 1 auto; min-width:min(100%,11rem)}
}

/* Tablet portrait / large phones: 2-col content bands */
@media (min-width:641px){
  .showcase{grid-template-columns:repeat(2,minmax(0,1fr)); gap:1.35rem}
  .yearly-band{grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr); gap:1.5rem; padding:1.25rem}
  .school-months{grid-template-columns:repeat(3,minmax(0,1fr))}
  .contact-form{max-width:36rem}
}

/* Wide tablet: gallery split + denser school grid */
@media (min-width:768px){
  .gallery-item{
    grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr); gap:1.5rem;
  }
  .gallery-item:nth-child(even){grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr)}
  .gallery-item:nth-child(even) .gallery-copy{order:-1}
  .school-months{grid-template-columns:repeat(4,minmax(0,1fr))}
  .hero-visual{max-width:min(540px,100%)}
  .hol-table th,.hol-table td{padding:.75rem .55rem}
}

/* Week grid needs real width — 7 columns from ~900 */
@media (min-width:900px){
  .week-print{
    grid-template-columns:repeat(7,minmax(0,1fr)); gap:2px;
  }
  .week-print .day{
    grid-template-columns:1fr; min-height:9rem; padding:.55rem .45rem;
    gap:.35rem; align-content:start;
  }
  .week-print .dow,.week-print .dom,.week-print .lines{
    grid-column:auto; grid-row:auto;
  }
  .week-print .lines{
    border-left:0; border-top:1px dashed var(--line); min-height:5.5rem; padding-left:0;
  }
  .school-months{grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr))}
}

/* Desktop: sidebar layout + inline nav + full home hero */
@media (min-width:1024px){
  .layout{grid-template-columns:minmax(0,1fr) minmax(240px,300px); gap:clamp(1.25rem,3vw,2.5rem)}
  .sidebar{position:sticky; top:calc(4.5rem + env(safe-area-inset-top,0px))}
  .site-header{background:transparent; backdrop-filter:none; min-height:60px}
  .nav-toggle{display:none!important}
  .nav-drawer{width:auto; margin-left:0; flex:1 1 auto; min-width:0}
  /* Chrome 131+ hides a closed <details> body via ::details-content; show the inline desktop nav anyway. */
  .nav-drawer::details-content{content-visibility:visible; display:contents}
  .nav-drawer[open]::before{display:none}
  .nav-drawer > .nav,
  .nav-drawer[open] > .nav{
    display:flex!important; position:static; width:auto; max-height:none; overflow:visible;
    flex-direction:row; flex-wrap:wrap; gap:.15rem .55rem; justify-content:flex-end; align-items:center;
    background:transparent; border:0; padding:0; box-shadow:none; border-radius:0;
    font-size:.9rem;
  }
  .nav a{
    width:auto; min-height:40px; padding:.2rem .35rem; border-radius:3px;
    color:rgba(255,255,255,.92); font-weight:700; white-space:nowrap;
  }
  .nav a:hover,.nav a:focus-visible{
    background:rgba(0,0,0,.18); color:#fff;
  }
  .family-home .hero{
    min-height:min(72svh,640px); align-content:center;
    padding:clamp(1.75rem,5vw,3.25rem) 0 clamp(1.35rem,3.5vw,2.25rem);
  }
  .content-shell{padding:clamp(1.5rem,3vw,2.25rem) 0 1rem}
}

/* Wide desktop: keep nav on one row */
@media (min-width:1200px){
  .nav-drawer > .nav,.nav-drawer[open] > .nav{flex-wrap:nowrap; gap:.2rem .65rem; font-size:.92rem}
}

/* Large desktop polish */
@media (min-width:1280px){
  .wrap,.hero-inner{width:min(1180px,calc(100% - 3rem))}
  .showcase{gap:1.5rem}
  .gallery-item{gap:2rem}
}

/* Prefers more contrast — thicken interactive borders */
@media (prefers-contrast:more){
  .btn,.nav-toggle,.month-chips a,.side-card{border-width:2px}
  .nav a:hover,.month-chips a:hover{outline:2px solid var(--ink); outline-offset:1px}
}
${DESIGN_CSS}
`);


/* ---------------------------------------------------------------------------
 * Measurement, shared by /news/ (apps/news/src/lib/analytics.ts) and the calendar pages
 * (packages/generator/src/sitePages.ts): Google Analytics 4 and Microsoft Clarity loaded after
 * window load, and the first-party page-view beacon. docs/ANALYTICS.md says what each one counts.
 * ------------------------------------------------------------------------- */
export const GA_ID = "G-VT08H0GXHZ";
/**
 * Microsoft Clarity (heatmaps, session recordings, rage and dead clicks) for UX and ad placement.
 * The project id is public (it is in every page's source), so it lives here, not in a secret.
 * Empty turns it off. It loads with gtag.js after window load, so it costs no LCP time. No consent
 * signal is sent: in the EEA, UK and Switzerland Clarity then runs without cookies until a
 * consent banner exists (see docs/ANALYTICS.md).
 */
export const CLARITY_ID = "z9rxjv1l0s";
export const GA_ORIGINS = ["https://www.googletagmanager.com", "https://analytics.google.com", ...(CLARITY_ID ? ["https://www.clarity.ms"] : [])];

const CLARITY_LOAD = CLARITY_ID
  ? `window.clarity=window.clarity||function(){(clarity.q=clarity.q||[]).push(arguments)};
    var c=document.createElement('script');
    c.async=true; c.src='https://www.clarity.ms/tag/${CLARITY_ID}';
    document.head.appendChild(c);`
  : "";

export const GA_JS = `
(function(){
  var id='${GA_ID}';
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){dataLayer.push(arguments);};
  gtag('js',new Date());
  gtag('config',id);
  function load(){
    var s=document.createElement('script');
    s.async=true; s.src='https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.appendChild(s);
    ${CLARITY_LOAD}
  }
  function later(){ 'requestIdleCallback' in window ? requestIdleCallback(load,{timeout:1500}) : setTimeout(load,200); }
  document.readyState==='complete' ? later() : addEventListener('load',later);
})();
`;

/**
 * First-party page-view beacon to /api/pv (cloudflare/worker.js pageView): one POST when the reader
 * leaves or hides the tab, with the path, the referrer host, seconds on the page and the deepest
 * scroll. It is the traffic number to trust: same-origin, so ad blockers let it through, and set
 * up at once in the inline script, so a reader who leaves before gtag.js loads still counts.
 * No cookie or id.
 */
export const PV_JS = `
(function(){
  if(!navigator.sendBeacon) return;
  var t0=Date.now(),max=0,sent=0,q=0;
  function sc(){q=0;var h=document.documentElement,b=h.scrollHeight-h.clientHeight,y=window.scrollY||h.scrollTop;var p=b>0?Math.round(100*y/b):100;if(p>max)max=p;}
  // Scroll depth is read at most once a frame, never inside the scroll event itself.
  addEventListener('scroll',function(){if(!q){q=1;requestAnimationFrame(sc);}},{passive:true});
  // Interaction to Next Paint (INP) in the field: the slowest tap, click or key on this page, the
  // element it hit, its input delay, and the script that ran longest in that frame (Long Animation
  // Frames), so the daily report names the page, the element and the script that slow readers down.
  var inp=0,ist=0,idl=0,it='',lf=[];
  try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(e.interactionId&&e.duration>inp){inp=e.duration;ist=e.startTime;idl=e.processingStart-e.startTime;var x=e.target;it=x&&x.tagName?x.tagName.toLowerCase()+(x.id?'#'+x.id:'')+(x.classList&&x.classList[0]?'.'+x.classList[0]:''):'';}});}).observe({type:'event',durationThreshold:40,buffered:true});}catch(e){}
  try{new PerformanceObserver(function(l){l.getEntries().forEach(function(f){lf.push(f);if(lf.length>30)lf.shift();});}).observe({type:'long-animation-frame',buffered:true});}catch(e){}
  function culprit(){var best='',d=0;lf.forEach(function(f){if(ist>=f.startTime-50&&ist<=f.startTime+f.duration)(f.scripts||[]).forEach(function(s){if(s.duration>d){d=s.duration;try{best=s.sourceURL?new URL(s.sourceURL).hostname:'inline';}catch(e){best='inline';}}});});return best;}
  function send(){
    if(sent) return; sent=1; sc();
    var r=''; try{ r=document.referrer?new URL(document.referrer).hostname:''; }catch(e){}
    var d={p:location.pathname,r:r,t:Math.round((Date.now()-t0)/1000),s:Math.min(100,max)};
    if(inp){d.i=Math.round(inp);d.id=Math.round(idl);d.it=it.slice(0,60);d.is=culprit();}
    navigator.sendBeacon('/api/pv',JSON.stringify(d));
  }
  addEventListener('pagehide',send);
  document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden') send(); });
})();
`;

export const NAV_JS = `
(function(){
  var drawer=document.querySelector('.nav-drawer');
  if(!drawer) return;
  var toggle=drawer.querySelector('.nav-toggle');
  function sync(){
    var open=drawer.hasAttribute('open')&&!window.matchMedia('(min-width:1024px)').matches;
    if(toggle){
      toggle.setAttribute('aria-expanded', open?'true':'false');
      toggle.setAttribute('aria-label', open?'Close menu':'Open menu');
    }
    document.documentElement.classList.toggle('nav-open', open);
  }
  function close(){ if(drawer.hasAttribute('open')){ drawer.removeAttribute('open'); sync(); } }
  drawer.addEventListener('toggle', sync);
  drawer.addEventListener('click', function(e){
    // Backdrop is ::before on details — clicks land on the details element itself
    if(e.target===drawer) close();
  });
  document.addEventListener('keydown', function(e){
    if(e.key==='Escape'){
      var focused=document.activeElement, inside=drawer.contains(focused);
      var mobile=drawer.open&&!window.matchMedia('(min-width:1024px)').matches;
      var group=focused&&focused.closest?focused.closest('.nav-group[open]'):null;
      close(); drawer.querySelectorAll('.nav-group[open]').forEach(function(d){d.open=false;});
      if(inside){var restore=mobile?toggle:group&&group.querySelector('summary');if(restore)restore.focus();}
    }
  });
  window.addEventListener('resize',sync);
  document.addEventListener('click',function(e){drawer.querySelectorAll('.nav-group[open]').forEach(function(d){if(!d.contains(e.target))d.open=false;});});
  sync();
})();
` + SITE_SEARCH_JS + STUDIO_JS;

/**
 * Flip to true when /news/ goes live (NEWS-ROADMAP N9). Turns on the News nav/footer
 * links and the news sitemap/llms entries on the calendar site in one place.
 */
export const NEWS_LAUNCHED = true;

/**
 * Listed in robots.txt. post-sitemap.xml is also named on its own: Bing re-reads the index often
 * but rarely fetches its children, so stories that left the 48-hour news sitemap looked missing.
 */
export const NEWS_SITEMAPS = ["/news/sitemap.xml", "/news/post-sitemap.xml", "/news/news-sitemap.xml"] as const;

/** The Fresh Calendars Shop (planners and journals; an affiliate storefront), linked from the menu and footer. */
export const SHOP_URL = "https://shop.freshcalendars.com/";

/**
 * The publisher's own social profiles (confirmed by the site owner, 2027-01-01): linked from the
 * footer with rel="me" and listed as the Organization's sameAs on both sites. The audit's 07-SAMEAS
 * holds the same list; a profile goes in only when the owner confirms it is ours.
 */
export const SOCIAL_PROFILES: [string, string][] = [
  ["Facebook", "https://www.facebook.com/freshcalendars/"],
  ["Pinterest", "https://www.pinterest.com/freshcalendarscom/"],
];

export type ChromeOpts = {
  /** Show the News nav/footer links. Off for the calendar site until /news/ launches. */
  news?: boolean;
  /** Marks the matching nav link with aria-current="page". */
  current?: "news" | "printables";
};

function newsNavLink(opts: ChromeOpts): string {
  if (!opts.news) return "";
  const cur = opts.current === "news" ? ' aria-current="page"' : "";
  return `\n      <a href="/news/" title="Calendar and holiday news"${cur}>News</a>`;
}

export function siteHeaderHtml(today: Date = new Date(), opts: ChromeOpts = {}): string {
  const y = resolvePlanningYear(today);
  const nextY = y + 1;
  return `<div class="site-header-bar">
<header class="wrap site-header">
  <a class="brand" href="/" title="Fresh Calendars home">
    <span class="brand-wordmark" aria-label="Fresh Calendars"><span>fresh</span>calendars</span>
  </a>
  <details class="nav-drawer">
    <summary class="nav-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav">
      <span class="nav-toggle-bars" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="nav-toggle-label">Menu</span>
    </summary>
    <nav id="site-nav" class="nav" aria-label="Primary">
      <details class="nav-group"><summary>Calendars</summary><div class="nav-panel">
        <a href="/calendars/">All calendars</a><a href="/monthly-calendars/">Monthly calendars</a>
        <a href="/printable-calendars.html">${y} yearly calendars</a>
        <a href="/printable-yearly-calendar.html">${nextY} yearly calendars</a>
        <a href="/printable-weekly-calendar.html">Weekly planners</a>
        <a href="/printable-school-calendar.html">School calendars</a>
        <a href="/blank-calendars.html">Blank calendars</a>
        <a href="/printable-monday-start-calendar.html">Monday-start calendars</a>
        <a href="/print-guide.html">How to print</a>
        <div class="nav-months">${MONTH_SLUGS.map((m, i) => `<a href="/${m}-calendars.html" title="${m[0]!.toUpperCase() + m.slice(1)} ${resolveMonthYear(i + 1, today)} calendar">${m[0]!.toUpperCase() + m.slice(1)}</a>`).join("")}</div>
      </div></details>
      <details class="nav-group"><summary>Holidays</summary><div class="nav-panel">
        <a href="/holidays/">US holidays</a><a href="/uk-holidays/">UK holidays</a><a href="/canada-holidays/">Canada holidays</a>
        <a href="/page/school-holidays/">School holidays</a><a href="/page/daylight-savings/">Daylight saving time</a>
      </div></details>
      <a href="/calendar-tools/" title="Date calculators and calendar tools">Tools</a>${newsNavLink(opts)}
      <a href="/news/printables/" title="Free printable templates"${opts.current === "printables" ? ' aria-current="page"' : ""}>Printables</a>
      <a href="/page/about/" title="About Fresh Calendars">About</a>
      <a class="nav-shop" href="${SHOP_URL}" title="Planners, journals and supplies from the Fresh Calendars Shop"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/></svg>Shop</a>
    </nav>
  </details>
  ${siteSearchHtml(today)}
  <div class="header-utilities"><button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch to dark appearance" aria-pressed="false">${iconHtml("moon")}</button></div>
</header>
</div>`;
}

export function siteSearchHtml(today: Date, hero = false): string {
  const id = hero ? "hero-q" : "site-q";
  return `<form class="site-search${hero ? " hero-search" : ""}" role="search" action="/calendars/" data-site-search data-year="${resolvePlanningYear(today)}" data-month-years="${esc(JSON.stringify(MONTH_SLUGS.map((_, i) => resolveMonthYear(i + 1, today))))}">
  <label class="sr-only" for="${id}">Search calendars, holidays and news</label><div class="site-search-box">${iconHtml("search")}<input id="${id}" type="search" name="q" placeholder="Search calendars and holidays" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-results" />${hero ? `<button type="submit" aria-label="Search">${iconHtml("search")}</button>` : ""}</div><ul id="${id}-results" class="search-results" aria-label="Search results" hidden></ul><p class="sr-only" aria-live="polite"></p></form>`;
}

export function siteFooterHtml(today: Date = new Date(), opts: ChromeOpts = {}): string {
  const y = resolvePlanningYear(today);
  const groups: [string, [string, string][]][] = [
    ["Calendars", [["All calendars", "/calendars/"], ["Monthly calendars", "/monthly-calendars/"], [`${y} yearly calendar`, "/printable-calendars.html"], [`${y + 1} yearly calendar`, "/printable-yearly-calendar.html"], ["Weekly planners", "/printable-weekly-calendar.html"], ["Blank calendars", "/blank-calendars.html"]]],
    ["Holidays & planning", [["US holidays", "/holidays/"], ["UK holidays", "/uk-holidays/"], ["Canada holidays", "/canada-holidays/"], ["School calendars", "/printable-school-calendar.html"], ["Date calculators", "/calendar-tools/"], ["Days until a holiday", "/days-until/"], ["Printing guide", "/print-guide.html"]]],
    ["Explore", [["Classroom guides", "/guides/classroom-printable-calendars.html"], ["Monday-start calendars", "/printable-monday-start-calendar.html"], ...(opts.news ? [["Calendar news", "/news/"], ["News printables", "/news/printables/"], ["Editorial policy", "/news/editorial-policy/"]] as [string,string][] : []), ["Shop", SHOP_URL], ["RSS feed", "/feed.xml"]]],
    ["Fresh Calendars", [["About us", "/page/about/"], ["Contact", "/page/contact/"], ["Privacy", "/page/privacy-policy/"], ["Terms of use", "/page/terms-of-use/"], ["Advertising", "/page/advertising/"], ["Disclosure", "/page/disclosure/"], ...SOCIAL_PROFILES]],
  ];
  return `<footer class="site-footer-bar"><div class="concept-wrap"><div class="footer-grid"><div class="footer-brand"><a class="brand-wordmark" href="/"><span>fresh</span>calendars</a><p>Plan brighter days with free calendars, practical printables and useful dates for home, school and work.</p></div>${groups.map(([title, links]) => `<section><h2>${title}</h2><nav aria-label="Footer ${title}">${links.map(([label, href]) => `<a href="${href}"${SOCIAL_PROFILES.some(([, u]) => u === href) ? ' rel="me noopener"' : ""}>${label}</a>`).join("")}</nav></section>`).join("")}</div><div class="footer-bottom"><p>© ${today.getFullYear()} Fresh Calendars. Made for your next plan.</p><nav aria-label="Site information"><a href="/sitemap.xml">Sitemap</a><a href="/page/privacy-policy/">Privacy</a><a href="/page/terms-of-use/">Terms</a></nav></div></div></footer>`;
}

/** HTML head fragment: favicons + Apple + PWA (theme-color stays in SEO meta). */
export function brandHeadLinks(): string {
  return `<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32" />
<link rel="icon" href="/favicon-16x16.png" type="image/png" sizes="16x16" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
<link rel="mask-icon" href="/safari-pinned-tab.svg" color="${BLUE}" />
<link rel="manifest" href="/site.webmanifest" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="${SITE_NAME}" />
<meta name="application-name" content="${SITE_NAME}" />
<meta name="msapplication-TileColor" content="${THEME_COLOR}" />
<meta name="msapplication-config" content="/browserconfig.xml" />
<link rel="apple-touch-icon" sizes="152x152" href="/icons/apple-touch-icon-152x152.png" />
<link rel="apple-touch-icon" sizes="167x167" href="/icons/apple-touch-icon-167x167.png" />`;
}
