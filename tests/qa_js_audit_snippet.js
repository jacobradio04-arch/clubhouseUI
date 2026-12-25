
(() => {
  const res = {small: [], horiz: false, contrast: [], deadBtns: [], unlabeled: [], emoji: []};
  const vw = document.documentElement.clientWidth;
  res.horiz = document.documentElement.scrollWidth > vw + 2;
  // touch targets
  const els = document.querySelectorAll('button, [role=button], .row, .card, a, input, .chip, .snap-chip, [onclick], .icon-btn');
  const seen = new Set();
  els.forEach(el => {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const aria = el.getAttribute('aria-label') || el.getAttribute('title') || (el.textContent || '').trim();
    // ناحیهٔ ضربهٔ نامرئی (::before/::after با inset منفی) = هدف لمس واقعی ≥۴۴
    let hit = {w: r.width, h: r.height};
    for (const p of ['::before','::after']) {
      try { const ps = getComputedStyle(el, p);
        if (ps && ps.content && ps.content !== 'none' && ps.position === 'absolute' && /-\d/.test(ps.top + ps.right + ps.bottom + ps.left)) {
          const t = parseFloat(ps.top)||0, b = parseFloat(ps.bottom)||0, l = parseFloat(ps.left)||0, rt = parseFloat(ps.right)||0;
          hit = {w: r.width - l - rt, h: r.height - t - b};
        }
      } catch(e){}
    }
    if (hit.h >= 44) return;
    const key = (el.tagName + '|' + el.className.toString().slice(0,40) + '|' + (aria||'').slice(0,20));
    if (r.height < 44 && !seen.has(key)) {
      seen.add(key);
      // skip pure text spans inside larger targets
      const pc = el.closest('button, [role=button], [onclick]');
      if (pc && pc !== el && pc.getBoundingClientRect().height >= 44) return;
      res.small.push({tag: el.tagName, cls: el.className.toString().slice(0,60), h: Math.round(r.height), w: Math.round(r.width), label: (aria||'').slice(0,40)});
    }
    if (el.hasAttribute('onclick')) {
      const fn = el.getAttribute('onclick').trim();
      const m = fn.match(/^([A-Za-z_$][\w$]*)\s*\(/);
      if (m) { try { if (typeof window[m[1]] === 'undefined' && typeof eval('window.'+m[1]) === 'undefined') {} } catch(e){} }
    }
    if ((aria||'').length === 0 && el.tagName === 'BUTTON') res.unlabeled.push(el.className.toString().slice(0,50));
    const t = (el.textContent || '');
    const em = t.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2705}\u{274C}\u{2B50}]/u);
    if (em && el.tagName === 'BUTTON') res.emoji.push(el.className.toString().slice(0,40) + ' ' + em[0]);
  });
  // contrast: text nodes with computed color vs effective bg (simple AA pass)
  function lum(c){const m=c.match(/\d+(\.\d+)?/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2]);}
  function bgOf(el){let n=el;while(n){const b=getComputedStyle(n).backgroundColor;if(b&&!b.includes('rgba(0, 0, 0, 0)')&&b!=='transparent')return b;n=n.parentElement;}return 'rgb(255,255,255)';}
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const cseen = new Set();
  let node;
  while ((node = walker.nextNode())) {
    const t = node.textContent.trim();
    if (!t || t.length < 3) continue;
    const el = node.parentElement; if (!el) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility==='hidden' || cs.display==='none' || parseFloat(cs.opacity)<0.5) continue;
    const bg = bgOf(el);
    try {
      const l1 = lum(cs.color), l2 = lum(bg);
      const ratio = (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
      if (ratio < 4.0 && cs.fontSize.replace('px','')*1 < 24) {
        const key = cs.color+'|'+bg;
        if (!cseen.has(key)) { cseen.add(key); res.contrast.push({color: cs.color, bg, ratio: Math.round(ratio*100)/100, text: t.slice(0,30), cls: el.className.toString().slice(0,40)}); }
      }
    } catch(e){}
  }
  return res;
})()
