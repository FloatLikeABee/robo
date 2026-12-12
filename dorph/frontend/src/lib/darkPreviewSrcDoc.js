import { annotationCss, PALETTE } from './readingAnnotations';

const DARK_SCROLL_STYLE = `<style>
:root {
  color-scheme: dark;
  --scrollbar-thumb: #64748b;
  --scrollbar-track: #0b1220;
  scrollbar-width: thin;
  scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
}
html, body { margin: 0; min-height: 100%; }
@supports not (scrollbar-color: auto) {
  *::-webkit-scrollbar { width: 12px; height: 12px; }
  *::-webkit-scrollbar-thumb { background: var(--scrollbar-thumb); }
  *::-webkit-scrollbar-track { background: var(--scrollbar-track); }
}
</style>`;

const LEGACY_THEME_RE = /#2dd4bf|#134e4a|#10b981|#059669|#0f766e/i;

const LEGACY_THEME_OVERRIDE = `<style id="dorph-dark-theme-override">
:root {
  --ink: #E5EDF5;
  --muted: #91A0B1;
  --line: #34404D;
  --bg: #11151B;
  --card: #191F28;
  --accent: #65D6C4;
  --accent-2: #83B9FF;
  --accent-3: #55C99A;
  --accent-purple: #83B9FF;
}
body {
  font-family: Arial, "Helvetica Neue", Helvetica, sans-serif !important;
  background: #11151B !important;
  color: #E5EDF5 !important;
}
a, .prose a { color: #65D6C4 !important; }
h2, .prose h2 { color: #83B9FF !important; }
h3, .prose h3 { color: #55C99A !important; }
</style>`;

function needsLegacyThemeOverride(html) {
  return LEGACY_THEME_RE.test(String(html || ''));
}

function injectBeforeHeadClose(html, snippet) {
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${snippet}</head>`);
  }
  return `${snippet}${html}`;
}

function htmlHasMermaid(html) {
  return /language-mermaid|class=["']mermaid["']|```mermaid/i.test(String(html || ''));
}

const MERMAID_BOOTSTRAP = `<script type="module">
import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
mermaid.initialize({ startOnLoad: false, theme: "dark", securityLevel: "strict", suppressErrorRendering: true });
document.querySelectorAll("code.language-mermaid").forEach((el) => {
  const pre = document.createElement("pre");
  pre.className = "mermaid";
  pre.textContent = el.textContent || "";
  el.parentElement?.replaceWith(pre);
});
for (const el of document.querySelectorAll("pre.mermaid, .mermaid")) {
  const source = (el.textContent || "").trim();
  if (!source) continue;
  const id = "mmd-" + Math.random().toString(36).slice(2, 10);
  try {
    const { svg } = await mermaid.render(id, source);
    el.innerHTML = svg;
  } catch (e) {
    el.textContent = source;
    console.warn("mermaid", e);
  }
}
</script>`;

function injectBeforeBodyClose(html, snippet) {
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${snippet}</body>`);
  }
  return `${html}${snippet}`;
}

function stickyWorkspaceHost(annotations) {
  const payload = JSON.stringify({
    recordId: String(annotations.recordId || ''),
    surface: String(annotations.surface || ''),
    marks: Array.isArray(annotations.marks) ? annotations.marks : [],
  }).replace(/</g, '\\u003c');
  return `<script>(function(){
var payload=${payload};
var marks=(payload.marks||[]).map(function(m){return Object.assign({}, m);});
var focusId='';
function docSize(){
  var b=document.body, d=document.documentElement;
  return {w:Math.max(b?b.scrollWidth:0,d?d.scrollWidth:0,320),h:Math.max(b?b.scrollHeight:0,d?d.scrollHeight:0,400)};
}
function post(){
  parent.postMessage({type:'dorph-ann',recordId:String(payload.recordId),surface:payload.surface,marks:marks},'*');
}
function typing(){
  var el=document.activeElement;
  return !!(el && el.classList && el.classList.contains('ann-sticky-body'));
}
function send(next){
  marks=next;
  post();
  paint();
}
function paint(){
  var body=document.body;
  if(!body) return;
  if(!body.style.position) body.style.position='relative';
  var layer=document.getElementById('ann-sticky-layer');
  if(!layer){
    layer=document.createElement('div');
    layer.id='ann-sticky-layer';
    layer.style.cssText='position:absolute;top:0;left:0;width:100%;pointer-events:none;z-index:20';
    body.appendChild(layer);
  }
  var size=docSize();
  layer.style.height=size.h+'px';
  layer.innerHTML='';
  marks.forEach(function(m){
    if(m.kind!=='sticky') return;
    var w=m.width||200, h=m.height||200;
    var box=document.createElement('div');
    box.className='ann-sticky ann-c-'+(m.color||'amber');
    box.setAttribute('data-sticky-id', m.id);
    box.style.left=(m.x||0)+'px';
    box.style.top=(m.y||0)+'px';
    box.style.width=w+'px';
    box.style.height=h+'px';
  if(m.id===focusId) box.style.outline='1px solid #65D6C4';
    var head=document.createElement('div');
    head.className='ann-sticky-head';
    head.textContent='Sticky note';
    var ta=document.createElement('textarea');
    ta.className='ann-sticky-body';
    ta.value=m.text||'';
    ta.setAttribute('placeholder','Type a note…');
    ta.addEventListener('mousedown', function(ev){ ev.stopPropagation(); });
    ta.addEventListener('input', function(){
      var row=marks.find(function(r){return r.id===m.id;});
      if(!row) return;
      row.text=ta.value;
      post();
    });
    box.addEventListener('mousedown', function(){
      focusId=m.id;
      box.style.outline='1px solid #65D6C4';
      parent.postMessage({type:'dorph-ann-focus',recordId:String(payload.recordId),id:m.id},'*');
    });
    head.addEventListener('pointerdown', function(ev){
      ev.preventDefault();
      focusId=m.id;
      var startX=ev.clientX, startY=ev.clientY, ox=m.x||0, oy=m.y||0;
      function onMove(mv){
        var nx=ox+(mv.clientX-startX), ny=oy+(mv.clientY-startY);
        var clamped=Math.max(0,nx);
        box.style.left=clamped+'px';
        box.style.top=Math.max(0,ny)+'px';
      }
      function onUp(up){
        var row=marks.find(function(r){return r.id===m.id;});
        if(row){
          row.x=Math.max(0, ox+(up.clientX-startX));
          row.y=Math.max(0, oy+(up.clientY-startY));
          send(marks.slice());
        }
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      }
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    box.appendChild(head);
    box.appendChild(ta);
    layer.appendChild(box);
  });
}
window.addEventListener('message', function(ev){
  var data=ev.data;
  if(!data||data.type!=='dorph-ann-sync') return;
  if(String(data.recordId)!==String(payload.recordId)) return;
  marks=(data.marks||[]).map(function(m){return Object.assign({}, m);});
  if(!typing()) paint();
});
paint();
})();</script>`;
}

function annotationHost(annotations) {
  if (annotations.stickyWorkspace) {
    return stickyWorkspaceHost(annotations);
  }
  const payload = JSON.stringify({
    recordId: String(annotations.recordId || ''),
    surface: String(annotations.surface || ''),
    marks: Array.isArray(annotations.marks) ? annotations.marks : [],
    colors: PALETTE.map((c) => c.id),
  }).replace(/</g, '\\u003c');
  return `<script>(function(){
var payload=${payload};
var marks=(payload.marks||[]).map(function(m){return Object.assign({}, m);});
var bar=document.createElement('div');
bar.className='ann-bar';
bar.style.cssText='position:sticky;top:0;display:none;gap:4px;padding:4px;background:rgba(17,21,27,0.72);z-index:3';
var pending='';
function send(next){
  marks=next;
  parent.postMessage({type:'dorph-ann',recordId:String(payload.recordId),surface:payload.surface,marks:marks},'*');
  paint();
}
function add(color){
  var q=String(pending||'').trim();
  if(!q) return;
  var id='h'+Math.random().toString(36).slice(2,10);
  marks.push({id:id,kind:'highlight',color:color,quote:q,prefix:'',suffix:'',line:null,text:''});
  var comment=window.prompt('Comment (optional)')||'';
  if(String(comment).trim()){
    marks.push({id:'c'+Math.random().toString(36).slice(2,10),kind:'comment',color:color,quote:q,prefix:'',suffix:'',line:null,text:String(comment).trim(),anchorId:id});
  }
  pending='';
  bar.style.display='none';
  send(marks.slice());
}
(payload.colors||[]).forEach(function(color){
  var b=document.createElement('button');
  b.type='button';
  b.className='ann-swatch ann-c-'+color;
  b.style.cssText='width:16px;height:16px;border:0;padding:0;background:transparent';
  b.setAttribute('aria-label','Highlight '+color);
  b.addEventListener('click', function(){ add(color); });
  bar.appendChild(b);
});
var clearBtn=document.createElement('button');
clearBtn.type='button';
clearBtn.textContent='Clear';
clearBtn.addEventListener('click', function(){
  var q=String(pending||'').trim();
  var hit=null;
  marks.forEach(function(m){ if(!hit && m.kind==='highlight' && m.quote===q) hit=m; });
  if(!hit) return;
  send(marks.filter(function(m){ return m.id!==hit.id && m.anchorId!==hit.id; }));
});
bar.appendChild(clearBtn);
function paint(){
  var oldNotes=document.querySelectorAll('aside.ann-note');
  for(var i=0;i<oldNotes.length;i++) oldNotes[i].remove();
  var oldHits=document.querySelectorAll('mark.ann-hit');
  for(var j=0;j<oldHits.length;j++){
    var hitNode=oldHits[j];
    var text=document.createTextNode(hitNode.textContent||'');
    hitNode.replaceWith(text);
  }
  var body=document.body;
  if(!body) return;
  marks.forEach(function(m){
    if(m.kind!=='highlight' || !m.quote) return;
    var walker=document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    var node;
    while((node=walker.nextNode())){
      var parent=node.parentElement;
      if(parent && parent.closest && parent.closest('aside.ann-note, .ann-bar')) continue;
      var at=(node.nodeValue||'').indexOf(m.quote);
      if(at<0) continue;
      var range=document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at+m.quote.length);
      var el=document.createElement('mark');
      el.className='ann-hit ann-c-'+m.color;
      el.setAttribute('data-ann', m.id);
      try { range.surroundContents(el); } catch (err) { return; }
      return;
    }
  });
  marks.forEach(function(m){
    if(m.kind!=='comment') return;
    var note=document.createElement('aside');
    note.className='ann-note ann-c-'+(m.color||'mint');
    note.appendChild(document.createTextNode(m.text||''));
    var x=document.createElement('button');
    x.type='button';
    x.textContent='×';
    x.setAttribute('aria-label','Delete comment');
    x.addEventListener('click', function(){
      send(marks.filter(function(row){ return row.id!==m.id; }));
    });
    note.appendChild(x);
    var anchor=m.anchorId ? document.querySelector('[data-ann="'+m.anchorId+'"]') : null;
    if(anchor && anchor.parentElement){
      if(window.getComputedStyle(anchor.parentElement).position==='static') anchor.parentElement.style.position='relative';
      anchor.parentElement.appendChild(note);
    } else {
      body.appendChild(note);
    }
  });
}
document.addEventListener('mouseup', function(){
  var q=String(window.getSelection()||'').trim();
  if(!q){ bar.style.display='none'; pending=''; return; }
  pending=q;
  bar.style.display='flex';
});
if(document.body) document.body.insertBefore(bar, document.body.firstChild);
paint();
})();</script>`;
}

/** Wrap or inject dark color-scheme + themed scrollbars into HTML preview srcDoc. */
export function withDarkPreviewSrcDoc(html, annotations) {
  const src = String(html || '');
  const inject = `<meta name="color-scheme" content="dark">${DARK_SCROLL_STYLE}`;
  const override = needsLegacyThemeOverride(src) ? LEGACY_THEME_OVERRIDE : '';

  let out = src;
  if (!src.trim()) {
    out = `<!DOCTYPE html><html><head>${inject}</head><body></body></html>`;
  } else {
    const hasScroll = /scrollbar-color/i.test(src);
    const hasScheme = /color-scheme/i.test(src);
    if (!hasScroll || !hasScheme) {
      if (/<head[\s>]/i.test(out)) {
        out = out.replace(/<head([^>]*)>/i, `<head$1>${inject}`);
      } else {
        out = `<!DOCTYPE html><html><head>${inject}</head><body>${out}</body></html>`;
      }
    }
    if (override) {
      out = injectBeforeHeadClose(out, override);
    }
    if (htmlHasMermaid(out) && !/mermaid\.esm\.min\.mjs/i.test(out)) {
      out = injectBeforeBodyClose(out, MERMAID_BOOTSTRAP);
    }
  }

  if (annotations) {
    out = injectBeforeHeadClose(out, `<style id="dorph-ann">${annotationCss()}</style>`);
    out = injectBeforeBodyClose(out, annotationHost(annotations));
  }
  return out;
}

export const darkPreviewIframeSx = {
  width: '100%',
  height: '100%',
  border: 0,
  display: 'block',
  bgcolor: '#0b1220',
  colorScheme: 'dark',
};
