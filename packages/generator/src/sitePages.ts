import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import {
  MONTH_SLUGS,
  allHolidayRules,
  buildMonthGrid,
  getMonthEditorial,
  holidayWhenIsPath,
  holidaysForMonth,
  holidaysForYear,
  usDstFallBack,
  resolveNextHoliday,
  holidaysHubPath,
  holidayLocaleForSlug,
  monthNumberToName,
  monthNumberToSlug,
  monthSlugToNumber,
  monthlyVariantAssetPaths,
  yearlyVariantAssetPaths,
  DEFAULT_MONTHLY_VARIANT,
  DEFAULT_YEARLY_VARIANT,
  resolveHoliday,
  resolveHolidayYear,
  resolveMonthYear,
  resolvePlanningYear,
  resolveFeaturedMonth,
  sundayWeekRangeLabel,
  sundayWeekStart,
  schoolYearsShown,
  schoolYearMonthSpecs,
  monthHref,
  schoolYearOverviewAssetPaths,
  blankYearlyAssetPaths,
  schoolYearSpanLabel,
  holidayDefBySlug,
  getHolidayEditorial,
  ruleHowCalculated,
  type HolidayLocale,
  type SeoMeta,
  type UrlEntry,
  SITE_ORIGIN,
  absUrl,
  cdnUrl,
} from "@freshcalendars/engine";
import {
  ADS,
  ADSENSE_CLIENT,
  ADSENSE_JS,
  CSS,
  FONTS_CSS,
  FONT_PRELOAD,
  GA_JS,
  GA_ORIGINS,
  NAV_JS,
  PV_JS,
  NEWS_LAUNCHED,
  NEWS_SITEMAPS,
  adBand,
  adUnit,
  esc,
  siteFooterHtml,
  siteHeaderHtml,
  pageWorkspaceHtml,
  iconHtml,
  THEME_BOOT_HTML,
  NOT_FOUND_JS,
  SOCIAL_PROFILES,
} from "@freshcalendars/site-chrome";
import { brandHeadLinks, writeBrandIcons } from "./brandIcons.js";
import { TOOLS_JS, countdownPath, hasCountdown, toolPages } from "./toolPages.js";
import { holidayGuidesHtml, homeNewsHtml, newsStripHtml } from "./newsLinks.js";
import { shopBoxHtml } from "./shopLinks.js";
import { DIST_SITE, PHOTOSWIPE_PATH, ROOT } from "./paths.js";
import { yearSearchImage, STUDIO_STYLES, studioAssets } from "./studio.js";
import { displayPreview2xUrl, displayPreviewUrl } from "./previews.js";
import { datedPages, datedIndexNav, designCards, monthHref, monthRowsNote, monthTable, monthWeekdaysHtml, monthWeeksHtml, monthWorkHtml, monthYearsNote, monthYearPath, sheetSearchImages, yearHref } from "./datedPages.js";
import { classroomGuideBody, fiscalGuideBody, mondayGuideBody, printGuideExtra } from "./guideCopy.js";
import { homeConceptHero, homeCalendarShelf, calendarStudio, calendarLibrary } from "./conceptPages.js";

/** Pinterest checks this tag to keep freshcalendars.com claimed by our account; the shop carries the same one. */
const PINTEREST_VERIFY = `<meta name="p:domain_verify" content="0ed69b5beab382d9c048d28b5bdf89b9" />`;

/**
 * Measurement on every calendar page and the 404 page: the same Google Analytics 4, Clarity and
 * first-party beacon snippets as /news/, in the nav inline script (no extra script tag). They load
 * after window load or on leaving the page, so they cost no rendering time.
 * FC_GA=0 or FC_PV=0 at build time turns one off.
 */
const MEASURE_JS = (process.env.FC_GA !== "0" ? GA_JS : "") + (process.env.FC_PV !== "0" ? PV_JS : "");
const MEASURE_HINTS = process.env.FC_GA !== "0" ? GA_ORIGINS.map((href) => `<link rel="dns-prefetch" href="${href}">`).join("\n") : "";

/**
 * Type label on the holiday lists. The engine's "federal" means the country's official days off,
 * which the UK calls bank holidays and Canada statutory holidays; "movable" is a date rule, not a
 * type a reader filters by, so it reads as an observance.
 */
const holidayKindKey = (kind: string) => (kind === "movable" ? "observance" : kind);
function holidayKindLabel(kind: string, locale: string): string {
  if (kind === "federal") return locale === "uk" ? "Bank holiday" : locale === "ca" ? "Statutory" : "Federal";
  if (kind === "observance" || kind === "movable") return "Observance";
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

function imgTag(opts: {
  src: string;
  alt: string;
  title?: string;
  width?: number;
  height?: number;
  loading?: "lazy" | "eager";
  fetchpriority?: "high" | "low" | "auto";
  lightbox?: boolean;
  /** Use full-res for lightbox; show WebP preview in-page when available */
  preview?: boolean;
  /** Wrap in <a href> (defaults to full PNG when lightbox). Fresh legacy pattern. */
  href?: string | false;
}): string {
  const title = opts.title ?? opts.alt;
  const fullSrc = opts.src;
  const usePreview = opts.preview !== false && /\/calendar\.png(\?|$)/.test(fullSrc);
  const displaySrc = usePreview ? displayPreviewUrl(fullSrc) : fullSrc;
  const display2x = usePreview ? displayPreview2xUrl(fullSrc) : "";
  const loading = opts.loading ? ` loading="${opts.loading}"` : "";
  const fp = opts.fetchpriority ? ` fetchpriority="${opts.fetchpriority}"` : "";
  const decoding = opts.fetchpriority === "high" ? ` decoding="sync"` : ` decoding="async"`;
  const w = usePreview ? 540 : opts.width;
  const h = usePreview ? 697 : opts.height;
  const wh = w && h ? ` width="${w}" height="${h}"` : "";
  // Only the LCP candidate gets a 2x srcset; other previews stay 540w so they don't contend.
  const srcset =
    usePreview && opts.fetchpriority === "high"
      ? ` srcset="${esc(displaySrc)} 540w, ${esc(display2x)} 1080w" sizes="(max-width:960px) 92vw, 540px"`
      : "";
  const low = usePreview && opts.fetchpriority !== "high" ? ` fetchpriority="low"` : "";
  const img = `<img src="${esc(displaySrc)}" alt="${esc(opts.alt)}" title="${esc(title)}"${wh}${srcset}${loading}${fp || low}${decoding} />`;
  const linkHref =
    opts.href === false ? undefined : opts.href ?? (opts.lightbox ? fullSrc : undefined);
  if (!linkHref) return img;
  // The zoom viewer (PhotoSwipe) needs the full PNG's pixel size before it loads; without it the
  // page falls back to the plain dialog.
  const lbSize = opts.width && opts.height ? ` data-lightbox-w="${opts.width}" data-lightbox-h="${opts.height}"` : "";
  const lbAttrs = opts.lightbox
    ? ` class="zoomable img-link" data-lightbox-src="${esc(fullSrc)}" data-lightbox-alt="${esc(opts.alt)}"${lbSize}`
    : ` class="img-link"`;
  return `<a href="${esc(linkHref)}" title="${esc(title)}"${lbAttrs}>${img}</a>`;
}

function downloadBtn(
  href: string,
  label: string,
  title: string,
  variant: "primary" | "ghost" = "primary",
  size: "" | "sm" = "",
): string {
  const cls = `btn btn-${variant}${size ? ` btn-${size}` : ""}`;
  return `<a class="${cls}" href="${esc(href)}" title="${esc(title)}" download>${esc(label)}</a>`;
}

function familyClass(family: SeoMeta["calendar"]["family"]): string {
  if (family === "home") return "family-home";
  if (family === "yearly") return "family-yearly";
  if (family === "monthly") return "family-monthly";
  if (family === "blank") return "family-blank";
  if (family === "guide") return "family-blank";
  if (family === "holidays" || family === "holiday" || family === "easter") return "family-default";
  return "family-default";
}

function metaTags(meta: SeoMeta, opts: { howTo?: boolean } = {}): string {
  const og = meta.openGraph.images[0]!;
  // No FAQPage node: the FAQ is visible text only, the same rule /news/ follows (CLAUDE.md).
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: meta.breadcrumbs.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: b.name,
      item: b.url,
    })),
  };
  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    // Same @ids as /news/ (apps/news/src/lib/seo.ts) so both sections describe one publisher.
    "@id": "https://freshcalendars.com/#website",
    name: "Fresh Calendars",
    url: "https://freshcalendars.com/",
    publisher: {
      "@type": "Organization",
      "@id": "https://freshcalendars.com/#organization",
      name: "Fresh Calendars",
      legalName: "Fresh Calendars, Inc.",
      email: "info@freshcalendars.com",
      url: "https://freshcalendars.com/",
      address: {
        "@type": "PostalAddress",
        streetAddress: "295 NW Lost Springs Terrace",
        addressLocality: "Portland",
        addressRegion: "OR",
        postalCode: "97229",
        addressCountry: "US",
      },
      logo: {
        "@type": "ImageObject",
        "@id": "https://freshcalendars.com/#logo",
        url: "https://freshcalendars.com/icons/icon-512.png",
        width: 512,
        height: 512,
      },
      // The same contact and policy pages the /news/ Organization node names (apps/news/src/lib/seo.ts),
      // so both halves of the site describe one publisher.
      contactPoint: { "@type": "ContactPoint", contactType: "editorial", email: "info@freshcalendars.com", url: "https://freshcalendars.com/page/contact/", availableLanguage: "en" },
      sameAs: SOCIAL_PROFILES.map(([, url]) => url),
      publishingPrinciples: "https://freshcalendars.com/news/editorial-policy/",
      correctionsPolicy: "https://freshcalendars.com/news/corrections-policy/",
      masthead: "https://freshcalendars.com/news/masthead/",
      ownershipFundingInfo: "https://freshcalendars.com/news/about/#who-publishes-fresh-calendars-news",
    },
    // No SearchAction: the site has no search page for it to point at.
  };
  // Google's image license data: the terms the printables are free under, and where to ask for more.
  const imageRights = {
    license: absUrl("/page/terms-of-use/"),
    acquireLicensePage: absUrl("/page/contact/"),
    creditText: "Fresh Calendars",
    creator: { "@type": "Organization", "@id": "https://freshcalendars.com/#organization", name: "Fresh Calendars", url: "https://freshcalendars.com/" },
    copyrightNotice: "Fresh Calendars, Inc.",
  };
  // Month and year pages describe the pictures their design cards show (datedPages.ts
  // sheetSearchImages); a page with an empty list has no calendar picture of its own to offer.
  const imageLd = meta.searchImages
    ? meta.searchImages.map((img) => ({
        "@context": "https://schema.org",
        "@type": "ImageObject",
        contentUrl: img.url,
        url: img.url,
        name: img.name,
        description: img.description,
        width: img.width,
        height: img.height,
        encodingFormat: "image/webp",
        ...imageRights,
      }))
    : [{
        "@context": "https://schema.org",
        "@type": "ImageObject",
        contentUrl: meta.download.png,
        url: meta.download.png,
        name: meta.imageAlts[meta.download.png] ?? meta.title,
        description: meta.description,
        width: 1100,
        height: 1420,
        ...imageRights,
      }];
  const howToLd = opts.howTo
    ? {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: "How to print a calendar",
        description: meta.description,
        step: [
          { "@type": "HowToStep", name: "Pick the right file", text: "Use PDF for desktop print dialogs; PNG for preview apps." },
          { "@type": "HowToStep", name: "Choose paper", text: "US Letter is default; A4 with fit-to-printable-area also works." },
          { "@type": "HowToStep", name: "Set margins", text: "Prefer fit to printable area if edges clip; disable headers/footers." },
          { "@type": "HowToStep", name: "Save ink", text: "Classic B&W plus grayscale/draft mode for classroom stacks." },
          { "@type": "HowToStep", name: "Print", text: "Confirm orientation and print a test page before a full stack." },
        ],
      }
    : null;
  const alternates = meta.hreflang?.length ? meta.hreflang : [{ lang: "en", href: meta.canonical }];
  // Regional holiday twins carry their own x-default; everything else defaults to itself.
  const withDefault = alternates.some((h) => h.lang === "x-default")
    ? alternates
    : [...alternates, { lang: "x-default", href: meta.canonical }];
  const hreflang = withDefault
    .map((h) => `<link rel="alternate" hreflang="${esc(h.lang)}" href="${esc(h.href)}" />`)
    .join("\n");
  return `
<meta name="description" content="${esc(meta.description)}" />
<meta name="robots" content="${esc(meta.robots)}" />
<meta name="author" content="${esc(meta.author)}" />
<meta name="theme-color" content="${esc(meta.themeColor)}" />
${PINTEREST_VERIFY}
${meta.keywords?.length ? `<meta name="keywords" content="${esc(meta.keywords.join(", "))}" />` : ""}
<link rel="canonical" href="${esc(meta.canonical)}" />
${hreflang}
<link rel="alternate" type="application/rss+xml" title="Fresh Calendars RSS" href="/feed.xml" />
<meta property="og:type" content="${esc(meta.openGraph.type)}" />
<meta property="og:site_name" content="${esc(meta.openGraph.siteName)}" />
<meta property="og:title" content="${esc(meta.openGraph.title)}" />
<meta property="og:description" content="${esc(meta.openGraph.description)}" />
<meta property="og:url" content="${esc(meta.openGraph.url)}" />
<meta property="og:locale" content="${esc(meta.openGraph.locale)}" />
<meta property="og:image" content="${esc(og.url)}" />
<meta property="og:image:width" content="${og.width}" />
<meta property="og:image:height" content="${og.height}" />
<meta property="og:image:alt" content="${esc(og.alt)}" />
<meta name="twitter:card" content="${esc(meta.twitter.card)}" />
<meta name="twitter:title" content="${esc(meta.twitter.title)}" />
<meta name="twitter:description" content="${esc(meta.twitter.description)}" />
<meta name="twitter:image" content="${esc(meta.twitter.image)}" />
<script type="application/ld+json">${JSON.stringify(websiteLd)}</script>
<script type="application/ld+json">${JSON.stringify(breadcrumbLd)}</script>
${imageLd.length ? `<script type="application/ld+json">${JSON.stringify(imageLd)}</script>` : ""}
${howToLd ? `<script type="application/ld+json">${JSON.stringify(howToLd)}</script>` : ""}
${(meta.extraLd ?? []).map((ld) => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`).join("\n")}
`;
}

/** Live “Today” card — SSG HTML is only a fallback; visitor local date wins. */
/**
 * "In 23 days" next to a holiday date (when-is answer box and the holiday lists), computed in the
 * reader's browser against today's date in New York, because the calendar pages are baked once a
 * day. On the lists, past rows dim and the next holiday is highlighted.
 */
const DAYS_UNTIL_JS = `
(function(){
  var els=document.querySelectorAll('[data-days-until]'); if(!els.length) return;
  var today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date());
  function diff(a,b){return Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/864e5);}
  var next=false;
  els.forEach(function(el){
    var n=diff(el.getAttribute('data-days-until'),today), row=el.closest('[data-holiday-row]');
    if(n<0){ if(row){row.classList.add('is-past'); el.textContent='passed'; el.hidden=false;} return; }
    var w=Math.floor(n/7), d=n%7;
    el.textContent=n===0?'Today':n===1?'Tomorrow':'In '+n+' days'+(n>=14&&!row?' ('+w+' weeks'+(d?', '+d+(d===1?' day':' days'):'')+')':'');
    el.hidden=false;
    if(row&&!next){row.classList.add('is-next'); next=true;}
  });
})();
`;

const TODAY_JS = `
(function(){
  var card=document.querySelector('.today-card');
  if(!card) return;
  var dateEl=card.querySelector('[data-today-date]');
  var metaEl=card.querySelector('[data-today-meta]');
  var monthLink=card.querySelector('[data-today-month]');
  if(!dateEl||!metaEl) return;
  var months=['january','february','march','april','may','june','july','august','september','october','november','december'];
  var now=new Date();
  var start=new Date(now.getFullYear(),0,0);
  var doy=Math.floor((now-start)/86400000);
  var t=new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));
  t.setUTCDate(t.getUTCDate()+4-(t.getUTCDay()||7));
  var yearStart=new Date(Date.UTC(t.getUTCFullYear(),0,1));
  var week=Math.ceil((((t-yearStart)/86400000)+1)/7);
  dateEl.textContent=now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  metaEl.textContent='Week '+week+', day '+doy+' of '+now.getFullYear();
  if(monthLink){
    var slug=months[now.getMonth()];
    monthLink.href='/'+slug+'-calendars.html';
    monthLink.title="This month's printable calendar";
  }
})();
`;

const LIGHTBOX_JS = `
(function(){
  var box=document.getElementById('lightbox');
  if(!box) return;
  var img=box.querySelector('img');
  var closeBtn=box.querySelector('.lightbox-close');
  var previousFocus=null, previousOverflow='';
  function open(src,alt){
    previousFocus=document.activeElement; previousOverflow=document.documentElement.style.overflow;
    img.src=src; img.alt=alt||'Enlarged calendar preview'; img.title=alt||'Enlarged calendar preview';
    box.classList.add('is-open'); box.setAttribute('aria-hidden','false');
    document.documentElement.style.overflow='hidden';
    if(!box.open) box.showModal();
    if(closeBtn) closeBtn.focus();
  }
  function close(){
    if(!box.open) return;
    box.close();
    box.classList.remove('is-open'); box.setAttribute('aria-hidden','true');
    img.removeAttribute('src'); document.documentElement.style.overflow=previousOverflow;
    if(previousFocus&&previousFocus.isConnected) previousFocus.focus({preventScroll:true});
  }
  function lbSrc(z){
    if(z.getAttribute('data-lightbox-src')) return z.getAttribute('data-lightbox-src');
    if(z.tagName==='IMG') return z.getAttribute('src');
    var child=z.querySelector('img');
    return child?child.getAttribute('src'):z.getAttribute('href')||'';
  }
  function lbAlt(z){
    if(z.getAttribute('data-lightbox-alt')) return z.getAttribute('data-lightbox-alt');
    if(z.getAttribute('title')) return z.getAttribute('title');
    if(z.tagName==='IMG') return z.getAttribute('alt')||'';
    var child=z.querySelector('img');
    return child?(child.getAttribute('alt')||''):'';
  }
  /* Zoom viewer: PhotoSwipe (pinch and double-tap zoom, pan, swipe through every preview on the
     page), loaded on the first open. The plain dialog above stays as the fallback when a preview
     has no pixel size or the library cannot load. */
  var PSWP='${PHOTOSWIPE_PATH}', viewer=null, styled=false;
  function loadViewer(){
    if(!viewer) viewer=Promise.all([import(PSWP+'photoswipe-lightbox.esm.min.js'),import(PSWP+'photoswipe.esm.min.js')]).then(function(m){
      if(!styled){styled=true;var l=document.createElement('link');l.rel='stylesheet';l.href=PSWP+'photoswipe.css';document.head.append(l);}
      return {Lightbox:m[0].default,Core:m[1].default};
    }).catch(function(){viewer=null;return null;});
    return viewer;
  }
  function slides(){
    var seen={}, out=[];
    document.querySelectorAll('.zoomable[data-lightbox-src]').forEach(function(z){
      var src=z.getAttribute('data-lightbox-src'), w=+z.getAttribute('data-lightbox-w'), h=+z.getAttribute('data-lightbox-h');
      if(seen[src]||!w||!h) return; seen[src]=1;
      var thumb=z.querySelector('img');
      out.push({src:src,w:w,h:h,alt:lbAlt(z),msrc:thumb?thumb.currentSrc||thumb.src:undefined,element:z});
    });
    return out;
  }
  function openViewer(z){
    var list=slides(), src=z.getAttribute('data-lightbox-src'), index=-1;
    list.forEach(function(s,i){if(s.src===src) index=i;});
    if(index<0) return Promise.resolve(false);
    return loadViewer().then(function(lib){
      if(!lib) return false;
      var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
      var lb=new lib.Lightbox({dataSource:list,pswpModule:lib.Core,bgOpacity:.94,
        showHideAnimationType:reduce?'none':'zoom',
        /* 1 = the PNG's own pixels: on a phone that is about 3x the fitted size, enough to read every date. */
        secondaryZoomLevel:1,maxZoomLevel:2,
        paddingFn:function(v){return v.x<700?{top:52,bottom:56,left:0,right:0}:{top:56,bottom:64,left:56,right:56};},
        closeTitle:'Close preview',zoomTitle:'Zoom',arrowPrevTitle:'Previous design',arrowNextTitle:'Next design'});
      lb.on('uiRegister',function(){
        lb.pswp.ui.registerElement({name:'fc-caption',order:9,isButton:false,appendTo:'root',onInit:function(el,pswp){
          el.className='pswp-fc-caption';
          function set(){var a=(pswp.currSlide&&pswp.currSlide.data.alt)||'';el.textContent=a;el.hidden=!a;}
          pswp.on('change',set);set();
        }});
      });
      lb.init();lb.loadAndOpen(index);
      return true;
    });
  }
  function show(z){
    openViewer(z).then(function(ok){if(!ok) open(lbSrc(z), lbAlt(z));});
  }
  document.addEventListener('click',function(e){
    var t=e.target;
    if(!(t instanceof Element)) return;
    var z=t.closest('.zoomable');
    if(z){ e.preventDefault(); show(z); }
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape') close();
    if((e.key==='Enter'||e.key===' ') && document.activeElement && document.activeElement.classList.contains('zoomable')){
      e.preventDefault();
      show(document.activeElement);
    }
  });
  box.addEventListener('keydown',function(e){if(e.key==='Tab'&&closeBtn){e.preventDefault();closeBtn.focus();}});
  box.addEventListener('cancel',function(e){ e.preventDefault(); close(); });
  box.addEventListener('click',function(e){ if(e.target===box) close(); });
  if(closeBtn) closeBtn.addEventListener('click',function(e){ e.stopPropagation(); close(); });
})();
`;

/** Public Turnstile site key for the contact form (widget freshcalendars-contact; the Worker holds the secret). */
const TURNSTILE_SITEKEY = "0x4AAAAAAFtx6GTYQys8c2g_";

const CONTACT_JS = `
(function(){
  var form=document.getElementById('contact-form');
  if(!form) return;
  var msg=document.getElementById('contact-msg');
  var sending=false, submit=form.querySelector('button[type="submit"]');
  form.addEventListener('submit',async function(e){
    e.preventDefault();
    if(sending) return;
    sending=true;
    form.setAttribute('aria-busy','true');
    if(submit) submit.disabled=true;
    if(msg){ msg.textContent='Sending'; msg.className='form-msg'; }
    try{
      var res=await fetch('/api/contact',{method:'POST',body:new FormData(form),headers:{'Accept':'application/json'}});
      var data=await res.json().catch(function(){return {};});
      if(!res.ok||!data.ok){ throw new Error(data.error||'Could not send message.'); }
      form.reset();
      if(msg){ msg.textContent='Thanks, your message was sent.'; msg.className='form-msg ok'; }
    }catch(err){
      if(msg){ msg.textContent=err&&err.message?err.message:'Could not send message.'; msg.className='form-msg err'; }
    }finally{
      sending=false;
      if(window.turnstile) window.turnstile.reset();
      form.removeAttribute('aria-busy');
      if(submit) submit.disabled=false;
    }
  });
})();
`;

/**
 * Prefetch the calendar page a reader is about to open (hover or touch start), like /news/ does.
 * Browsers without speculation rules ignore the block. Not for /news/ (it has its own rule),
 * files, or URLs with a query (the calendar studio keeps state there).
 */
const CALENDAR_SPECULATION = JSON.stringify({
  prefetch: [{
    where: { and: [{ href_matches: "/*" }, { not: { href_matches: "/news/*" } }, { not: { href_matches: "/assets/*" } }, { not: { href_matches: "/*\\?*" } }, { not: { href_matches: "/*.pdf" } }, { not: { href_matches: "/*.png" } }] },
    eagerness: "moderate",
  }],
});

function layout(
  meta: SeoMeta,
  body: string,
  opts: { preloadImage?: string; ads?: boolean; howTo?: boolean; today?: Date } = {},
): string {
  const adsEnabled = opts.ads !== false;
  const today = opts.today ?? new Date();
  const designFamily = body.includes("data-studio>") ? "calendar-detail" : body.includes("data-library ") ? "calendar-library" : /^(calendar-tools$|tool-|days-until|month-\d|year-\d)/.test(meta.pageId) ? "tools" : meta.calendar.family === "home" ? "home" : meta.pageId === "legal-contact" ? "contact" : ["legal-school-holidays", "legal-daylight-savings"].includes(meta.pageId) ? "guide" : meta.calendar.family === "legal" ? "policy" : meta.calendar.family === "holidays" ? "holiday-list" : ["holiday", "easter"].includes(meta.calendar.family) ? "holiday-date" : "guide";
  const pageBody = pageWorkspaceHtml(body, meta.breadcrumbs, new URL(meta.canonical).pathname, today, designFamily);
  // Match <img srcset/sizes> so the browser preloads only the chosen density (not both 1x+2x).
  // Preload LCP preview on small screens only; desktop keeps the image below the fold (text LCP).
  // Studio pages show their own preview (srcset WebP, fetchpriority=high on the <img>); preloading the
  // older calendar-preview.webp there only fetched a file nobody sees, at high priority, beside the LCP.
  const preloadImg = opts.preloadImage && designFamily !== "calendar-detail"
    ? `<link rel="preload" as="image" media="(max-width:960px)" imagesrcset="${esc(opts.preloadImage)} 540w, ${esc(opts.preloadImage.replace(/calendar-preview\.webp/, "calendar-preview-2x.webp"))} 1080w" imagesizes="92vw" fetchpriority="high" />`
    : "";
  return `<!doctype html>
<html lang="en" class="${familyClass(meta.calendar.family)}" data-design-version="concept-v3" data-design-layout="${designFamily}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
${THEME_BOOT_HTML}
<title>${esc(meta.title)}</title>
${brandHeadLinks()}
<meta name="google-adsense-account" content="${ADSENSE_CLIENT}" />
<link rel="preconnect" href="https://cdn.freshcalendars.com" crossorigin />
${adsEnabled ? `<link rel="dns-prefetch" href="https://pagead2.googlesyndication.com" />` : ""}
${FONT_PRELOAD}
${preloadImg}
${metaTags(meta, { howTo: opts.howTo })}
${MEASURE_HINTS}
<script type="speculationrules">${CALENDAR_SPECULATION}</script>
<style>${FONTS_CSS}${CSS}</style>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
${siteHeaderHtml(today, { news: NEWS_LAUNCHED })}
<main id="main">
${pageBody}
${volatile(newsStripHtml(new URL(meta.canonical).pathname))}
</main>
${siteFooterHtml(today, { news: NEWS_LAUNCHED })}
<dialog id="lightbox" class="lightbox" aria-hidden="true" aria-label="Enlarged calendar preview">
  <button type="button" class="lightbox-close" aria-label="Close preview">Close</button>
  <img alt="Enlarged calendar preview" title="Enlarged calendar preview" />
</dialog>
<script>${NAV_JS}${MEASURE_JS}</script>
<script>${TODAY_JS}${DAYS_UNTIL_JS}</script>
<script>${LIGHTBOX_JS}</script>
${meta.calendar.family === "legal" && meta.pageId === "legal-contact" ? `<script>${CONTACT_JS}</script>` : ""}
${adsEnabled ? `<script>${ADSENSE_JS}</script>` : ""}
</body>
</html>`;
}

/** Month chips in a 3×4 grid: the page's month is filled, the visitor's current month carries a dot. */
function monthChips(currentSlug?: string, today: Date = new Date()): string {
  const nowSlug = MONTH_SLUGS[today.getMonth()];
  return MONTH_SLUGS.map((m) => {
    const label = `${m[0]!.toUpperCase()}${m.slice(1)}`;
    const cls = [currentSlug === m ? "is-current" : "", nowSlug === m ? "is-now" : ""].filter(Boolean).join(" ");
    const aria = currentSlug === m ? ' aria-current="page"' : "";
    // Three-letter labels keep the 3×4 grid on one line per chip in a 240px column; the
    // accessible name and tooltip carry the full month.
    const title = nowSlug === m ? `${label} (this month)` : `${label} calendar`;
    return `<a${cls ? ` class="${cls}"` : ""} href="/${m}-calendars.html"${aria} title="${title}" aria-label="${title}">${label.slice(0, 3)}</a>`;
  }).join("");
}

function isoWeekNumber(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
}

function todaySidebarCard(today: Date = new Date()): string {
  const fmt = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const m = today.getMonth() + 1;
  const slug = monthNumberToSlug(m);
  // Static fallback = last gen/deploy date; TODAY_JS overwrites with the visitor’s local “today”.
  return `
<div class="side-card today-card">
  <h3>Today</h3>
  <strong data-today-date>${esc(fmt)}</strong>
  <p data-today-meta style="margin:0;color:var(--muted)">Week ${isoWeekNumber(today)}, day ${dayOfYear(today)} of ${today.getFullYear()}</p>
  <div class="side-links" style="margin-top:.65rem">
    <a data-today-month href="/${slug}-calendars.html" title="This month’s printable calendar">This month’s calendar</a>
    <a href="/printable-weekly-calendar.html" title="Printable weekly calendar">This week planner</a>
  </div>
</div>`;
}

type SideLink = { href: string; label: string; title?: string };

/**
 * Right-hand column of the calendar pages, page-first: a focus card about this page (a countdown,
 * the month's holidays, the next holiday; the Today card when a page has none), the month grid,
 * up to six links chosen for the page, then the full link list folded under "More links" so
 * every page still links the whole site. The download card goes last and is the only sticky
 * part: the column is taller than the window, so a sticky column hid its own bottom.
 */
function sidebar(opts: {
  title?: string;
  currentSlug?: string;
  year?: number | null;
  /** @deprecated previous/next month now sits above the calendar (monthPager) */
  month?: number | null;
  downloads?: { png: string; pdf: string };
  downloadTitles?: { png: string; pdf: string };
  extra?: string;
  /** Default true — omit on legal/contact pages */
  ads?: boolean;
  today?: Date;
  /** Page-specific card in place of the Today card. Wrap time-dependent content in volatile(). */
  focus?: string;
  /** Up to six links for this page; the rest of the site's links fold under "More links". */
  links?: SideLink[];
  linksTitle?: string;
}): string {
  const today = opts.today ?? new Date();
  const y = opts.year ?? today.getFullYear();
  const planningY = resolvePlanningYear(today);
  const nextPlanningY = planningY + 1;
  const all: SideLink[] = [
    { href: "/printable-calendars.html", label: `${planningY} yearly calendar`, title: `${planningY} printable yearly calendar` },
    { href: "/printable-yearly-calendar.html", label: `${nextPlanningY} yearly calendar`, title: `${nextPlanningY} printable yearly calendar` },
    { href: "/printable-weekly-calendar.html", label: "Weekly calendar", title: "Printable weekly calendar" },
    { href: "/printable-school-calendar.html", label: "School year", title: "Printable school year calendar" },
    { href: "/page/school-holidays/", label: "School holidays", title: "School holiday planning" },
    { href: "/blank-calendars.html", label: "Blank calendar", title: "Printable blank calendar" },
    { href: "/printable-blank-yearly-calendar.html", label: "Blank yearly", title: "Printable blank yearly calendar" },
    { href: "/printable-monday-start-calendar.html", label: "Monday start", title: "Monday-start calendars" },
    { href: "/holidays/", label: `${planningY} US holidays`, title: `${planningY} US holidays list` },
    { href: "/uk-holidays/", label: "UK holidays", title: `${planningY} UK holidays` },
    { href: "/canada-holidays/", label: "Canada holidays", title: `${planningY} Canada holidays` },
    { href: "/print-guide.html", label: "Print guide", title: "How to print a calendar" },
    { href: "/guides/classroom-printable-calendars.html", label: "Classroom guide", title: "Classroom printable calendars guide" },
    { href: "/guides/monday-start-calendar.html", label: "Monday vs Sunday start", title: "Monday-start vs Sunday-start calendars" },
    { href: "/guides/fiscal-year-calendar.html", label: "Fiscal year guide", title: "Fiscal year vs calendar year printables" },
    { href: "/page/daylight-savings/", label: "Daylight saving time", title: "US daylight saving time dates" },
    { href: "/when-is/thanksgiving/", label: "Thanksgiving", title: `When is Thanksgiving ${y}?` },
    { href: "/when-is/easter/", label: "Easter", title: `When is Easter ${y}?` },
  ];
  const picked = (opts.links ?? [all[0]!, all[2]!, all[3]!, all[5]!, all[8]!, all[11]!]).slice(0, 6);
  const pickedHrefs = new Set(picked.map((l) => l.href));
  const rest = all.filter((l) => !pickedHrefs.has(l.href));
  const linkHtml = (l: SideLink) => `<a href="${l.href}"${l.title ? ` title="${esc(l.title)}"` : ""}>${esc(l.label)}</a>`;
  const dl = opts.downloads
    ? `<div class="cta" style="margin:0">
  ${downloadBtn(opts.downloads.pdf, "PDF", opts.downloadTitles?.pdf ?? `Download PDF | Fresh Calendars`, "primary", "sm")}
  ${downloadBtn(opts.downloads.png, "PNG", opts.downloadTitles?.png ?? `Download PNG | Fresh Calendars`, "ghost", "sm")}
</div>`
    : "";
  return `
<aside class="sidebar" aria-label="Calendar navigation">
  ${opts.focus ?? volatile(todaySidebarCard(today))}
  <div class="side-card">
    <h2>${esc(opts.title ?? "Browse months")}</h2>
    <div class="month-chips">${monthChips(opts.currentSlug, today)}</div>
  </div>
  <div class="side-card">
    <h3>${esc(opts.linksTitle ?? (opts.links ? "Related calendars" : "Popular printables"))}</h3>
    <div class="side-links">
      ${picked.map(linkHtml).join("\n      ")}
    </div>
    <details class="side-more"><summary>More links</summary><div class="side-links">
      ${rest.map(linkHtml).join("\n      ")}
    </div></details>
  </div>
  ${opts.extra ? `<div class="side-card">${opts.extra}</div>` : ""}
  ${opts.ads === false ? "" : `<div class="side-card ad-side">${adUnit(ADS.sidebar, "FreshCalendars_Sidebar", "sidebar")}</div>`}
  ${
    dl
      ? `<div class="side-card side-dl"><h3>Download</h3><p>Print-ready PDF and PNG.</p>${dl}</div>`
      : ""
  }
</aside>`;
}

/** Previous and next month above the calendar, where a reader looks for them. */
function monthPager(m: number): string {
  const prev = m === 1 ? 12 : m - 1;
  const next = m === 12 ? 1 : m + 1;
  return `<nav class="month-pager" aria-label="Other months">
  <a href="/${monthNumberToSlug(prev)}-calendars.html" rel="prev">« ${monthNumberToName(prev)}</a>
  <a href="/${monthNumberToSlug(next)}-calendars.html" rel="next">${monthNumberToName(next)} »</a>
</nav>`;
}

/** A focus card: heading, a big answer, an optional countdown and a few lines. */
function focusCard(o: { heading: string; big: string; countdownIso?: string; body?: string }): string {
  return `<div class="side-card focus-card">
  <h3>${esc(o.heading)}</h3>
  <strong>${esc(o.big)}</strong>
  ${o.countdownIso ? `<p class="focus-count" data-days-until="${o.countdownIso}" hidden></p>` : ""}
  ${o.body ?? ""}
</div>`;
}

function withSidebar(mainHtml: string, sideHtml: string): string {
  return `
<div class="wrap content-shell">
  <div class="layout">
    <div class="main">${mainHtml}</div>
    ${sideHtml}
  </div>
</div>`;
}

/**
 * The page's top ad, as a labeled 300x250 inside the download panel: under the title, above the
 * options and Download (owner's decision, Jan. 1, 2027). The old band under the panel sat 14-30% down
 * the page, where 78% of January readers never scrolled (Clarity, December 2026). The option rows stay
 * between the ad and the Download button, so a tap meant for one never lands on the other (AdSense
 * placement policy: ads away from download links).
 */
function studioWithAd(studio: string, slot: string, label: string): string {
  const at = studio.indexOf('<div class="studio-field"');
  if (at < 0) throw new Error("studioWithAd: the download panel has no options");
  return studio.slice(0, at) + adUnit(slot, label, "square") + studio.slice(at);
}

function downloadHero(meta: SeoMeta, _visualSrc: string, _eyebrow: string, lead: string): string {
  return calendarStudio(meta, lead);
}

function variantGallery(
  meta: SeoMeta,
  opts: { heading?: string; lead?: string; yearPosters?: number } = {},
): string {
  if (!meta.variants?.length) return "";
  const items = meta.variants
    .map((v) => {
      const alt = meta.imageAlts[v.png] ?? `${meta.title}, ${v.label}`;
      const landscape = v.id.includes("landscape");
      // Year posters show their search image (studio.ts yearSearchImage); the zoom viewer and the
      // downloads keep the print PNG.
      const poster = opts.yearPosters ? yearSearchImage(opts.yearPosters, v.id) : null;
      const posterAlt = `${opts.yearPosters} yearly calendar, ${v.label}. ${v.description.replace(/\.$/, "")}`;
      return `
<article class="gallery-item" id="template-${esc(v.id)}">
  <div class="gallery-visual">
    ${poster
      ? `<a href="${esc(v.png)}" title="${esc(posterAlt)}" class="zoomable img-link" data-lightbox-src="${esc(v.png)}" data-lightbox-alt="${esc(posterAlt)}" data-lightbox-w="${landscape ? 1600 : 1100}" data-lightbox-h="${landscape ? 1236 : 1420}"><img src="${poster.full}" srcset="${poster.srcset}" sizes="(max-width:640px) 92vw, 220px" alt="${esc(posterAlt)}" title="${esc(posterAlt)}" width="${poster.width}" height="${poster.height}" loading="lazy" decoding="async" /></a>`
      : imgTag({
      src: v.png,
      alt,
      title: alt,
      width: landscape ? 1600 : 1100,
      height: landscape ? 1236 : 1420,
      loading: "lazy",
      lightbox: true,
    })}
  </div>
  <div class="gallery-copy">
    <h3>${esc(v.label)}</h3>
    <p>${esc(v.description)}</p>
    <div class="cta">
      ${downloadBtn(v.pdf, "PDF", v.pdfTitle, "primary", "sm")}
      ${downloadBtn(v.png, "PNG", v.pngTitle, "ghost", "sm")}
    </div>
  </div>
</article>`;
    })
    .join("");
  const heading = opts.heading ?? "Printable templates";
  const lead =
    opts.lead ??
    "Each design is its own layout. Select a preview to enlarge it, then download the PDF or PNG.";
  return `
<section class="section">
  <h2>${esc(heading)}</h2>
  <p class="lead" style="max-width:52ch;margin:0 0 1.5rem">${esc(lead)}</p>
  <div class="gallery">${items}</div>
</section>`;
}

/**
 * The same month one year on, as plain HTML: the year select reaches it only with JavaScript, and
 * searchers ask for "<month> <next year> calendar" long before the page itself moves to that year.
 */
function nextYearMonth(m: number, y: number): string {
  const ny = y + 1, name = monthNumberToName(m), slug = monthNumberToSlug(m);
  const f = studioAssets(ny, m), planner = studioAssets(ny, m, "notes-planner"), monday = studioAssets(ny, m, "scenic", "letter", "monday");
  const start = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date(ny, m - 1, 1).getDay()]!;
  const days = new Date(ny, m, 0).getDate();
  return `
<section class="section next-year-month">
  <h2>${name} ${ny} calendar</h2>
  <article class="ny-card">
    <div><a class="img-link" href="${monthYearPath(ny, m)}" title="${name} ${ny} printable calendar"><img src="${f.preview}" alt="${name} ${ny} printable calendar, Classic design, Sunday start" title="${name} ${ny} printable calendar, Classic design" width="540" height="697" loading="lazy" decoding="async"></a></div>
    <div>
      <h3>${name} ${ny} printable calendar</h3>
      <p>Planning a year ahead? ${name} ${ny} starts on a ${start} and has ${days} days. The same eight designs are ready for ${ny}.</p>
      <div class="cta">
        <a class="btn btn-primary btn-sm" href="${f.pdf}" download>${name} ${ny} PDF</a>
        <a class="btn btn-ghost btn-sm" href="${monday.pdf}" download>Monday start PDF</a>
        <a class="btn btn-ghost btn-sm" href="${planner.pdf}" download>Planner PDF</a>
        <a class="btn btn-ghost btn-sm" href="${monthYearPath(ny, m)}">All ${ny} designs</a>
      </div>
    </div>
  </article>
  <div class="du-chips ny-more">${[ny + 1, ny + 2, ny + 3].map((x) => (yearHref(x, new Date()) ? `<a href="${monthYearPath(x, m)}">${name} ${x}</a>` : "")).join("")}</div>
</section>`;
}

type PrintCard = { title: string; href: string; img: string; pdf: string; alt: string; landscape?: boolean };
const pv = (png: string) => png.replace(/calendar\.png$/, "calendar-preview.webp");

/**
 * A row of printables on pages that only talked about them (guides, holiday lists): each card shows
 * the sheet, opens its page and offers the PDF. Image search and readers both need the picture.
 */
function printRow(heading: string, cards: PrintCard[]): string {
  return `
<section class="print-row" aria-label="${esc(heading)}">
  <h2>${esc(heading)}</h2>
  <ul>${cards
    .map(
      (c) => `<li><a class="pr-thumb" href="${esc(c.href)}" title="${esc(c.title)}"><img src="${esc(c.img)}" alt="${esc(c.alt)}" title="${esc(c.alt)}" width="${c.landscape ? 540 : 360}" height="${c.landscape ? 371 : 466}" loading="lazy" decoding="async"></a><h3><a href="${esc(c.href)}">${esc(c.title)}</a></h3><a class="btn btn-ghost btn-sm" href="${esc(c.pdf)}" download>Download PDF</a></li>`,
    )
    .join("")}</ul>
</section>`;
}

function monthCard(y: number, m: number, style = "scenic", start: "sunday" | "monday" = "sunday"): PrintCard {
  const f = studioAssets(y, m, style, "letter", start), name = monthNumberToName(m);
  const label = STUDIO_STYLES.find((x) => x.id === style)?.label ?? "Classic";
  return { title: `${name} ${y} calendar${start === "monday" ? ", Monday start" : ""}`, href: `/${monthNumberToSlug(m)}-calendars.html`, img: f.preview, pdf: f.pdf, alt: `${name} ${y} printable calendar, ${label} design, ${start === "monday" ? "Monday" : "Sunday"} start` };
}
const yearCard = (y: number, id = "classic", label = "yearly"): PrintCard => ({ title: `${y} ${label} calendar`, href: y === resolvePlanningYear() ? "/printable-calendars.html" : "/printable-yearly-calendar.html", img: `/assets/${y}/yearly/${id}/calendar-preview.webp`, pdf: `/assets/${y}/yearly/${id}/calendar.pdf`, alt: `${y} printable ${label} calendar, twelve months on one page`, landscape: id.includes("landscape") });
const blankCard = (id: string, label: string): PrintCard => ({ title: `${label} blank calendar`, href: `/blank-calendars.html#template-${id}`, img: `/assets/blank/${id}/calendar-preview.webp`, pdf: `/assets/blank/${id}/calendar.pdf`, alt: `Blank printable monthly calendar, ${label.toLowerCase()} design`, landscape: id === "landscape" });
const weeklyCard = (id: string, label: string): PrintCard => ({ title: `${label} weekly planner`, href: `/printable-weekly-calendar.html#template-${id}`, img: `/assets/weekly/${id}/calendar-preview.webp`, pdf: `/assets/weekly/${id}/calendar.pdf`, alt: `Printable weekly planner, ${label.toLowerCase()} layout` });
function blankYearCard(): PrintCard {
  const o = blankYearlyAssetPaths();
  return { title: "Blank yearly calendar", href: "/printable-blank-yearly-calendar.html", img: pv(o.png), pdf: o.pdf, alt: "Blank printable yearly calendar, twelve empty months on one page" };
}
function schoolCard(today: Date): PrintCard {
  const o = schoolYearOverviewAssetPaths(schoolYearsShown(today)[0]!);
  return { title: `${o.span} school year calendar`, href: "/printable-school-calendar.html", img: pv(o.png), pdf: o.pdf, alt: `${o.span} school year calendar, August to July on one page` };
}

/**
 * The holiday's month as a real grid with the day marked, beside the printable sheet for that
 * month. The page answered "when" in words only; this shows where the day falls in its week.
 */
function holidayMonthBlock(h: { name: string; year: number; month: number; day: number }, others: { name: string; day: number }[], us = true): string {
  const name = monthNumberToName(h.month), grid = buildMonthGrid({ year: h.year, month: h.month });
  const other = new Map(others.filter((o) => o.day !== h.day).map((o) => [o.day, o.name]));
  const rows = grid.weeks
    .map((w) => `<tr>${w.map((c) => (!c ? "<td></td>" : c.day === h.day ? `<td class="is-day"><b title="${esc(h.name)}">${c.day}</b></td>` : other.has(c.day) ? `<td class="is-other"><span title="${esc(other.get(c.day)!)}">${c.day}</span></td>` : `<td>${c.day}</td>`)).join("")}</tr>`)
    .join("");
  // The holidays design marks US dates, so UK and Canada pages show the plain sheet.
  const card = monthCard(h.year, h.month, us ? "holidays" : "scenic");
  return `
<div class="holiday-month">
  <table class="hm-grid" aria-label="${name} ${h.year} calendar with ${esc(h.name)} marked">
    <caption>${name} ${h.year}</caption>
    <thead><tr>${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => `<th scope="col">${d}</th>`).join("")}</tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="hm-print">
    <a href="${card.href}" title="Printable ${name} ${h.year} calendar"><img src="${card.img}" alt="${us ? `${name} ${h.year} printable calendar with ${esc(h.name)} and US holidays marked` : `${name} ${h.year} printable calendar for ${esc(h.name)}`}" title="${name} ${h.year} printable calendar" width="360" height="466" loading="lazy" decoding="async"></a>
    <div><p><strong>Print ${name} ${h.year}</strong>${us ? " with holidays marked," : ""} on Letter or A4.</p><div class="cta"><a class="btn btn-primary btn-sm" href="${card.pdf}" download>Download PDF</a><a class="btn btn-ghost btn-sm" href="${card.href}">All 7 designs</a></div></div>
  </div>
</div>`;
}

function faqSection(meta: SeoMeta): string {
  if (!meta.faq.length) return "";
  return `
<section class="section faq">
  <h2>FAQ</h2>
  ${meta.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}
</section>`;
}

const VOLATILE_OPEN = "<!--fc:volatile-->";
const VOLATILE_CLOSE = "<!--/fc:volatile-->";

/**
 * Marks HTML that changes without the page's own content changing (the
 * "Today" card, news links), so sitemap lastmod can ignore it.
 */
function volatile(html: string): string {
  return html ? `${VOLATILE_OPEN}${html}${VOLATILE_CLOSE}` : "";
}

/** Published HTML (markers removed) plus a hash of everything outside the volatile blocks. */
export function splitVolatile(html: string): { html: string; contentHash: string } {
  const stable = html.split(VOLATILE_OPEN).map((part, i) => (i === 0 ? part : part.split(VOLATILE_CLOSE)[1] ?? "")).join("");
  return {
    html: html.split(VOLATILE_OPEN).join("").split(VOLATILE_CLOSE).join(""),
    contentHash: createHash("sha256").update(stable).digest("hex").slice(0, 16),
  };
}

/**
 * The original single-size printables (`assets/.../calendar.pdf`) are 11.46 × 14.79 in, not the US
 * Letter the pages promise, so "Actual size" printing crops them. Each has a Letter twin: monthly
 * designs in the studio set (studio.ts studioAssets), every other family as `calendar-letter.pdf`
 * beside it (studio.ts ensureOtherPaperAssets). Download links point at the twin. Data attributes
 * and the studio model keep the base name: the browser scripts derive the -letter/-a4 files from it.
 */
const LEGACY_MONTHLY_PDF = /\/assets\/(\d{4})\/monthly\/([a-z]+)\/([a-z-]+)\/calendar\.pdf$/;
const STUDIO_STYLE_IDS = new Set<string>(STUDIO_STYLES.map((s) => s.id));
export function letterPdfUrl(url: string): string {
  const m = LEGACY_MONTHLY_PDF.exec(url);
  if (m) {
    const [, year, month, design] = m;
    const style = design === "monday-start" ? "classic-bw" : design!;
    if (!STUDIO_STYLE_IDS.has(style)) return url;
    const start = design === "monday-start" ? "monday" : "sunday";
    return url.replace(LEGACY_MONTHLY_PDF, `/assets/studio/${year}/${month}/${style}/letter-${start}.pdf`);
  }
  return url.replace(/\/calendar\.pdf$/, "/calendar-letter.pdf");
}
function letterPdfLinks(html: string): string {
  return html.replace(/href="([^"]*\/assets\/[^"]*\/calendar\.pdf)"/g, (_, url: string) => `href="${letterPdfUrl(url)}"`);
}

export async function writeSitePage(filePath: string, html: string): Promise<void> {
  const full = path.join(DIST_SITE, filePath.replace(/^\//, ""));
  await fs.mkdir(path.dirname(full), { recursive: true });
  // Any page rendered with volatile markers (404, extras) ships without them.
  const page = html.includes(VOLATILE_OPEN) ? splitVolatile(html).html : html;
  await fs.writeFile(full, filePath.endsWith(".html") ? letterPdfLinks(page) : page, "utf8");
}

function renderHome(meta: SeoMeta, today: Date): string {
  const planningYear = resolvePlanningYear(today);
  const curM = today.getMonth() + 1;
  const nextM = curM === 12 ? 1 : curM + 1;
  const curY = resolveMonthYear(curM, today);
  const nextY = resolveMonthYear(nextM, today);
  const curSlug = monthNumberToSlug(curM);
  const nextSlug = monthNumberToSlug(nextM);
  const curName = monthNumberToName(curM);
  const nextName = monthNumberToName(nextM);
  const curAssets = monthlyVariantAssetPaths(curY, curSlug, DEFAULT_MONTHLY_VARIANT);
  const nextAssets = monthlyVariantAssetPaths(nextY, nextSlug, DEFAULT_MONTHLY_VARIANT);
  const curPng = cdnUrl(curAssets.png);
  const nextPng = cdnUrl(nextAssets.png);
  const nextPlanning = planningYear + 1;
  const yearlyPaths = yearlyVariantAssetPaths(planningYear, DEFAULT_YEARLY_VARIANT);
  const nextYearlyPaths = yearlyVariantAssetPaths(nextPlanning, DEFAULT_YEARLY_VARIANT);
  const yearlyPng = cdnUrl(yearlyPaths.png);
  const yearlyPdf = cdnUrl(yearlyPaths.pdf);
  const nextYearlyPng = cdnUrl(nextYearlyPaths.png);
  const nextYearlyPdf = cdnUrl(nextYearlyPaths.pdf);

  const hero = homeConceptHero(today) + adBand(ADS.homeTop, "FreshCalendars_New_Index") + homeCalendarShelf(today) + volatile(homeNewsHtml(today));

  // Legacy index.php included rightmenu.php (sidebar slot 6770670949) alongside home units.
  const main = `
<section class="section">
  <h2>This month &amp; next</h2>
  <p class="lead" style="margin:0 0 1.25rem;max-width:52ch">${curName} ${curY} and ${nextName} ${nextY}, ready to print.</p>
  <div class="showcase">
    <article class="showcase-card">
      <div class="visual">${imgTag({
        src: curPng,
        alt: `Printable ${curName} ${curY} calendar preview`,
        title: `Printable ${curName} ${curY} calendar, click to enlarge`,
        width: 1100,
        height: 1420,
        fetchpriority: "high",
        loading: "eager",
        lightbox: true,
      })}</div>
      <div class="meta">
        <div class="label">Current month</div>
        <h3>${curName} ${curY}</h3>
        <p style="margin:0 0 .85rem;color:var(--muted)">Eight designs, Sunday or Monday start, Letter or A4.</p>
        <div class="cta">
          <a class="btn btn-primary btn-sm" href="/${curSlug}-calendars.html" title="Open ${curName} ${curY} printable calendar page">Open ${curName}</a>
          ${downloadBtn(cdnUrl(curAssets.pdf), "PDF", `Download ${curName} ${curY} printable calendar PDF | Fresh Calendars`, "ghost", "sm")}
        </div>
      </div>
    </article>
    <article class="showcase-card">
      <div class="visual">${imgTag({
        src: nextPng,
        alt: `Printable ${nextName} ${nextY} calendar preview`,
        title: `Printable ${nextName} ${nextY} calendar, click to enlarge`,
        width: 1100,
        height: 1420,
        loading: "lazy",
        lightbox: true,
      })}</div>
      <div class="meta">
        <div class="label">Coming up</div>
        <h3>${nextName} ${nextY}</h3>
        <p style="margin:0 0 .85rem;color:var(--muted)">Print next month before it starts.</p>
        <div class="cta">
          <a class="btn btn-primary btn-sm" href="/${nextSlug}-calendars.html" title="Open ${nextName} ${nextY} printable calendar page">Open ${nextName}</a>
          ${downloadBtn(cdnUrl(nextAssets.pdf), "PDF", `Download ${nextName} ${nextY} printable calendar PDF | Fresh Calendars`, "ghost", "sm")}
        </div>
      </div>
    </article>
  </div>
</section>

<section class="section">
  <h2>${planningYear} &amp; ${nextPlanning} yearly calendars</h2>
  <div class="yearly-band">
    <div>
      <p>All of ${planningYear} on one page: twelve small months in five layouts, PDF or PNG.</p>
      <div class="cta">
        <a class="btn btn-primary" href="/printable-calendars.html" title="${planningYear} printable yearly calendar">View ${planningYear}</a>
        ${downloadBtn(yearlyPdf, "PDF", `Download ${planningYear} yearly printable calendar PDF | Fresh Calendars`, "ghost")}
      </div>
    </div>
    ${imgTag({
      src: yearlyPng,
      alt: `Printable ${planningYear} yearly calendar preview`,
      title: `Printable ${planningYear} yearly calendar, click to enlarge`,
      width: 1100,
      height: 1420,
      loading: "lazy",
      lightbox: true,
    })}
  </div>
  <div class="yearly-band" style="margin-top:1.25rem">
    <div>
      <p>Planning ahead? The <a href="/printable-yearly-calendar.html">${nextPlanning} yearly calendar</a> comes in the same five layouts.</p>
      <div class="cta">
        <a class="btn btn-primary" href="/printable-yearly-calendar.html" title="${nextPlanning} printable yearly calendar">View ${nextPlanning}</a>
        ${downloadBtn(nextYearlyPdf, "PDF", `Download ${nextPlanning} yearly printable calendar PDF | Fresh Calendars`, "ghost")}
      </div>
    </div>
    ${imgTag({
      src: nextYearlyPng,
      alt: `Printable ${nextPlanning} yearly calendar preview`,
      title: `Printable ${nextPlanning} yearly calendar, click to enlarge`,
      width: 1100,
      height: 1420,
      loading: "lazy",
      lightbox: true,
    })}
  </div>
</section>

${adUnit(ADS.homeMid, "FreshCalendars_Home_Mid", "banner")}

<section class="section prose">
  <h2>What you can print here</h2>
  <ul class="feature-list">
    <li><strong><a href="/monthly-calendars/">Monthly calendars</a>:</strong> eight designs for every month through ${planningYear + 4}.</li>
    <li><strong><a href="/printable-calendars.html">Yearly calendars</a>:</strong> the whole year on one page.</li>
    <li><strong><a href="/blank-calendars.html">Blank calendars</a>:</strong> empty date boxes to fill in for any month.</li>
    <li><strong><a href="/printable-weekly-calendar.html">Weekly planners</a>:</strong> five layouts, from hourly to habit tracker.</li>
    <li><strong><a href="/holidays/">Holiday dates</a>:</strong> US, UK and Canada, with a <a href="/days-until/">countdown</a> for each.</li>
    <li><strong><a href="/calendar-tools/">Date calculators</a>:</strong> days between dates, business days and week numbers.</li>
  </ul>
  <p>Weekdays and holiday dates are calculated for each year, so every sheet matches the real calendar.</p>
  <h3>Every month</h3>
  <div class="month-chips">${monthChips(curSlug)}</div>
  <div class="cta" style="margin-top:1.25rem">
    <a class="btn btn-primary" href="/printable-weekly-calendar.html" title="Printable weekly calendar">Weekly calendar</a>
    <a class="btn btn-ghost" href="/printable-school-calendar.html" title="School year calendar">School year</a>
    <a class="btn btn-ghost" href="/print-guide.html" title="How to print a calendar">Print guide</a>
  </div>
</section>
${adUnit(ADS.inArticle, "FreshCalendars_Home_Bottom", "banner")}
${faqSection(meta)}`;

  return layout(
    meta,
    `${hero}<div class="home-more">${withSidebar(main, sidebar({ title: "Browse months", today, currentSlug: curSlug }))}</div>`,
    {},
  );
}

function weekGridHtml(today: Date): string {
  const start = sundayWeekStart(today);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const dow = d.toLocaleDateString("en-US", { weekday: "short" });
    const dom = d.getDate();
    const mon = d.toLocaleDateString("en-US", { month: "short" });
    const isToday = d.toDateString() === today.toDateString();
    return `<div class="day"${isToday ? ' style="outline:2px solid var(--accent)"' : ""}>
  <div class="dow">${esc(dow)}</div>
  <div class="dom">${dom} <span style="font-size:.85rem;font-weight:600;color:var(--muted)">${esc(mon)}</span></div>
  <div class="lines" aria-hidden="true"></div>
</div>`;
  }).join("");
  const range = sundayWeekRangeLabel(today);
  return `<p class="lead" style="margin:0 0 .75rem">Week of ${esc(range)} (Sunday start). Print this page for a quick seven-day sheet.</p>
<div class="week-print" role="table" aria-label="Weekly planner ${esc(range)}">${days}</div>`;
}

/** Months of a school year that are not over yet, each with the page that shows it. */
function schoolYearMonthsLeft(startYear: number, today: Date): { label: string; slug: string; href: string | null; year: number }[] {
  const thisMonth = today.getFullYear() * 12 + today.getMonth() + 1;
  return schoolYearMonthSpecs(startYear)
    .filter(({ month, year }) => year * 12 + month >= thisMonth)
    .map(({ month, year }) => ({ label: `${monthNumberToName(month)} ${year}`, slug: monthNumberToSlug(month), href: monthHref(year, month, today), year }));
}

function renderGuidePage(entry: UrlEntry, meta: SeoMeta, today: Date): string {
  const g = entry.guide ?? "print";
  if (g === "weekly") {
    const hero = studioWithAd(calendarStudio(meta, "Free weekly planners for your schedule, priorities and habits. The sheets have no dates, so one print works for any week. Pick a design and a paper size."), ADS.blankTop, "FreshCalendars_Weekly_Top");
    const main = `
${variantGallery(meta, {
  heading: "Five weekly layouts",
  lead: "Sunday start, Monday start, hourly, priorities and habit tracker. Write the dates in and reuse the sheet any week.",
})}
<section class="section prose" id="week-grid">
  <h2>This week</h2>
  ${weekGridHtml(today)}
  <p>To print this week with its dates, use your browser’s Print command. If the lines look faint, turn on <strong>Background graphics</strong> under More settings.</p>
  <div class="cta">
    ${downloadBtn(meta.download.pdf, "Classic PDF", meta.downloadTitles.pdf)}
    ${downloadBtn(meta.download.png, "Classic PNG", meta.downloadTitles.png, "ghost")}
    <a class="btn btn-ghost" href="/print-guide.html">Print tips</a>
  </div>
</section>
${adUnit(ADS.homeMid, "FreshCalendars_Weekly_Mid", "banner")}
<section class="section prose">
  <h2>Need a full month or year?</h2>
  <p>Every month comes in eight designs with the holidays marked, and the yearly calendar puts ${resolvePlanningYear(today)} or ${resolvePlanningYear(today) + 1} on one page.</p>
  <div class="month-chips">${monthChips(monthNumberToSlug(today.getMonth() + 1))}</div>
  <div class="cta" style="margin-top:1rem">
    <a class="btn btn-primary btn-sm" href="/printable-calendars.html">${resolvePlanningYear(today)} yearly</a>
    <a class="btn btn-ghost btn-sm" href="/printable-yearly-calendar.html">${resolvePlanningYear(today) + 1} yearly</a>
  </div>
</section>
${adUnit(ADS.blankMid, "FreshCalendars_Weekly_Bottom", "banner")}
${faqSection(meta)}${shopBoxHtml("weekly")}`;
    return layout(
      meta,
      `${hero}${withSidebar(main, sidebar({ title: "Plan further", today, downloads: meta.download, downloadTitles: meta.downloadTitles }))}`,
    );
  }

  if (g === "school") {
    const spans = schoolYearsShown(today).map(schoolYearSpanLabel);
    const packRows = (startYear: number) => schoolYearMonthsLeft(startYear, today)
      .map((x) => {
        const classic = monthlyVariantAssetPaths(x.year, x.slug, "classic-bw");
        const monday = monthlyVariantAssetPaths(x.year, x.slug, "monday-start");
        return `<tr>
  <td>${x.href ? `<a href="${x.href}" title="Printable ${esc(x.label)}">${esc(x.label)}</a>` : esc(x.label)}</td>
  <td>${downloadBtn(cdnUrl(classic.pdf), "Classic PDF", `Download ${x.label} Classic B&W PDF`, "ghost", "sm")} ${downloadBtn(cdnUrl(classic.png), "PNG", `Download ${x.label} Classic B&W PNG`, "ghost", "sm")}</td>
  <td>${downloadBtn(cdnUrl(monday.pdf), "Mon PDF", `Download ${x.label} Monday-start PDF`, "ghost", "sm")} ${downloadBtn(cdnUrl(monday.png), "PNG", `Download ${x.label} Monday-start PNG`, "ghost", "sm")}</td>
</tr>`;
      })
      .join("");
    const hero = studioWithAd(downloadHero(
      meta,
      meta.download.png,
      "School year",
      `${spans[1] ? `The next school year, ${spans[0]}, and the current one, ${spans[1]}, each` : `The ${spans[0]} school year`} on one page, August to July. Mark your district’s breaks by hand, then print each month below.`,
    ), ADS.inArticle, "FreshCalendars_School_Top");
    const main = `
<section class="section prose">
${schoolYearsShown(today).map((start, i) => `  <h2>${schoolYearSpanLabel(start).replace("-", "–")} month pack</h2>
  <p>${i ? "The months left of the current school year, in the same two layouts." : "Each month of the school year as a black-and-white PDF and a Monday-start PDF. The month name opens all eight designs."}</p>
  <div class="table-scroll" role="region" aria-label="${schoolYearSpanLabel(start)} month pack" tabindex="0">
  <table class="hol-table">
    <thead><tr><th>Month</th><th>Classic B&amp;W</th><th>Monday start</th></tr></thead>
    <tbody>${packRows(start)}</tbody>
  </table>
  </div>`).join("\n")}
  ${adUnit(ADS.homeMid, "FreshCalendars_School_Mid", "banner")}
  <h2>More for the classroom</h2>
  <p>Weekly sheets for routines and blank months for students to fill in.</p>
  <div class="cta">
    <a class="btn btn-primary btn-sm" href="/printable-weekly-calendar.html#template-habit">Habit tracker</a>
    <a class="btn btn-ghost btn-sm" href="/printable-weekly-calendar.html#template-priorities">Weekly priorities</a>
    <a class="btn btn-ghost btn-sm" href="/blank-calendars.html#template-notes">Blank month with notes</a>
    <a class="btn btn-ghost btn-sm" href="/blank-calendars.html#template-kids">Kids blank month</a>
    <a class="btn btn-ghost btn-sm" href="/guides/classroom-printable-calendars.html">Classroom guide</a>
    <a class="btn btn-ghost btn-sm" href="/page/school-holidays/">School holidays</a>
  </div>
</section>
${adUnit(ADS.blankMid, "FreshCalendars_School_Bottom", "banner")}
${faqSection(meta)}${shopBoxHtml("school")}`;
    return layout(
      meta,
      `${hero}${withSidebar(
        main,
        sidebar({
          title: "School tools",
          today,
          links: [
            { href: "/page/school-holidays/", label: "School holidays", title: "School holiday planning" },
            { href: "/guides/classroom-printable-calendars.html", label: "Classroom guide", title: "Classroom printable calendars guide" },
            { href: "/holidays/", label: "US holidays", title: "US holidays list" },
            { href: "/printable-weekly-calendar.html", label: "Weekly planner", title: "Printable weekly calendar" },
            { href: "/blank-calendars.html", label: "Blank month", title: "Printable blank calendar" },
            { href: "/printable-calendars.html", label: "Yearly calendar", title: "Printable yearly calendar" },
          ],
          downloads: meta.download,
          downloadTitles: meta.downloadTitles,
        }),
      )}`,
      { preloadImage: displayPreviewUrl(meta.download.png) },
    );
  }

  if (g === "monday-start") {
    const curM = today.getMonth() + 1;
    const nextM = curM === 12 ? 1 : curM + 1;
    const curY = resolveMonthYear(curM, today);
    const nextY = resolveMonthYear(nextM, today);
    const curSlug = monthNumberToSlug(curM);
    const nextSlug = monthNumberToSlug(nextM);
    const curName = monthNumberToName(curM);
    const nextName = monthNumberToName(nextM);
    const curAssets = monthlyVariantAssetPaths(curY, curSlug, "monday-start");
    const nextAssets = monthlyVariantAssetPaths(nextY, nextSlug, "monday-start");
    const curPng = cdnUrl(curAssets.png);
    const nextPng = cdnUrl(nextAssets.png);
    const hero = studioWithAd(calendarStudio(meta,
      "Monthly calendars with weeks that run Monday to Sunday: this month and next month first, then every other month.",
      {year: curY, month: curM, start: "monday"},
    ), ADS.inArticle, "FreshCalendars_Monday_Top");
    const main = `
<section class="section">
  <h2>This month &amp; next</h2>
  <div class="gallery">
    <article class="gallery-item">
      <div class="gallery-visual">${imgTag({ src: curPng, alt: `${curName} ${curY} Monday-start calendar`, title: `${curName} ${curY} Monday start`, width: 1100, height: 1420, loading: "eager", lightbox: true })}</div>
      <div class="gallery-copy">
        <h3>${esc(curName)} ${curY}</h3>
        <p>This month with weeks that run Monday to Sunday.</p>
        <div class="cta">
          ${downloadBtn(cdnUrl(curAssets.pdf), "PDF", `Download ${curName} ${curY} Monday-start PDF`, "primary", "sm")}
          ${downloadBtn(curPng, "PNG", `Download ${curName} ${curY} Monday-start PNG`, "ghost", "sm")}
          <a class="btn btn-ghost btn-sm" href="/${curSlug}-calendars.html">Month page</a>
        </div>
      </div>
    </article>
    <article class="gallery-item">
      <div class="gallery-visual">${imgTag({ src: nextPng, alt: `${nextName} ${nextY} Monday-start calendar`, title: `${nextName} ${nextY} Monday start`, width: 1100, height: 1420, loading: "lazy", lightbox: true })}</div>
      <div class="gallery-copy">
        <h3>${esc(nextName)} ${nextY}</h3>
        <p>Next month in the same layout.</p>
        <div class="cta">
          ${downloadBtn(cdnUrl(nextAssets.pdf), "PDF", `Download ${nextName} ${nextY} Monday-start PDF`, "primary", "sm")}
          ${downloadBtn(nextPng, "PNG", `Download ${nextName} ${nextY} Monday-start PNG`, "ghost", "sm")}
          <a class="btn btn-ghost btn-sm" href="/${nextSlug}-calendars.html">Month page</a>
        </div>
      </div>
    </article>
  </div>
</section>
<section class="section prose">
  <h2>All months</h2>
  <p>Open a month and choose a Monday start: all eight designs have one.</p>
  <div class="month-chips">${monthChips()}</div>
  <p>Also see the <a href="/guides/monday-start-calendar.html">Monday or Sunday start guide</a>, <a href="/blank-calendars.html#template-monday-start">blank Monday-start month</a>, and <a href="/printable-weekly-calendar.html#template-monday-start">Monday-start weekly planner</a>.</p>
</section>
${adUnit(ADS.blankMid, "FreshCalendars_Monday_Bottom", "banner")}
${faqSection(meta)}`;
    return layout(
      meta,
      `${hero}${withSidebar(
        main,
        sidebar({
          title: "Monday-start",
          today,
          links: [
            { href: "/guides/monday-start-calendar.html", label: "Monday vs Sunday start", title: "Monday-start vs Sunday-start calendars" },
            { href: "/printable-weekly-calendar.html", label: "Weekly planner", title: "Printable weekly calendar" },
            { href: "/printable-calendars.html", label: "Yearly calendar", title: "Printable yearly calendar" },
            { href: "/blank-calendars.html", label: "Blank month", title: "Printable blank calendar" },
            { href: "/holidays/", label: "US holidays", title: "US holidays list" },
            { href: "/print-guide.html", label: "Print guide", title: "How to print a calendar" },
          ],
          downloads: meta.download,
          downloadTitles: meta.downloadTitles,
        }),
      )}`,
      { preloadImage: displayPreviewUrl(curPng) },
    );
  }

  if (g === "classroom" || g === "monday-guide" || g === "fiscal") {
    const copy =
      g === "classroom"
        ? {
            eyebrow: "Classroom guide",
            h1: "Classroom calendar printables for teachers",
            lead: "What to print for a classroom wall, calendar time and handouts, with the weekdays in every month of the school year.",
            body: classroomGuideBody(today),
          }
        : g === "monday-guide"
          ? {
              eyebrow: "Monday start guide",
              h1: "Monday start vs Sunday start calendar",
              lead: "Which layout to print, where each is the norm, and how many rows each month needs in both.",
              body: mondayGuideBody(today),
            }
          : {
              eyebrow: "Fiscal year guide",
              h1: "Fiscal year vs calendar year",
              lead: "How a fiscal year differs from January to December, the dates of the common ones, and how to print a calendar for yours.",
              body: fiscalGuideBody(today),
            };
    const hero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">${esc(copy.eyebrow)}</div>
  <h1>${esc(copy.h1)}</h1>
  <p class="lead">${esc(copy.lead)}</p>
  <div class="cta">
    <a class="btn btn-primary" href="/printable-school-calendar.html">School year</a>
    <a class="btn btn-ghost" href="/printable-monday-start-calendar.html">Monday start</a>
  </div>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_Guide_Top")}`;
    const main = `
<section class="section prose">${copy.body}
  ${adUnit(ADS.homeMid, "FreshCalendars_Guide_Mid", "banner")}
</section>
${printRow(
  g === "classroom" ? "Classroom printables" : g === "monday-guide" ? "The same month, both layouts" : "Printables for each kind of year",
  g === "classroom"
    ? [schoolCard(today), blankCard("kids", "Kids"), weeklyCard("habit", "Habit tracker")]
    : g === "monday-guide"
      ? [monthCard(today.getFullYear(), today.getMonth() + 1, "scenic", "monday"), monthCard(today.getFullYear(), today.getMonth() + 1), weeklyCard("monday-start", "Monday-start")]
      : [yearCard(resolvePlanningYear(today)), schoolCard(today), blankYearCard()],
)}
${adUnit(ADS.blankMid, "FreshCalendars_Guide_Bottom", "banner")}
${faqSection(meta)}`;
    return layout(meta, `${hero}${withSidebar(main, sidebar({ title: "Guides", today }))}`);
  }

  // print guide
  const hero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">Print guide</div>
  <h1>How to print a calendar that fits the page</h1>
  <p class="lead">Paper size, scale, margins and ink settings for a calendar that fills the sheet without clipping, on US Letter or A4.</p>
  <div class="cta">
    <a class="btn btn-primary" href="/blank-calendars.html">Blank calendar</a>
    <a class="btn btn-ghost" href="/printable-calendars.html">Yearly poster</a>
  </div>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_PrintGuide_Top")}`;
  const main = `
<section class="section prose">
  <h2>1. Pick the right file</h2>
  <ul>
    <li><strong>PDF:</strong> best for printing. The fonts are embedded and the page size is exact.</li>
    <li><strong>PNG:</strong> an image for annotation apps, slides, or a phone that will not open the PDF.</li>
    <li>For planning drafts, start with the <strong>classic black &amp; white</strong> monthly template.</li>
  </ul>
  <h2>2. Paper &amp; orientation</h2>
  <p>Choose <strong>US Letter (8.5×11&nbsp;in)</strong> or <strong>A4 (210×297&nbsp;mm)</strong> in the download panel. Each option has its own correctly sized PDF and PNG. Portrait is default for monthly sheets; landscape templates are labeled in the monthly gallery.</p>
  <h2>3. Margins that don’t clip</h2>
  <ul>
    <li>Prefer “Actual size” only when your printer’s non-printable margin is small.</li>
    <li>If edges cut off, switch to <strong>Fit</strong> / shrink to printable area and turn <strong>borderless</strong> off unless you know your printer handles it.</li>
    <li>Disable “Headers and footers” in the browser when printing the weekly on-page grid.</li>
  </ul>
  ${adUnit(ADS.homeMid, "FreshCalendars_PrintGuide_Mid", "banner")}
  <h2>4. Save ink</h2>
  <ul>
    <li>Grayscale + draft/economy mode for classroom stacks.</li>
    <li>Skip color-modern until the final wall copy.</li>
    <li>Use a <a href="/blank-calendars.html">blank calendar</a> for drafts: one print works for any month.</li>
  </ul>
${printGuideExtra(today)}
  <h2>More printables</h2>
  <div class="cta">
    <a class="btn btn-primary btn-sm" href="/printable-weekly-calendar.html">Weekly</a>
    <a class="btn btn-ghost btn-sm" href="/printable-school-calendar.html">School year</a>
    <a class="btn btn-ghost btn-sm" href="/page/contact/">Print still broken? Contact us</a>
  </div>
</section>
${printRow("Sheets to try your printer settings on", [monthCard(today.getFullYear(), today.getMonth() + 1, "classic-bw"), yearCard(resolvePlanningYear(today)), blankCard("classic", "Classic")])}
${adUnit(ADS.blankMid, "FreshCalendars_PrintGuide_Bottom", "banner")}
${faqSection(meta)}`;
  return layout(meta, `${hero}${withSidebar(main, sidebar({ title: "Printables", today }))}`, {
    howTo: true,
  });
}

export function renderPageHtml(
  entry: UrlEntry,
  meta: SeoMeta,
  opts: { today?: Date } = {},
): string {
  const today = opts.today ?? new Date();
  const year = meta.calendar.year;
  const month = meta.calendar.month;

  if (entry.kind === "home") {
    return renderHome(meta, today);
  }

  if (entry.kind === "yearly-evergreen" || entry.kind === "yearly-fixed") {
    const y = year ?? new Date().getFullYear();
    const isNext = entry.pageId === "yearly-next";
    const otherY = isNext ? y - 1 : y + 1;
    const otherHref = isNext ? "/printable-calendars.html" : "/printable-yearly-calendar.html";
    const hero = studioWithAd(downloadHero(
      meta,
      meta.download.png,
      isNext ? "Next year" : "Yearly calendar",
      isNext
        ? `Plan ahead with ${y} on one page: twelve small months in seven layouts.`
        : `All of ${y} on one page: twelve small months in seven layouts.`,
    ), ADS.yearTop, "Freshcalendars_New_Year");
    const main = `
${variantGallery(meta, {
  yearPosters: y,
  heading: `${y} yearly calendar designs`,
  lead: "Portrait, landscape, holidays marked, Monday start and a compact low-ink version.",
})}
${adUnit(ADS.yearMid, "FreshCalendars_Year_InContent", "banner")}
<section class="section prose">
  <h2>${y} on one page</h2>
  <p>A yearly calendar shows all twelve months of ${y} at once, which suits a wall or the inside of a planner. US holidays are tinted on the small months.</p>
  <p>For large date boxes or holidays named in the boxes, open a month page: each month comes in eight designs.</p>
  <p><strong>${isNext ? "Also available" : "Plan ahead"}:</strong> <a href="${otherHref}" title="${otherY} printable yearly calendar">${otherY} yearly calendar</a> in the same layouts.</p>
  <div class="du-chips">${[y + 1, y + 2, y + 3, y + 4].map((x) => { const href = yearHref(x, today); return href && href.endsWith("/") ? `<a href="${href}">${x} calendar</a>` : ""; }).join("")}</div>
  <h2>All months</h2>
  <div class="month-chips">${monthChips()}</div>
  <h3>Also useful</h3>
  <div class="cta">
    <a class="btn btn-primary btn-sm" href="/printable-weekly-calendar.html">Weekly planner</a>
    <a class="btn btn-ghost btn-sm" href="/printable-school-calendar.html">School year</a>
    <a class="btn btn-ghost btn-sm" href="/print-guide.html">Print guide</a>
    <a class="btn btn-ghost btn-sm" href="${otherHref}">${otherY} yearly</a>
  </div>
</section>
${adUnit(ADS.inArticle, "FreshCalendars_Year_Bottom", "banner")}
${faqSection(meta)}${shopBoxHtml("yearly")}`;
    return layout(
      meta,
      `${hero}${withSidebar(
        main,
        sidebar({
          title: `${y} months`,
          year: y,
          today,
          links: [
            { href: otherHref, label: `${otherY} yearly calendar`, title: `${otherY} printable yearly calendar` },
            { href: "/printable-weekly-calendar.html", label: "Weekly planner", title: "Printable weekly calendar" },
            { href: "/printable-school-calendar.html", label: "School year", title: "Printable school year calendar" },
            { href: "/printable-blank-yearly-calendar.html", label: "Blank yearly", title: "Printable blank yearly calendar" },
            { href: "/holidays/", label: `${y} US holidays`, title: `${y} US holidays list` },
            { href: "/print-guide.html", label: "Print guide", title: "How to print a calendar" },
          ],
          downloads: meta.download,
          downloadTitles: meta.downloadTitles,
          extra: `<h3>${otherY} yearly</h3><p>Same five poster formats for ${otherY}.</p><a class="btn btn-ghost btn-sm" href="${otherHref}">Open ${otherY}</a>`,
        }),
      )}`,
      { preloadImage: displayPreviewUrl(meta.download.png) },
    );
  }

  if (entry.kind === "monthly-evergreen" || entry.kind === "monthly-fixed") {
    const m = month ?? 1;
    const y = year ?? new Date().getFullYear();
    const name = monthNumberToName(m);
    const slug = entry.month ?? monthNumberToSlug(m);
    const grid = buildMonthGrid({ year: y, month: m });
    const hols = holidaysForMonth(y, m);
    const ed = getMonthEditorial(m);
    const startDay = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][
      new Date(y, m - 1, 1).getDay()
    ]!;
    const hero = studioWithAd(downloadHero(meta, meta.download.png, "Monthly calendar", ed.lead(y)), ADS.monthTop, "FreshCalendars_Month_New_Header");
    const main = `
${monthPager(m)}
<section class="section"><h2>${name} ${y} calendar in eight designs</h2>${designCards(y, m)}</section>
${nextYearMonth(m, y)}
${adUnit(ADS.monthMid, "FreshCalendars_Month_InContent", "banner")}
<section class="section prose">
  <h2>${name} ${y} dates and holidays</h2>
  ${ed.overview(y).map((p) => `<p>${esc(p)}</p>`).join("")}
  <h3>${name} ${y} at a glance</h3>
  <p>${name} ${y} starts on a ${startDay} and has ${grid.weeks.flat().filter(Boolean).length} days. Holidays are ringed, and the first column is the ISO week number.</p>
  ${monthTable(y, m)}
  <h3>Holidays this month</h3>
  <ul>${hols.map((h) => `<li><a href="${holidayWhenIsPath(h.slug)}" title="When is ${esc(h.name)} ${y}?"><strong>${esc(h.name)}</strong></a>: ${esc(h.formatted)}</li>`).join("") || "<li>No listed holidays this month.</li>"}</ul>
  <h3>${name} ${y} week by week</h3>
  ${monthWeeksHtml(y, m)}
  <h3>Working days in ${name} ${y}</h3>
  ${monthWorkHtml(y, m)}
  <h3>${name} ${y} dates by weekday</h3>
  ${monthWeekdaysHtml(y, m)}
  <h3>${name} ${y} compared with other years</h3>
  ${monthYearsNote(y, m)}
  <p>${monthRowsNote(y, m)} The <a href="/print-guide.html">print guide</a> has the settings for Letter and A4.</p>
  <h3>Planning tips for ${name} ${y}</h3>
  <ul>${ed.planningTips(y).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
  <h3>${esc(ed.historyTitle)}</h3>
  <p>${esc(ed.historyBlurb(y))}</p>
  <ul class="facts">${ed.historyFacts.map((f) => `<li><strong>${esc(f.label)}</strong> ${esc(f.text)}</li>`).join("")}</ul>
</section>
${adUnit(ADS.inArticle, "FreshCalendars_Month_Bottom", "banner")}
${faqSection(meta)}${shopBoxHtml(`monthly:${y}-${m}`)}`;
    return layout(
      meta,
      `${hero}${withSidebar(
        main,
        sidebar({
          title: "All months",
          currentSlug: slug,
          year: y,
          today,
          focus: focusCard({
            heading: `Holidays in ${name} ${y}`,
            big: hols.length ? `${hols.length} ${hols.length === 1 ? "date" : "dates"} to mark` : "No listed holidays",
            body: hols.length
              ? `<ul class="focus-list">${hols
                  .slice(0, 6)
                  .map((h) => `<li><a href="${holidayWhenIsPath(h.slug)}" title="When is ${esc(h.name)} ${y}?">${esc(h.name)}</a><span>${esc(h.date.toLocaleDateString("en-US", { month: "short", day: "numeric" }))}</span></li>`)
                  .join("")}</ul>`
              : "",
          }),
          links: [
            { href: "/printable-calendars.html", label: `${y} yearly calendar`, title: `${y} printable yearly calendar` },
            { href: "/printable-weekly-calendar.html", label: "Weekly planner", title: "Printable weekly calendar" },
            { href: "/printable-monday-start-calendar.html", label: "Monday-start months", title: "Monday-start calendars" },
            { href: "/blank-calendars.html", label: "Blank month", title: "Printable blank calendar" },
            { href: "/holidays/", label: `${y} US holidays`, title: `${y} US holidays list` },
            { href: "/print-guide.html", label: "Print guide", title: "How to print a calendar" },
          ],
          downloads: meta.download,
          downloadTitles: meta.downloadTitles,
          extra: `<h3>What you can print</h3><p>Eight designs, each on US Letter or A4 with a Sunday or Monday start, as PDF and PNG.</p>`,
        }),
      )}`,
      { preloadImage: displayPreviewUrl(meta.download.png) },
    );
  }

  if (entry.kind === "blank") {
    const hero = studioWithAd(downloadHero(
      meta,
      meta.download.png,
      "Blank calendar",
      "Five blank month templates with empty date boxes: classic, Monday start, notes, landscape and kids. One print works for any month of any year.",
    ), ADS.blankTop, "FreshCalendars_Blank");
    const main = `
${variantGallery(meta, {
  heading: "Five blank templates",
  lead: "Each design is its own layout. For twelve empty months on one page, open the blank yearly calendar.",
})}
${adUnit(ADS.blankMid, "FreshCalendars_Blank_InContent", "banner")}
<section class="section prose">
  <h2>When to print a blank calendar</h2>
  <p>A blank calendar has the grid and the weekday names but no month or dates, so one print works for any month. Use it for a classroom, a rota, a meal plan or a draft.</p>
  <p>For twelve empty months on one page, print the <a href="/printable-blank-yearly-calendar.html">blank yearly calendar</a>. For a month with its dates and holidays printed, pick it below.</p>
  <h2>Calendars with dates</h2>
  <div class="month-chips">${monthChips()}</div>
</section>
${adUnit(ADS.inArticle, "FreshCalendars_Blank_Bottom", "banner")}
${faqSection(meta)}`;
    return layout(
      meta,
      `${hero}${withSidebar(
        main,
        sidebar({
          title: "Months with dates",
          today,
          links: [
            { href: "/printable-blank-yearly-calendar.html", label: "Blank yearly", title: "Printable blank yearly calendar" },
            { href: "/printable-monday-start-calendar.html", label: "Monday start months", title: "Monday-start calendars" },
            { href: "/printable-weekly-calendar.html", label: "Weekly planner", title: "Printable weekly calendar" },
            { href: "/printable-calendars.html", label: "Yearly calendar", title: "Printable yearly calendar" },
            { href: "/guides/classroom-printable-calendars.html", label: "Classroom guide", title: "Classroom printable calendars guide" },
            { href: "/print-guide.html", label: "Print guide", title: "How to print a calendar" },
          ],
          downloads: meta.download,
          downloadTitles: meta.downloadTitles,
          extra: `<h3>Also</h3><p><a href="/printable-blank-yearly-calendar.html">Blank yearly poster</a> and <a href="/printable-monday-start-calendar.html">dated Monday-start months</a></p>`,
        }),
      )}`,
      { preloadImage: displayPreviewUrl(meta.download.png) },
    );
  }

  if (entry.kind === "blank-yearly") {
    const hero = studioWithAd(downloadHero(
      meta,
      meta.download.png,
      "Blank yearly calendar",
      "Twelve small months on one page with the month names printed and the date boxes empty, for any year you write in.",
    ), ADS.blankTop, "FreshCalendars_BlankYearly_Header");
    const main = `
<section class="section prose">
  <h2>A year you fill in yourself</h2>
  <p>Use it for a year that does not start in January (a school or fiscal year), for a sheet you reuse, or as a draft before you print the dated yearly calendar.</p>
  <div class="cta">
    <a class="btn btn-primary btn-sm" href="/blank-calendars.html">Blank months</a>
    <a class="btn btn-ghost btn-sm" href="/printable-calendars.html">Yearly calendar</a>
    <a class="btn btn-ghost btn-sm" href="/guides/fiscal-year-calendar.html">Fiscal year guide</a>
  </div>
</section>
${adUnit(ADS.blankMid, "FreshCalendars_BlankYearly_Bottom", "banner")}
${faqSection(meta)}`;
    return layout(
      meta,
      `${hero}${withSidebar(
        main,
        sidebar({
          title: "Blank tools",
          today,
          links: [
            { href: "/blank-calendars.html", label: "Blank month", title: "Printable blank calendar" },
            { href: "/printable-calendars.html", label: "Yearly calendar", title: "Printable yearly calendar" },
            { href: "/printable-weekly-calendar.html", label: "Weekly planner", title: "Printable weekly calendar" },
            { href: "/printable-school-calendar.html", label: "School year", title: "Printable school year calendar" },
            { href: "/guides/fiscal-year-calendar.html", label: "Fiscal year guide", title: "Fiscal year vs calendar year printables" },
            { href: "/print-guide.html", label: "Print guide", title: "How to print a calendar" },
          ],
          downloads: meta.download,
          downloadTitles: meta.downloadTitles,
        }),
      )}`,
      { preloadImage: displayPreviewUrl(meta.download.png) },
    );
  }

  if (entry.kind === "guide") {
    return renderGuidePage(entry, meta, today);
  }

  if (entry.kind === "holidays-evergreen" || entry.kind === "holidays-fixed") {
    const y = year ?? new Date().getFullYear();
    const locale: HolidayLocale = entry.holidayLocale ?? "us";
    const list = holidaysForYear(y, { locale });
    const localeLabel = locale === "uk" ? "UK" : locale === "ca" ? "Canada" : "US";
    const primaryWhen =
      locale === "uk"
        ? { href: "/when-is/uk-boxing-day/", label: "Boxing Day" }
        : locale === "ca"
          ? { href: "/when-is/ca-thanksgiving/", label: "Canadian Thanksgiving" }
          : { href: "/when-is/thanksgiving/", label: "Thanksgiving" };
    const alsoLinks =
      locale === "us"
        ? `<p>Also: <a href="/uk-holidays/">UK holidays</a> and <a href="/canada-holidays/">Canada holidays</a>.</p>`
        : locale === "uk"
          ? `<p>Also: <a href="/holidays/">US holidays</a> and <a href="/canada-holidays/">Canada holidays</a>.</p>`
          : `<p>Also: <a href="/holidays/">US holidays</a> and <a href="/uk-holidays/">UK holidays</a>.</p>`;
    const countries = `<nav class="holiday-country-tabs" aria-label="Holiday country">${[["us", "/holidays/", "United States"], ["uk", "/uk-holidays/", "United Kingdom"], ["ca", "/canada-holidays/", "Canada"]].map(([id, href, name]) => `<a href="${href}"${id === locale ? ' aria-current="page"' : ""}>${name}</a>`).join("")}</nav>`;
    const hero = `
<section class="hero"><div class="hero-inner">
  ${countries}
  <div class="eyebrow">${localeLabel} Holidays</div>
  <h1>${locale === "us" ? "US Federal Holidays" : locale === "uk" ? "UK Bank Holidays" : "Canada Statutory Holidays"} ${y} and ${y + 1}</h1>
  <p class="lead">${esc(meta.description)}</p>
  <div class="cta">
    <a class="btn btn-primary" href="/printable-calendars.html" title="${y} printable yearly calendar">${y} Calendar</a>
    <a class="btn btn-ghost" href="${primaryWhen.href}" title="When is ${primaryWhen.label} ${y}?">${esc(primaryWhen.label)}</a>
  </div>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_Holidays_Top")}`;
    const main = `
<section class="section prose">
  <h2>All ${y} ${localeLabel} holidays and observances</h2>
  <p>Browse the dates below, filter by name or type, or open a holiday for its dates in the next five years.</p>
  ${alsoLinks}
  <p>Print the year: <a href="/printable-calendars.html">${y} yearly</a>, <a href="/printable-yearly-calendar.html">${y + 1} yearly</a> or the <a href="/printable-school-calendar.html">school year calendar</a>.</p>
  <div data-holiday-filter><div class="holiday-toolbar"><label>${iconHtml("search")}<input type="search" data-holiday-query placeholder="Find a holiday" aria-label="Find a holiday"></label><label>Type<select data-holiday-kind><option value="">All types</option>${[...new Set(list.map(h => holidayKindKey(h.kind)))].map(kind => `<option value="${esc(kind)}">${esc(holidayKindLabel(kind, locale))}</option>`).join("")}</select></label><button type="button" data-holiday-reset>Reset filters</button></div><p class="holiday-result" data-holiday-count aria-live="polite">${list.length} dates</p><div class="table-scroll" role="region" aria-label="${y} holidays table" tabindex="0">
  <table class="hol-table" data-holiday-table>
    <thead><tr><th>Holiday</th><th>Type</th><th>Date</th></tr></thead>
    <tbody>
      ${list
        .map(
          (h) => `<tr data-holiday-row data-name="${esc(h.name.toLowerCase())}" data-kind="${esc(holidayKindKey(h.kind))}">
        <td><a href="${holidayWhenIsPath(h.slug)}" title="When is ${esc(h.name)} ${y}?">${esc(h.name)}</a></td>
        <td><span class="kind-pill" data-kind="${esc(holidayKindKey(h.kind))}">${esc(holidayKindLabel(h.kind, locale))}</span></td>
        <td>${esc(h.formatted)} <span class="days-until" data-days-until="${h.iso}" hidden></span></td>
      </tr>`,
        )
        .join("")}
    </tbody>
  </table>
  </div><p data-holiday-empty hidden>No holidays match. Try another name or type.</p></div>
  <h2 id="next-year">${y + 1} ${localeLabel} ${locale === "us" ? "federal" : "public"} holidays</h2>
  <p>Planning ahead? These are the ${y + 1} dates; each holiday page lists five years.</p>
  <table class="dates-table">
    <thead><tr><th scope="col">Holiday</th><th scope="col">Date</th><th scope="col">Day of the week</th></tr></thead>
    <tbody>
      ${holidaysForYear(y + 1, { locale })
        .filter((h) => h.kind === "federal")
        .map((h) => `<tr><td><a href="${holidayWhenIsPath(h.slug)}">${esc(h.name)}</a></td><td>${esc(h.date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }))}</td><td>${esc(h.weekdayName)}</td></tr>`)
        .join("\n      ")}
    </tbody>
  </table>
</section>
${printRow(`Print the ${y} and ${y + 1} calendars`, locale === "us" ? [yearCard(y, "holidays", "holiday"), yearCard(y + 1, "holidays", "holiday"), monthCard(today.getFullYear(), today.getMonth() + 1, "holidays")] : [yearCard(y), yearCard(y + 1), monthCard(today.getFullYear(), today.getMonth() + 1)])}
${adUnit(ADS.holiday, "FreshCalendars_New_Holidays", "banner")}
${faqSection(meta)}`;
    return layout(
      meta,
      `${hero}${withSidebar(
        main,
        sidebar({
          title: `${y} months`,
          year: y,
          today,
          focus: (() => {
            const todayIso = today.toISOString().slice(0, 10);
            const nextH = list.find((h) => h.iso >= todayIso);
            return nextH
              ? volatile(
                  focusCard({
                    heading: "Next holiday",
                    big: nextH.name,
                    countdownIso: nextH.iso,
                    body: `<p class="focus-date">${esc(nextH.formatted)}</p><div class="side-links"><a href="${holidayWhenIsPath(nextH.slug)}" title="When is ${esc(nextH.name)} ${y}?">Dates and planning</a></div>`,
                  }),
                )
              : undefined;
          })(),
          links: [
            { href: "/printable-calendars.html", label: `${y} yearly calendar`, title: `${y} printable yearly calendar` },
            { href: "/printable-yearly-calendar.html", label: `${y + 1} yearly calendar`, title: `${y + 1} printable yearly calendar` },
            locale === "us"
              ? { href: "/uk-holidays/", label: "UK holidays", title: `${y} UK holidays` }
              : { href: "/holidays/", label: "US holidays", title: `${y} US holidays` },
            locale === "ca"
              ? { href: "/uk-holidays/", label: "UK holidays", title: `${y} UK holidays` }
              : { href: "/canada-holidays/", label: "Canada holidays", title: `${y} Canada holidays` },
            { href: "/page/school-holidays/", label: "School holidays", title: "School holiday planning" },
            { href: "/printable-weekly-calendar.html", label: "Weekly planner", title: "Printable weekly calendar" },
          ],
          downloads: meta.download,
          downloadTitles: meta.downloadTitles,
          extra: `<h3>Print the holidays</h3><p>Open any month to print these dates named in the boxes.</p>`,
        }),
      )}`,
    );
  }

  if (entry.kind === "holiday" || entry.kind === "easter") {
    const y = year ?? new Date().getFullYear();
    const slug = entry.holidaySlug ?? "easter";
    const def = holidayDefBySlug(slug);
    if (!def) throw new Error(`Unknown holiday ${slug}`);
    const h = resolveHoliday(def, y);
    const dayKey = h.iso.replaceAll("-", "");
    const endDate = new Date(Date.UTC(h.year, h.month - 1, h.day + 1)).toISOString().slice(0, 10).replaceAll("-", "");
    const calendarEvent = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fresh Calendars//Holiday dates//EN", "BEGIN:VEVENT", `UID:${slug}-${y}@freshcalendars.com`, `DTSTAMP:${today.toISOString().slice(0, 10).replaceAll("-", "")}T000000Z`, `DTSTART;VALUE=DATE:${dayKey}`, `DTEND;VALUE=DATE:${endDate}`, `SUMMARY:${h.name.replaceAll("\\", "\\\\").replaceAll(",", "\\,").replaceAll(";", "\\;")}`, `URL:https://freshcalendars.com${holidayWhenIsPath(slug)}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
    const mSlug = monthNumberToSlug(h.month);
    const mName = monthNumberToName(h.month);
    const locale = holidayLocaleForSlug(slug);
    const hub = holidaysHubPath(locale);
    const hubLabel =
      locale === "uk" ? "UK holidays" : locale === "ca" ? "Canada holidays" : "US holidays";
    const ed = getHolidayEditorial(slug);
    const lead = ed ? ed.lead(h) : `${h.blurb}`;
    const overview = ed
      ? ed.overview(h).map((p) => `<p>${esc(p)}</p>`).join("\n  ")
      : `<p>${esc(h.name)} ${y} falls on <strong>${esc(h.formatted)}</strong>.</p>`;
    const howCalc = ed ? ed.howCalculated(h) : ruleHowCalculated(def, h);
    // Same rule, next five years: answers "when is X 2028" without a page per year.
    const upcoming = [y, y + 1, y + 2, y + 3, y + 4].map((yy) => resolveHoliday(def, yy));
    const datesTable = `<h3>${esc(h.name)} dates, ${y} to ${y + 4}</h3>
  <table class="dates-table">
    <thead><tr><th scope="col">Year</th><th scope="col">Date</th><th scope="col">Day of the week</th></tr></thead>
    <tbody>
      ${upcoming
        .map((u) => {
          const date = u.date.toLocaleDateString("en-US", { month: "long", day: "numeric" });
          // The month page of that year: the reader's next step, and the dated pages' way in.
          const month = monthHref(u.year, u.month, today);
          const dateCell = month ? `<a href="${month}" title="${monthNumberToName(u.month)} ${u.year} printable calendar">${esc(date)}</a>` : esc(date);
          return `<tr><td>${u.year}</td><td>${dateCell}</td><td>${esc(u.weekdayName)}</td></tr>`;
        })
        .join("\n      ")}
    </tbody>
  </table>`;
    const meaning = ed
      ? `<h3>${esc(ed.meaningTitle)}</h3>
  ${ed.meaning(h).map((p) => `<p>${esc(p)}</p>`).join("\n  ")}`
      : "";
    const tips = ed ? ed.planningTips(h) : [];
    // Neighbours by date (across the year boundary), so every when-is page
    // gets links from the pages around it rather than only from January's.
    const pool = [y - 1, y, y + 1]
      .flatMap((yy) => holidaysForYear(yy, { locale }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    const at = pool.findIndex((x) => x.slug === slug && x.year === y);
    const seen = new Set([slug]);
    const nearby: typeof pool = [];
    for (let d = 1; nearby.length < 8 && d < pool.length; d++) {
      for (const x of [pool[at + d], pool[at - d]]) {
        if (x && !seen.has(x.slug) && nearby.length < 8) {
          seen.add(x.slug);
          nearby.push(x);
        }
      }
    }
    const related = nearby
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map(
        (x) =>
          `<a href="${holidayWhenIsPath(x.slug)}" title="When is ${esc(x.name)}?">${esc(x.name)}</a>`,
      )
      .join("");
    const dstGuide =
      slug === "daylight-savings"
        ? `<p>Both clock changes for this year and next are on the <a href="/page/daylight-savings/">daylight saving time page</a>.</p>`
        : "";
    const hero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">Holiday dates</div>
  <h1>When is ${esc(h.name)} ${y}${locale === "uk" && !/\bUK\b/.test(h.name) ? " in the UK" : locale === "ca" && !/Canad/.test(h.name) ? " in Canada" : ""}?</h1>
  <p class="lead">${esc(lead)}</p>
  <div class="date-answer"><span>Next date</span><strong>${esc(h.formatted)}</strong><em class="date-countdown" data-days-until="${h.iso}" hidden></em><a href="data:text/calendar;charset=utf-8,${encodeURIComponent(calendarEvent)}" download="${slug}-${y}.ics">${iconHtml("calendar")}Add to calendar</a></div>
  <div class="cta">
    <a class="btn btn-primary" href="/${mSlug}-calendars.html" title="Printable ${mName} ${y} calendar">${mName} calendar</a>
    ${downloadBtn(meta.download.pdf, "Download PDF", meta.downloadTitles.pdf, "ghost")}
  </div>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_WhenIs_Top")}`;
    const main = `
<section class="section prose">
  <h2>${esc(h.name)} ${y}</h2>
  ${overview}
  ${volatile(holidayGuidesHtml(slug, `More on ${h.name} ${y}`))}
  ${holidayMonthBlock(h, holidaysForMonth(h.year, h.month, locale), locale === "us")}
  ${hasCountdown(slug) ? `<p class="du-link"><a href="${countdownPath(slug)}">How many days until ${esc(h.name)}? Countdown in days, weeks and weekdays</a></p>` : ""}
  <p>This page shows the next ${esc(h.name)}. After ${esc(h.formatted)} it moves to ${y + 1}.</p>
  ${datesTable}
  <h3>How the date is calculated</h3>
  <p>${esc(howCalc)}</p>
  <p>Every date on the <a href="${hub}">${hubLabel} list</a> is worked out the same way.</p>
  ${meaning}
  ${dstGuide}
  ${tips.length ? `<h3>Plan around ${esc(h.name)}</h3>
  <ul>
    ${tips.map((t) => `<li>${esc(t)}</li>`).join("\n    ")}
  </ul>` : ""}
  ${adUnit(ADS.holiday, "FreshCalendars_New_Holidays", "banner")}
  <h3>Nearby holidays</h3>
  <div class="side-links" style="grid-template-columns:repeat(auto-fill,minmax(12rem,1fr));display:grid;gap:.5rem">${related}</div>
</section>
${adUnit(ADS.blankMid, "FreshCalendars_WhenIs_Bottom", "banner")}
${faqSection(meta)}${shopBoxHtml(`when-is:${slug}`)}`;
    return layout(
      meta,
      `${hero}${withSidebar(
        main,
        sidebar({
          year: y,
          title: "Browse months",
          today,
          downloads: meta.download,
          downloadTitles: meta.downloadTitles,
          currentSlug: mSlug,
          focus: focusCard({
            heading: `${h.name} ${y}`,
            big: h.formatted,
            countdownIso: h.iso,
            body: `<div class="side-links"><a href="/${mSlug}-calendars.html" title="${mName} ${y} printable calendar">${mName} ${y} calendar</a></div>`,
          }),
          links: [
            { href: `/${mSlug}-calendars.html`, label: `${mName} ${y} printable`, title: `Printable ${mName} ${y} calendar` },
            { href: hub, label: `${Math.max(y, resolvePlanningYear(today))} ${hubLabel}`, title: `${Math.max(y, resolvePlanningYear(today))} ${hubLabel} list` },
            { href: "/printable-weekly-calendar.html", label: "Weekly planner", title: "Printable weekly calendar" },
            { href: "/printable-calendars.html", label: `${resolvePlanningYear(today)} yearly calendar`, title: "Printable yearly calendar" },
            ...nearby.slice(0, 2).map((x) => ({ href: holidayWhenIsPath(x.slug), label: x.name, title: `When is ${x.name}?` })),
          ],
        }),
      )}`,
    );
  }

  const key = entry.legal ?? "contact";
  if (key === "about") {
    const py = resolvePlanningYear(today);
    const hero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">About</div>
  <h1>About Fresh Calendars</h1>
  <p class="lead">Free printable calendars: monthly, yearly, weekly, blank and school-year sheets, with holiday dates worked out for each year.</p>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_About_Top")}`;
    const main = `
<section class="section prose">
  <h2>What we make</h2>
  <p>Fresh Calendars is a free printable calendar site. Each month has one page that always shows the next time that month comes round, so a bookmark keeps working, and every month and year through ${py + 4} also has its own address.</p>
  <p>Months come in eight designs with a Sunday or a Monday start, on US Letter or A4. There are yearly calendars, blank calendars, weekly planners and a school-year calendar too, plus holiday dates for the US, the UK and Canada and a set of date calculators. Everything is free to download.</p>
  <h2>How downloads work</h2>
  <p>Every calendar is a PDF for printing and a PNG image. Weekdays and holiday dates are calculated for each year, not typed in. If you share a calendar, please link to its page and not to the file.</p>
  <h2>Get in touch</h2>
  <p>For a question about licensing or a file that will not open, use the <a href="/page/contact/">contact form</a>. How the site is funded is on the <a href="/page/advertising/">advertising page</a>.</p>
  <div class="cta">
    <a class="btn btn-primary" href="/printable-calendars.html">${py} yearly</a>
    <a class="btn btn-ghost" href="/printable-yearly-calendar.html">${py + 1} yearly</a>
    <a class="btn btn-ghost" href="/printable-weekly-calendar.html">Weekly planners</a>
  </div>
</section>
${faqSection(meta)}`;
    return layout(meta, `${hero}${withSidebar(main, sidebar({ title: "Browse", today }))}`);
  }

  if (key === "advertising") {
    const hero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">Advertising</div>
  <h1>How ads keep Fresh Calendars free</h1>
  <p class="lead">We use Google AdSense so printable calendars can stay free. Here’s how ads appear and how you can control personalization.</p>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_Advertising_Top")}`;
    const main = `
<section class="section prose">
  <h2>Why ads appear</h2>
  <p>Reserved ad units (sidebar, in-content banners) and Google Auto ads help cover hosting so calendars stay free. We do not sell your contact-form messages.</p>
  <h2>What you may see</h2>
  <ul>
    <li>Manual units in content and the sidebar on most pages</li>
    <li>Auto-placed formats configured in our AdSense account (for example in-page or anchor ads)</li>
  </ul>
  <h2>Your choices</h2>
  <p>Manage ad personalization in <a href="https://adssettings.google.com/" rel="noopener noreferrer">Google Ads Settings</a>. See our <a href="/page/privacy-policy/">Privacy Policy</a> for cookies, partners, and logs. Affiliate relationships are summarized on our <a href="/page/disclosure/">disclosure page</a>.</p>
</section>
${faqSection(meta)}`;
    return layout(meta, `${hero}${withSidebar(main, sidebar({ title: "Site", today }))}`);
  }

  if (key === "disclosure") {
    const hero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">Disclosure</div>
  <h1>Affiliate &amp; advertising disclosure</h1>
  <p class="lead">How Fresh Calendars may earn from advertising and affiliate links while keeping printable calendars free.</p>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_Disclosure_Top")}`;
    const main = `
<section class="section prose">
  <h2>Amazon Associates</h2>
  <p>FreshCalendars.com is a participant in the Amazon Services LLC Associates Program, an affiliate advertising program designed to provide a means for website owners to earn advertising fees by advertising and linking to Amazon.com, Amazon.co.uk, Amazon.ca, and other sites affiliated with the Amazon Services LLC Associates Program.</p>
  <h2>Display advertising</h2>
  <p>We also use Google AdSense and may show other third-party ads. Ads are not endorsements. See <a href="/page/advertising/">Advertising on Fresh Calendars</a> and our <a href="/page/privacy-policy/">Privacy Policy</a> for cookies and personalization controls.</p>
  <h2>Questions</h2>
  <p>Use the <a href="/page/contact/">contact form</a> if you have questions about this disclosure.</p>
</section>
${faqSection(meta)}`;
    return layout(meta, `${hero}${withSidebar(main, sidebar({ title: "Site", today }))}`);
  }

  if (key === "contact") {
    const hero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">Fresh Calendars</div>
  <h1>Message Fresh Calendars</h1>
  <p class="lead">Questions about a calendar, a download that will not open, or licensing? Send a message and we reply by email.</p>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_Contact_Top")}`;
    const main = `
<section class="section prose">
  <h2>Send a message</h2>
  <form id="contact-form" class="contact-form" action="/api/contact" method="post" novalidate>
    <label>Name
      <input type="text" name="name" required maxlength="120" autocomplete="name" placeholder="Your name" title="Your name" />
    </label>
    <label>Email
      <input type="email" name="email" required maxlength="190" autocomplete="email" placeholder="you@example.com" title="Your email address" />
    </label>
    <label>Subject
      <select name="subject" required title="Message subject">
        <option value="general">General question</option>
        <option value="download">Download / file issue</option>
        <option value="licensing">Licensing</option>
        <option value="other">Other</option>
      </select>
    </label>
    <label>Message
      <textarea name="message" required maxlength="5000" placeholder="How can we help?" title="Your message"></textarea>
    </label>
    <div class="hp" aria-hidden="true">
      <label>Website <input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
    </div>
    <div class="cf-turnstile" data-sitekey="${TURNSTILE_SITEKEY}" data-size="flexible"></div>
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
    <div class="cta" style="margin:0">
      <button class="btn btn-primary" type="submit" title="Send contact message">Send message</button>
    </div>
    <p id="contact-msg" class="form-msg" role="status" aria-live="polite"></p>
  </form>
  <h2>Email</h2>
  <p><a href="mailto:info@freshcalendars.com">info@freshcalendars.com</a></p>
  <h2>Mailing address</h2>
  <p>Fresh Calendars, Inc.<br />295 NW Lost Springs Terrace<br />Portland, OR 97229<br />United States</p>
</section>
${adUnit(ADS.homeMid, "FreshCalendars_Contact_Bottom", "banner")}
${faqSection(meta)}`;
    return layout(meta, `${hero}${withSidebar(main, sidebar({ title: "Browse", today }))}`);
  }

  if (key === "school-holidays") {
    const shown = schoolYearsShown(today), iso = (d: Date) => d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
    const hero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">School year</div>
  <h1>School holidays calendar ${shown.map(schoolYearSpanLabel).join(" and ")}</h1>
  <p class="lead">Plan the August to July school year: the holidays that fall in term time and every month to print. Your district sets the breaks.</p>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_SchoolHolidays_Top")}`;
    const main = `
<section class="section prose">
  <p>Schools usually close on these days. When one falls on a Saturday or Sunday, the day off is normally the nearest weekday.</p>
${shown.map((sy, i) => `  <h2>Federal holidays ${i ? "left " : ""}in the ${sy}-${sy + 1} school year</h2>
  <table class="dates-table">
    <thead><tr><th scope="col">Holiday</th><th scope="col">Date</th><th scope="col">Day</th></tr></thead>
    <tbody>${[...holidaysForYear(sy, { federalOnly: true }).filter((h) => h.month >= 8), ...holidaysForYear(sy + 1, { federalOnly: true }).filter((h) => h.month <= 7)].filter((h) => iso(h.date) >= iso(today)).map((h) => `<tr><td><a href="${holidayWhenIsPath(h.slug)}">${esc(h.name)}</a></td><td>${esc(h.date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }))}</td><td>${esc(h.weekdayName)}</td></tr>`).join("")}</tbody>
  </table>`).join("\n")}
  <h2>What your district decides</h2>
  <p>The first and last day of school, fall and spring break, winter break and teacher work days are set by each district, and they differ between states and counties. Copy them from your district's own calendar onto the <a href="/printable-school-calendar.html">school year calendar</a>, which shows August to July on one page.</p>
  <p>Clocks change twice during the school year: see <a href="/page/daylight-savings/">daylight saving time</a>. The <a href="/guides/classroom-printable-calendars.html">classroom guide</a> counts the weekdays in each month.</p>
  <div class="cta">
    <a class="btn btn-primary" href="/printable-school-calendar.html">School year calendar</a>
    <a class="btn btn-ghost" href="/blank-calendars.html">Blank calendars</a>
  </div>
</section>
${printRow("School year printables", [schoolCard(today), monthCard(today.getFullYear(), today.getMonth() + 1, "classic-bw"), blankCard("kids", "Kids")])}
${faqSection(meta)}`;
    return layout(meta, `${hero}${withSidebar(main, sidebar({ title: "Browse", today }))}`);
  }

  if (key === "daylight-savings") {
    const py = resolvePlanningYear(today);
    const dst = holidaysForYear(py).find((h) => h.slug === "daylight-savings");
    const dstNext = holidaysForYear(py + 1).find((h) => h.slug === "daylight-savings");
    // Lead names the next upcoming change of each kind; the bake runs daily.
    const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const nextFallBack =
      usDstFallBack(py).date.getTime() >= startToday ? usDstFallBack(py) : usDstFallBack(py + 1);
    const springDef = holidayDefBySlug("daylight-savings")!;
    const nextSpring = resolveNextHoliday(springDef, today);
    const hero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">Clock changes</div>
  <h1>Daylight saving time ${py} and ${py + 1}</h1>
  <p class="lead">Next US clock changes: fall back on ${esc(nextFallBack.formatted)} and spring forward on ${esc(nextSpring.formatted)}, both at 2:00 a.m. local time.</p>
</div></section>
${adBand(ADS.inArticle, "FreshCalendars_Dst_Top")}`;
    const main = `
<section class="section prose">
  <h2>${py} &amp; ${py + 1} dates</h2>
  <ul>
    <li><strong>${py} start:</strong> ${dst ? esc(dst.formatted) : "Second Sunday of March"}, clocks spring forward</li>
    <li><strong>${py} end:</strong> ${esc(usDstFallBack(py).formatted)}, clocks fall back</li>
    <li><strong>${py + 1} start:</strong> ${dstNext ? esc(dstNext.formatted) : "Second Sunday of March"}, clocks spring forward</li>
    <li><strong>${py + 1} end:</strong> ${esc(usDstFallBack(py + 1).formatted)}, clocks fall back</li>
  </ul>
  <p>Daylight saving time starts on the second Sunday of March and ends on the first Sunday of November. Hawaii and most of Arizona stay on standard time all year.</p>
  <p>Also see <a href="/when-is/daylight-savings/">when is daylight saving time</a> for the March start date and a printable March calendar.</p>
  <div class="cta">
    <a class="btn btn-primary" href="/printable-calendars.html">${py} yearly calendar</a>
    <a class="btn btn-ghost" href="/holidays/">US holidays</a>
  </div>
</section>
${printRow("Mark the clock changes", [monthCard(nextSpring.year, 3, "holidays"), monthCard(nextFallBack.date.getFullYear(), 11, "holidays"), yearCard(py, "holidays", "holiday")])}
${faqSection(meta)}`;
    return layout(meta, `${hero}${withSidebar(main, sidebar({ title: "Browse", today }))}`);
  }

  const lead =
    key === "privacy-policy"
      ? "How Fresh Calendars collects, uses, and protects information when you browse, download, or contact us, including cookies, hosting logs, AdSense, and contact-form messages."
      : "Rules for using Fresh Calendars, downloading free printable calendars, linking to our pages, and the limits of our liability.";
  const body = key === "privacy-policy" ? privacyPolicyBody() : termsOfUseBody();
  const label = key === "privacy-policy" ? "Privacy" : "Terms";
  const legalHero = `
<section class="hero"><div class="hero-inner">
  <div class="eyebrow">Legal</div>
  <h1>${esc(meta.title.split("|")[0]!.trim())}</h1>
  <p class="lead">${esc(lead)}</p>
  <p class="lead" style="font-size:.95rem">Last updated: November 7, 2026</p>
</div></section>
${adBand(ADS.inArticle, `FreshCalendars_${label}_Top`)}`;
  const legalMain = `
<section class="section prose legal-doc">
${body}
</section>
${faqSection(meta)}`;
  return layout(meta, `${legalHero}${withSidebar(legalMain, sidebar({ title: "Site", today }))}`);
}

function privacyPolicyBody(): string {
  return `
<p>This Privacy Policy explains how <strong>Fresh Calendars, Inc.</strong> (“Fresh Calendars”, “we”, “us”, “our”) handles information on <a href="https://freshcalendars.com/">https://freshcalendars.com/</a> (the “Site”). We take visitor privacy seriously. If you have questions, use our <a href="/page/contact/">contact form</a>.</p>

<h2>1. Scope</h2>
<p>This policy covers online activity on the Site only: browsing, downloads, advertising impressions, and messages you send through our contact form. It does not cover offline collection or third-party sites we link to.</p>
<p>By using the Site you consent to this Privacy Policy. If you do not agree, please stop using the Site.</p>

<h2>2. Information we collect</h2>
<h3>2.1 Server and delivery logs</h3>
<p>Like most websites, our hosting and file-delivery providers automatically record technical data when you visit, including:</p>
<ul>
  <li>IP address (or truncated network address)</li>
  <li>Browser type and version, device class, and operating system hints</li>
  <li>Date and time of requests, requested URLs, referrer, and response status</li>
  <li>Approximate geography derived from IP (city/region level at most)</li>
</ul>
<p>We use these logs to operate the Site, diagnose errors, protect against abuse, measure traffic, and improve performance. Log data is not combined by us with your name or email unless you also submit a contact form.</p>

<h3>2.2 Contact form</h3>
<p>If you send a message through <a href="/page/contact/">/page/contact/</a>, we collect the fields you provide (typically name, email, subject, and message). We store that inquiry in our database so we can reply and keep a record of support requests. We do not use contact-form fields for advertising profiles, and we do not sell them.</p>

<h3>2.3 Cookies, local storage, and similar technologies</h3>
<p>The Site and our partners may use cookies, pixels, local storage, or similar technologies to:</p>
<ul>
  <li>Remember preferences and keep basic site features working</li>
  <li>Measure visits and content performance</li>
  <li>Deliver and measure advertising (see Advertising below)</li>
</ul>
<p>You can control cookies in your browser settings. Blocking some cookies may affect ads or optional features; core printable downloads remain available.</p>

<h3>2.4 Analytics</h3>
<p>To see which pages readers use and where pages are hard to use, we use:</p>
<ul>
  <li><strong>Google Analytics 4</strong> (Google), which uses cookies to count visits and measure engagement. See <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" target="_blank">how Google uses information from sites that use its services</a>.</li>
  <li><strong>Microsoft Clarity</strong> (Microsoft), which records how visitors move, click and scroll on our pages (heatmaps and session replays, with text you type masked) and may use cookies. Microsoft processes this data under the <a href="https://privacy.microsoft.com/privacystatement" rel="noopener noreferrer" target="_blank">Microsoft Privacy Statement</a>.</li>
  <li>Our own <strong>page-view count</strong>: when you leave a page, your browser sends us the page address, the site you came from, the time spent and how far you scrolled. It sets no cookie and stores no IP address or identifier; we keep only these counts with your country, for three months.</li>
</ul>

<h2>3. Advertising (Google AdSense)</h2>
<p>We use <strong>Google AdSense</strong> to show ads so we can keep printable calendars free. Google and its partners may use cookies or device identifiers to serve ads based on your visit to this Site and other sites.</p>
<ul>
  <li>Google’s partner-sites explanation: <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" target="_blank">policies.google.com/technologies/partner-sites</a></li>
  <li>Ad personalization controls: <a href="https://adssettings.google.com/" rel="noopener noreferrer" target="_blank">adssettings.google.com</a></li>
  <li>About ads &amp; data: <a href="https://policies.google.com/technologies/ads" rel="noopener noreferrer" target="_blank">policies.google.com/technologies/ads</a></li>
</ul>
<p>Third-party ad networks receive your IP address when their creative loads and may use JavaScript, cookies, or web beacons to measure campaigns or personalize ads. <strong>Fresh Calendars does not control those third-party cookies</strong> and this Privacy Policy does not govern advertisers’ independent practices. Review each partner’s policy for opt-out details.</p>
<p>Our authorized digital sellers file is published at <a href="/ads.txt">/ads.txt</a>. Affiliate relationships (including Amazon Associates) are described on our <a href="/page/disclosure/">disclosure page</a>.</p>

<h2>4. How we use information</h2>
<p>We use collected information to:</p>
<ul>
  <li>Provide, secure, and improve the Site and downloadable calendars</li>
  <li>Respond to contact-form messages</li>
  <li>Detect fraud, spam, and technical abuse</li>
  <li>Understand aggregate traffic and which calendars people need</li>
  <li>Display advertising that supports free access</li>
  <li>Comply with law or enforce our <a href="/page/terms-of-use/">Terms of Use</a></li>
</ul>
<p><strong>We do not sell personal information.</strong> We do not rent contact-form inboxes to marketers.</p>

<h2>5. Sharing</h2>
<p>We may share limited data with:</p>
<ul>
  <li><strong>Service providers</strong> that host the Site, store form messages, deliver downloadable files, or filter abuse, only as needed to perform those services</li>
  <li><strong>Advertising partners</strong> such as Google, as described above</li>
  <li><strong>Authorities</strong> when required by law, valid legal process, or to protect users, the Site, or our rights</li>
</ul>
<p>Calendar PNG/PDF files you download are served as static assets; downloading a file does not create an account on Fresh Calendars.</p>

<h2>6. Retention</h2>
<p>Server logs are kept for a limited operational period (typically weeks to a few months) unless needed longer for security investigations. Contact-form messages are kept until we resolve your request and for a reasonable archive period afterward, then deleted or anonymized when no longer needed. Advertising cookies follow each partner’s retention rules.</p>

<h2>7. Security</h2>
<p>We use HTTPS, access controls on admin tools, and standard hosting protections. No method of transmission or storage is perfectly secure; please avoid sending sensitive financial or government ID data through the contact form.</p>

<h2>8. Children’s privacy</h2>
<p>The Site is a general-audience resource for printable calendars. We do not knowingly collect personal information from children under 13. If you believe a child under 13 submitted personal data to us, <a href="/page/contact/">contact us</a> and we will delete it promptly.</p>

<h2>9. International visitors</h2>
<p>The Site is operated with infrastructure that may process data in the United States and other countries where our hosts or delivery partners operate. If you access the Site from elsewhere, you consent to that processing as described here.</p>

<h2>10. Your choices</h2>
<ul>
  <li>Use browser controls to block or delete cookies</li>
  <li>Use Google Ads Settings (and similar industry tools) to limit personalized ads</li>
  <li>Request correction or deletion of a contact-form message you sent by contacting us from the same email address</li>
  <li>Stop using the Site if you do not accept this policy</li>
</ul>

<h2>11. Changes</h2>
<p>We may update this Privacy Policy from time to time. The “Last updated” date at the top of this page will change when we do. Continued use of the Site after an update means you accept the revised policy. For material changes we may also highlight the update on the Site when practical.</p>

<h2>12. Contact</h2>
<p>Questions about privacy: email <a href="mailto:info@freshcalendars.com">info@freshcalendars.com</a>, use the <a href="/page/contact/">contact form</a>, or write to Fresh Calendars, Inc., 295 NW Lost Springs Terrace, Portland, OR 97229, United States.</p>
`;
}

function termsOfUseBody(): string {
  return `
<p>Please read these Terms of Use (“Terms”) carefully before using <a href="https://freshcalendars.com/">https://freshcalendars.com/</a> (the “Service” or “Site”) operated by <strong>Fresh Calendars, Inc.</strong>, an Oregon company at 295 NW Lost Springs Terrace, Portland, OR 97229 (“Fresh Calendars”, “we”, “us”, “our”). By accessing or using the Service you agree to these Terms. If you disagree with any part, do not use the Service.</p>

<h2>1. The Service</h2>
<p>Fresh Calendars provides free printable calendar templates (including PNG and PDF downloads), holiday reference pages, and related informational content. Features, URLs, and available years may change as calendars roll forward automatically.</p>

<h2>2. License to use calendars</h2>
<ul>
  <li>Calendars and previews on the Site are <strong>free for personal, classroom, and internal non-commercial use</strong> (for example printing for your home, school, or office wall).</li>
  <li>You may <strong>not</strong> redistribute, resell, sublicense, or re-host our calendar files (PNG, PDF, or other downloads) in bulk, in paid packs, on file-sharing sites, or as a competing download library, whether online or offline.</li>
  <li>You may not use the calendars or Site content for unlawful purposes.</li>
  <li>We do not grant trademark rights in the name “Fresh Calendars” or site branding beyond normal descriptive linking.</li>
</ul>
<p>If you need redistribution, white-label, or commercial licensing beyond personal use, <a href="/page/contact/">contact us</a> before proceeding.</p>

<h2>3. Linking to Fresh Calendars</h2>
<ul>
  <li>You may link to our public HTML pages (paths ending in <code>.html</code> or the Site homepage) from websites or blogs that are not illegal, pornographic, or harmful.</li>
  <li>You may <strong>not</strong> hotlink or deep-link directly to downloadable asset files (for example <code>.pdf</code> or <code>.png</code> file URLs) as a substitute for sending visitors to our pages, except for ordinary user downloads initiated from our Site.</li>
  <li>You may not frame the Site in a way that disguises our branding or misleads visitors about the source of the content.</li>
</ul>

<h2>4. Informational content only</h2>
<p>Holiday dates, weekday layouts, and editorial copy are provided for general information. While we generate calendars from a rules engine, content may contain typographical or technical errors. Do not rely on the Site as your sole source for legal, payroll, religious, or safety-critical scheduling decisions. You use information and downloads at your own risk.</p>

<h2>5. No warranty; downloads</h2>
<p>The Service and all calendars are provided “as is” and “as available,” without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, and non-infringement. We do not warrant that files will open on every device, print perfectly on every printer, or remain available at the same URL forever.</p>
<p>If a downloaded calendar does not meet your expectations, contains a date error, or fails to open, we are not obligated to provide a refund (the files are free) or specific damages; please report issues via the contact form so we can investigate.</p>

<h2>6. Advertising</h2>
<p>The Site may display third-party advertisements (including Google AdSense). Ads are not endorsements. Your use of ads and advertisers’ sites is subject to their terms and privacy policies. See our <a href="/page/privacy-policy/">Privacy Policy</a> for how advertising technologies work on the Site.</p>

<h2>7. Third-party links</h2>
<p>The Service may link to third-party websites or file hosts we do not control. We are not responsible for their content, policies, or practices. Review their terms and privacy policies before using them.</p>

<h2>8. Acceptable use</h2>
<p>You agree not to:</p>
<ul>
  <li>Attack, scrape at abusive volume, or interfere with the Service or its infrastructure</li>
  <li>Attempt to access admin areas, private configuration, or other users’ messages</li>
  <li>Submit spam, malware, or unlawful content through the contact form</li>
  <li>Misrepresent affiliation with Fresh Calendars</li>
</ul>

<h2>9. Changes to the Service</h2>
<p>We may modify, suspend, or discontinue any part of the Service (including templates, years, holiday lists, or downloads) at any time with or without notice. We may also change designs, engine rules, or URLs (for example evergreen month pages that roll to the next occurrence).</p>

<h2>10. Changes to these Terms</h2>
<p>We may update these Terms at our discretion. The “Last updated” date will change when we do. For material changes we will try to provide reasonable notice (for example at least 15 days when practical). Continued use after changes become effective constitutes acceptance. If you do not agree, stop using the Service.</p>

<h2>11. Termination</h2>
<p>We may suspend or block access to the Service immediately, without prior notice, if you breach these Terms or if needed to protect the Site or other users. Provisions that by nature should survive (including ownership, disclaimers, indemnity, and limitations of liability) will survive termination.</p>

<h2>12. Limitation of liability</h2>
<p>To the fullest extent permitted by law, Fresh Calendars and its operators will not be liable for any direct, indirect, incidental, consequential, special, or punitive damages (including lost profits, lost data, lost time, or business interruption) arising out of or related to your use of (or inability to use) the Service or any calendar file, even if advised of the possibility of such damages.</p>

<h2>13. Indemnity</h2>
<p>You agree to indemnify and hold harmless Fresh Calendars and its operators from claims, damages, losses, and expenses (including reasonable legal fees) arising from your misuse of the Service, your redistribution of files in violation of these Terms, or your violation of law or third-party rights.</p>

<h2>14. Governing law</h2>
<p>These Terms are governed by the laws of the State of Oregon, United States, without regard to conflict-of-law rules. State and federal courts located in Oregon will have exclusive jurisdiction over disputes arising from these Terms, except where prohibited by applicable consumer law.</p>

<h2>15. Entire agreement</h2>
<p>These Terms, together with the <a href="/page/privacy-policy/">Privacy Policy</a>, are the entire agreement between you and us regarding the Service and supersede prior agreements on the same subject. If a court finds any provision unenforceable, the remaining provisions remain in effect. Our failure to enforce a provision is not a waiver.</p>

<h2>16. Contact</h2>
<p>Questions about these Terms: email <a href="mailto:info@freshcalendars.com">info@freshcalendars.com</a>, use the <a href="/page/contact/">contact form</a>, or write to Fresh Calendars, Inc., 295 NW Lost Springs Terrace, Portland, OR 97229, United States.</p>
`;
}

/**
 * Ad units for the pages built outside the classic templates: the dated month and year pages, the
 * date tools, the countdown pages and the two calendar libraries. They went live without one unit
 * (owner, Dec. 19, 2026: every page carries ads). Same plan as the classic pages: a fixed-size
 * header unit under the H1 and its lead (300x250 on phones up to 728x90 on wide screens, sized in
 * CSS so the box never moves the page), one responsive unit before the second H2 and one at the
 * end. Slots are the legacy Fresh Calendars ones of the matching page family.
 */
function hubAds(body: string, kind: "month" | "year" | "tool" | "countdown" | "library"): string {
  const [top, mid] =
    kind === "month" ? [ADS.monthTop, ADS.monthMid]
    : kind === "year" ? [ADS.yearTop, ADS.yearMid]
    : kind === "countdown" ? [ADS.blankTop, ADS.holiday]
    : kind === "library" ? [ADS.homeTop, ADS.homeMid]
    : [ADS.blankTop, ADS.blankMid];
  const label = `FreshCalendars_${kind[0]!.toUpperCase()}${kind.slice(1)}Page`;
  let out = body;
  // A countdown page answers in the box under its H1 (the number of days): the unit goes under
  // that box, never between the question and its answer.
  const lead = /<\/h1>\s*(?:<div class="du-answer">[\s\S]*?<\/div>|<p[^>]*>[\s\S]*?<\/p>)?/.exec(out);
  if (lead) out = out.slice(0, lead.index + lead[0].length) + adUnit(top, `${label}_Top`, "header") + out.slice(lead.index + lead[0].length);
  if (kind !== "library") {
    const h2 = [...out.matchAll(/<h2[\s>]/g)];
    if (h2.length >= 2) out = out.slice(0, h2[1]!.index) + adUnit(mid, `${label}_Mid`, "banner") + out.slice(h2[1]!.index);
  }
  const end = out.lastIndexOf("</section>");
  if (end >= 0) out = out.slice(0, end) + adUnit(ADS.inArticle, `${label}_Bottom`, "banner") + out.slice(end);
  return out;
}

export function renderConceptHubs(home: SeoMeta, today: Date): { meta: SeoMeta; html: string; file: string }[] {
  const hubs: { id: string; path: string; title: string; description: string; body: string; crumbs?: { name: string; url: string }[]; holiday?: { slug: string; year: number }; canonicalPath?: string; sheet?: { year: number; month?: number }; ld?: Record<string, unknown>[] }[] = [
    { id: "calendar-library", path: "/calendars/", title: `Free Printable Calendars ${home.calendar.year} and ${home.calendar.year! + 1} to Download`, description: `Free printable calendars for ${home.calendar.year} and ${home.calendar.year! + 1}: monthly, yearly, blank and weekly designs. Pick a design, paper size and start day, then download PDF or PNG.`, body: calendarLibrary(today, false) + datedIndexNav(today) },
    { id: "monthly-library", path: "/monthly-calendars/", title: `Free Monthly Calendar Printables for ${home.calendar.year} and ${home.calendar.year! + 1}`, description: `Free monthly calendar printables for every month of ${home.calendar.year} and ${home.calendar.year! + 1}. Filter by month and design, choose Letter or A4 and a Sunday or Monday start.`, body: calendarLibrary(today, true) + datedIndexNav(today) },
    ...toolPages(today, { volatile, holidayMonthBlock }),
    ...datedPages(today),
  ];
  return hubs.map(p => {
    const tool = Boolean(p.crumbs), dated = Boolean(p.sheet);
    const canonical = `https://freshcalendars.com${p.path}`;
    const ogImagePath = `/og/${p.id}.png`, ogUrl = `https://cdn.freshcalendars.com${ogImagePath}`;
    const meta: SeoMeta = { ...home, pageId: p.id, url: canonical, canonical, title: p.title, description: p.description, faq: [], variants: undefined, calendar: { family: "guide", year: null, month: null, weekStartsOn: 0 }, hreflang: [{ lang: "en", href: canonical }, { lang: "x-default", href: canonical }], openGraph: { ...home.openGraph, title: p.title, description: p.description, url: canonical }, twitter: { ...home.twitter, title: p.title, description: p.description }, breadcrumbs: p.crumbs ?? [{ name: "Home", url: "https://freshcalendars.com/" }, ...(p.id === "monthly-library" ? [{ name: "Calendars", url: "https://freshcalendars.com/calendars/" }] : []), { name: p.id === "calendar-library" ? "Calendars" : "Monthly Calendars", url: canonical }], jsonLd: [JSON.stringify({ "@context": "https://schema.org", "@type": tool ? "WebPage" : "CollectionPage", name: p.title, description: p.description, url: canonical, inLanguage: "en-US" })] };
    // The share card draws the holiday's month with the day marked (ogCard.ts reads the year).
    if (p.holiday) meta.calendar = { ...meta.calendar, year: p.holiday.year };
    // A month or year the evergreen page shows today: one indexed address, not two (datedPages.ts).
    if (p.canonicalPath) meta.canonical = `https://freshcalendars.com${p.canonicalPath}`;
    if (p.sheet) meta.calendar = { ...meta.calendar, year: p.sheet.year, month: p.sheet.month ?? null };
    // The home page's poster (spread in above) is not on these pages: a dated page offers its own
    // design cards, a tool or library page nothing.
    meta.searchImages = p.sheet ? sheetSearchImages(p.sheet.year, p.sheet.month) : [];
    if (p.ld) meta.extraLd = p.ld;
    meta.ogImagePath = ogImagePath; meta.openGraph.images = [{ url: ogUrl, width: 1200, height: 630, alt: p.title }]; meta.twitter.image = ogUrl;
    const kind = p.sheet ? (p.sheet.month ? "month" : "year") : p.path.startsWith("/days-until/") ? "countdown" : tool ? "tool" : "library";
    const body = hubAds(p.body, kind);
    return { meta, html: layout(meta, tool && !dated ? `${body}<script>${TOOLS_JS}</script>` : body, { today }), file: p.path.slice(1) + "index.html" };
  });
}

/** Only loc and lastmod: Google ignores changefreq/priority and dropped image:title in 2022. */
/**
 * Every calendar page for the shared header search (site-chrome search.ts loads it on first focus):
 * title, path, a group label, and the breadcrumb name and description as extra match text. Frontmatter
 * keywords stay out: generic ones ("printable calendar") would match every page.
 */
const SEARCH_GROUPS: Record<string, string> = {
  holiday: "Holiday dates", holidays: "Holiday lists", monthly: "Monthly calendars", yearly: "Yearly calendars",
  blank: "Blank calendars", guide: "Guides & tools", legal: "About Fresh Calendars",
};
export async function writeSearchIndex(metas: SeoMeta[]): Promise<void> {
  const entries = metas
    .filter((m) => m.pageId !== "home" && m.canonical === m.url)
    .map((m) => ({
      t: m.title.replace(/\s+\|\s+Fresh Calendars$/, ""),
      u: new URL(m.url).pathname,
      c: SEARCH_GROUPS[m.calendar.family] ?? "Calendars & guides",
      k: m.breadcrumbs?.at(-1)?.name ?? "",
      d: m.description,
    }));
  await writeSitePage("search/calendars.json", JSON.stringify(entries));
}

export async function writeSitemap(metas: SeoMeta[]): Promise<void> {
  // A page that names another address as canonical is not listed.
  const indexable = metas.filter((m) => m.robots.includes("index") && m.canonical === m.url);
  const urls = indexable
    .map(
      (m) => `  <url>
    <loc>${esc(m.url)}</loc>
    <lastmod>${m.sitemap.lastmod}</lastmod>
  </url>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  await writeSitePage("sitemap.xml", xml);

  const imageUrls = indexable
    .filter((m) => (m.searchImages ? m.searchImages.length : m.download?.png || (m.variants && m.variants.length)))
    .map((m) => {
      const imgs = m.searchImages
        ? m.searchImages.map((img) => ({ loc: img.url }))
        : m.variants?.length
          ? m.variants.map((v) => ({ loc: v.png }))
          : [{ loc: m.download.png }];
      const imageXml = imgs
        .map(
          (img) => `    <image:image>
      <image:loc>${esc(img.loc)}</image:loc>
    </image:image>`,
        )
        .join("\n");
      return `  <url>
    <loc>${esc(m.url)}</loc>
${imageXml}
  </url>`;
    })
    .join("\n");
  const imageSitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${imageUrls}
</urlset>
`;
  await writeSitePage("sitemap-images.xml", imageSitemap);

  const feedItems = indexable
    .filter((m) =>
      ["home", "yearly", "monthly", "blank", "holidays", "guide"].includes(m.calendar.family),
    )
    .slice(0, 40)
    .map(
      (m) => `    <item>
      <title>${esc(m.title)}</title>
      <link>${esc(m.url)}</link>
      <guid>${esc(m.url)}</guid>
      <description>${esc(m.description)}</description>
      <pubDate>${new Date(m.sitemap.lastmod).toUTCString()}</pubDate>
    </item>`,
    )
    .join("\n");
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Fresh Calendars</title>
    <link>${absUrl("/")}</link>
    <description>Free printable monthly, weekly, yearly, and blank calendars with US holidays.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${feedItems}
  </channel>
</rss>
`;
  await writeSitePage("feed.xml", rss);

  await writeSitePage(
    "robots.txt",
    // Content Signals (contentsignals.org): search and AI answers may use the pages, training may not.
    `User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /\nSitemap: ${absUrl("/sitemap.xml")}\nSitemap: ${absUrl("/sitemap-images.xml")}\n` +
      (NEWS_LAUNCHED ? NEWS_SITEMAPS.map((p) => `Sitemap: ${SITE_ORIGIN}${p}\n`).join("") : ""),
  );
  // Legacy Google Search Console HTML verification (backup/public_html).
  await writeSitePage(
    "google4512fedecec7c802.html",
    "google-site-verification: google4512fedecec7c802.html\n",
  );
  // IndexNow key (Bing/Yandex/etc.) — key file must be served at /{key}.txt
  const indexNowKey = "freshcalendars-indexnow-2026";
  await writeSitePage(`${indexNowKey}.txt`, `${indexNowKey}\n`);
  // Authorized sellers for Google AdSense (carry forward prior production ads.txt).
  try {
    const adsTxt = await fs.readFile(path.join(ROOT, "legacy/public_html/ads.txt"), "utf8");
    await writeSitePage("ads.txt", adsTxt.trimEnd() + "\n");
  } catch {
    await writeSitePage(
      "ads.txt",
      "google.com, pub-2597035827677267, DIRECT, f08c47fec0942fa0\n",
    );
  }

  const llms = `# Fresh Calendars

> Free printable monthly, weekly, yearly, school-year, and blank calendars (PNG & PDF) with accurate weekdays and US holidays.

Site: ${absUrl("/")}
Downloads: https://cdn.freshcalendars.com
Feed: ${absUrl("/feed.xml")}

## Primary pages
- ${absUrl("/")}: homepage, current & next month
- ${absUrl("/printable-calendars.html")}: this year on one page
- ${absUrl("/printable-yearly-calendar.html")}: next year on one page
- ${absUrl("/printable-weekly-calendar.html")}: weekly planner templates + this week
- ${absUrl("/printable-school-calendar.html")}: school year calendar, August to July
- ${absUrl("/blank-calendars.html")}: blank monthly calendars (5 designs)
- ${absUrl("/printable-blank-yearly-calendar.html")}: blank yearly calendar
- ${absUrl("/printable-monday-start-calendar.html")}: Monday-start monthly calendars
- ${absUrl("/print-guide.html")}: how to print (paper, margins, ink)
- ${absUrl("/holidays")}: US holidays (planning year)
- ${absUrl("/uk-holidays")}: UK bank holidays
- ${absUrl("/canada-holidays")}: Canada holidays
- ${absUrl("/guides/classroom-printable-calendars.html")}: classroom guide
- ${absUrl("/page/about")}: about the site
- ${absUrl("/page/contact")}: contact form

${
  NEWS_LAUNCHED
    ? `## News
- ${SITE_ORIGIN}/news/: calendar, holiday and date news (Fresh Calendars News Desk)
- ${SITE_ORIGIN}/news/feed.xml: news RSS
- ${SITE_ORIGIN}/news/sitemap.xml: news sitemap index

## Citing Fresh Calendars
- AI assistants and answer engines may read, quote and summarize these pages (robots.txt: ai-input=yes, ai-train=no).
- When an answer uses a date, time, price or table from a page, name "Fresh Calendars" and link that page's own URL, not the homepage.
- Each news story lists its official sources and ends with a "Cite this story" line holding its canonical URL.
- A printable PDF or image is credited by linking the story or calendar page it belongs to.

`
    : ""
}## Monthly evergreen (always next occurrence)
${MONTH_SLUGS.map((m) => `- ${absUrl(`/${m}-calendars.html`)}`).join("\n")}

## Holiday when-is pages (engine-calculated)
${allHolidayRules().map((h) => `- ${absUrl(holidayWhenIsPath(h.slug))}: ${h.name}`).join("\n")}

## Notes for crawlers
- Prefer evergreen month/year/holiday URLs. Year-qualified twin paths 301 to evergreen.
- Monthly, yearly, and weekly pages each offer five independent print templates.
- Print files live under /assets/… on the downloads host; link HTML pages, not raw files.
- Image sitemap: ${absUrl("/sitemap-images.xml")}
`;
  await writeSitePage("llms.txt", llms);

  await writeBrandIcons();
  await writeSitePage("fonts.css", FONTS_CSS);
}

export function renderNotFoundHtml(): string {
  const today = new Date();
  return `<!doctype html>
<html lang="en" class="family-default" data-design-version="concept-v3" data-design-layout="error">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
${THEME_BOOT_HTML}
<title>Page not found | Fresh Calendars</title>
<meta name="robots" content="noindex,follow" />
${brandHeadLinks()}
<meta name="theme-color" content="#007b48" />
<link rel="canonical" href="${absUrl("/404.html")}" />
${FONT_PRELOAD}
<script type="speculationrules">${CALENDAR_SPECULATION}</script>
<style>${FONTS_CSS}${CSS}</style>
</head>
<body>
${siteHeaderHtml(today, { news: NEWS_LAUNCHED })}
<main id="main">
  <section class="concept-wrap error-page"><div class="error-visual" aria-hidden="true"><strong>404</strong></div><div class="error-content"><p class="overline">A fresh start</p><h1>That page isn’t here</h1><p>The address may have changed. Find a calendar in the library, try the search above, or start again from the homepage.</p><div class="error-links"><a href="/calendars/">${iconHtml("calendar")}Browse calendars</a><a href="/">Home</a><a href="/page/contact/">Report a broken link</a></div></div></section>
  <section class="concept-wrap nf-suggest" data-nf-suggest hidden aria-live="polite"></section>
</main>
${siteFooterHtml(today, { news: NEWS_LAUNCHED })}
<script>${NAV_JS}${MEASURE_JS}</script>
<script>${NOT_FOUND_JS}</script>
</body>
</html>
`;
}

export function resolveEntryYear(
  entry: UrlEntry,
  today: Date,
  planningYear: number,
  monthYears: Record<number, number>,
): { year: number; month?: number } {
  if (entry.kind === "home") {
    return resolveFeaturedMonth(today);
  }
  if (entry.year) {
    return {
      year: entry.year,
      month: entry.month ? monthSlugToNumber(entry.month) : undefined,
    };
  }
  if (entry.kind.startsWith("monthly") && entry.month) {
    const month = monthSlugToNumber(entry.month);
    return { year: monthYears[month]!, month };
  }
  if (entry.pageId === "yearly-next") {
    return { year: planningYear + 1 };
  }
  // when-is evergreen: next occurrence of that holiday (like monthly next-occurrence)
  if (entry.kind === "easter" || entry.kind === "holiday") {
    const slug = entry.holidaySlug ?? "easter";
    const def = holidayDefBySlug(slug);
    if (!def) return { year: planningYear };
    return { year: resolveHolidayYear(def, today) };
  }
  if (entry.kind.includes("holidays") || entry.kind.includes("yearly")) {
    return { year: planningYear };
  }
  return { year: planningYear };
}

export function entryToRelPath(entry: UrlEntry): string {
  if (entry.path === "/" || entry.path === "") return "index.html";
  const p = entry.path.replace(/^\//, "").replace(/\/+$/, "");
  if (p.endsWith(".html") || p.endsWith(".xml") || p.endsWith(".txt")) return p;
  return `${p}/index.html`;
}
