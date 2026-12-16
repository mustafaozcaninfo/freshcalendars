/**
 * AdSense for /news/ only: the six Fresh_News units. The calendar site keeps its own slots in
 * @freshcalendars/site-chrome; these IDs must not be reused there.
 *
 * Placement rules (SEO-HARITASI-TAM.md §01 l.214, l.314, enforced by 01-ADS-CENTER in
 * scripts/news-seo-audit.mjs): one labeled top unit under the breadcrumb on every page, nothing else
 * inside the centerpiece (H1, lede, hero, key points and the first two prose sections), every
 * unit labeled and its height reserved, at most six per page, none on policy pages. Stories also
 * carry one fixed-size banner above the headline (owner's decision, 2026-10-28; docs/NEWS-ADS.md)
 * and one fixed-size square right under it (owner's decision, 2026-12-16).
 *
 * Ads are on by default so the VPS cron build matches local builds; NEWS_ADS=0 turns them off.
 * Unit IDs live in ./ad-units.mjs (shared with the in-article rehype plugin).
 */
import { ADS_ENABLED, NEWS_AD_CLIENT, NEWS_AD_RULES, NEWS_AD_UNITS } from "./ad-units.mjs";

export { ADS_ENABLED, NEWS_AD_RULES, NEWS_AD_UNITS };
export const ADSENSE_CLIENT = NEWS_AD_CLIENT;
export type NewsAdUnit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/** Hosts AdSense contacts first; preconnected in <head> so the late load costs no handshakes. */
export const AD_ORIGINS = {
  preconnect: ["https://pagead2.googlesyndication.com"],
  dnsPrefetch: ["https://googleads.g.doubleclick.net", "https://tpc.googlesyndication.com"],
};

/**
 * Loader, appended to the existing nav inline script at the end of <body> (the page keeps ≤2
 * inline scripts and no external <script src>). It injects adsbygoogle.js once the page has
 * painted: at the load event or 2.5 s after parsing, whichever comes first, then when the main
 * thread is idle (at most 1 s later), so the script never competes with the hero image, fonts or
 * first input; units pushed earlier wait in the adsbygoogle queue. It requests each visible unit as it nears the screen
 * (NEWS_AD_RULES.lazyMargin). Unfilled units collapse only while off screen (no layout shift in
 * view). Units hidden by CSS (the sidebar on phones) are never requested. No ?client= on the script, so account-level Auto ads cannot
 * inject unplanned units. data-overlays="bottom" keeps anchor ads at the bottom of the screen:
 * a top anchor pads <body> by its height and pushes the whole page down (CLS).
 */
export const ADS_LOADER_JS = `
(function(){
  var slots=[].slice.call(document.querySelectorAll('.ad-slot ins.adsbygoogle'));
  if(!slots.length) return;
  var s=document.createElement('script');
  s.async=true; s.crossOrigin='anonymous';
  s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
  s.setAttribute('data-overlays','bottom');
  var injected=false;
  function inject(){ if(injected) return; injected=true; document.head.appendChild(s); }
  function soon(){ if('requestIdleCallback' in window) requestIdleCallback(inject,{timeout:1000}); else setTimeout(inject,300); }
  // The ad code waits for the reader's first scroll, tap or key, or 8 s after load. Measured on a slow
  // phone it blocked the main thread 350-500 ms at load and, filling late, became the largest paint
  // (LCP 5 s on the news home); LCP stops at the first interaction, so ads now load after it.
  // Slot pushes below still queue on window.adsbygoogle and fill once the script arrives.
  function arm(){
    var evs=['scroll','pointerdown','keydown','touchstart'],t=setTimeout(go,8000);
    function go(){ clearTimeout(t); evs.forEach(function(e){ removeEventListener(e,go,true); }); soon(); }
    evs.forEach(function(e){ addEventListener(e,go,{capture:true,passive:true}); });
  }
  if(document.readyState==='complete') arm();
  else addEventListener('load',arm);
  window.adsbygoogle=window.adsbygoogle||[];
  // Sidebar rail units: a 300×600 half page when the window can show it whole under the header.
  var tall=innerHeight>=760;
  // Units are requested one per idle period: each request makes AdSense do a burst of work, and
  // a burst of several at once kept the main thread busy when a reader tapped (INP, Nov. 7, 2026).
  var queue=[],busy=false;
  var idle=window.requestIdleCallback?function(f){requestIdleCallback(f,{timeout:800});}:function(f){setTimeout(f,50);};
  function drain(){
    var ins=queue.shift();
    if(!ins){busy=false;return;}
    if(!ins.dataset.pushed&&ins.offsetWidth){
      if(tall&&ins.parentNode.classList.contains('ad-slot--side')) ins.style.height='600px';
      ins.dataset.pushed='1';
      try{window.adsbygoogle.push({});}catch(e){}
    }
    idle(drain);
  }
  function push(ins){
    if(ins.dataset.pushed||!ins.offsetWidth||queue.indexOf(ins)>=0) return;
    queue.push(ins);
    if(!busy){busy=true;idle(drain);}
  }
  // Units within ${NEWS_AD_RULES.lazyMargin} of a screen are requested now, the rest as the reader nears
  // them: a reader who leaves early never loads the end-of-page units, and every unit fills while
  // still off screen, so its final size never moves what the reader is looking at.
  if('IntersectionObserver' in window){
    var near=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ near.unobserve(e.target); push(e.target); } }); },{rootMargin:'${NEWS_AD_RULES.lazyMargin} 0px'});
    slots.forEach(function(ins){ if(ins.offsetWidth) near.observe(ins); });
  } else slots.forEach(push);
  // AdSense first sizes a responsive unit to its largest candidate, then shrinks it to the ad it
  // serves; a slot keeps the tallest height it reached, so content below never jumps up. The new
  // min-height is set in the next frame: setting it inside the callback resized the observed slot
  // in the same frame, and browsers reported "ResizeObserver loop completed with undelivered
  // notifications" in 98% of sessions (Clarity, Nov. 7, 2026).
  if('ResizeObserver' in window){
    var ro=new ResizeObserver(function(es){ requestAnimationFrame(function(){ es.forEach(function(e){ var s=e.target, h=s.offsetHeight; if(h>(+s.dataset.maxh||0)){ s.dataset.maxh=h; s.style.minHeight=h+'px'; } }); }); });
    [].forEach.call(document.querySelectorAll('.ad-slot'),function(s){ if(s.offsetWidth) ro.observe(s); });
  }
  // An unfilled unit (not the top unit, the banner or the headline square) collapses only while it is off screen, so the story the
  // reader is looking at never moves (scroll anchoring absorbs shifts above the viewport).
  if(!('IntersectionObserver' in window)||!('MutationObserver' in window)) return;
  var off=new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting){ e.target.classList.add('ad-off'); off.unobserve(e.target); } }); });
  var mo=new MutationObserver(function(ms){ ms.forEach(function(m){ var ins=m.target, slot=ins.closest('.ad-slot');
    if(slot&&!/ad-slot--(top|banner|head)/.test(slot.className)&&ins.getAttribute('data-ad-status')==='unfilled') off.observe(slot); }); });
  slots.forEach(function(ins){ mo.observe(ins,{attributes:true,attributeFilter:['data-ad-status']}); });
})();
`;
