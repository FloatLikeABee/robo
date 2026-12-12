import { annotationCss } from './readingAnnotations.ts';

const DARK_SCROLL_STYLE = `<style>
:root {
  color-scheme: dark;
  --scrollbar-thumb: #64748b;
  --scrollbar-track: #0b1220;
  scrollbar-width: thin;
  scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
}
html, body { margin: 0; min-height: 100%; background: #11151B; color: #E5EDF5; }
</style>`;

function injectBeforeHeadClose(html: string, snippet: string) {
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${snippet}</head>`);
  }
  return `${snippet}${html}`;
}

function injectBeforeBodyClose(html: string, snippet: string) {
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${snippet}</body>`);
  }
  return `${html}${snippet}`;
}

function stickyWorkspaceHost(annotations: {
  recordId: string;
  surface: string;
  marks: unknown[];
}) {
  const payload = JSON.stringify({
    recordId: String(annotations.recordId || ''),
    surface: String(annotations.surface || ''),
    marks: Array.isArray(annotations.marks) ? annotations.marks : [],
  }).replace(/</g, '\\u003c');
  return `<script>(function(){
var payload=${payload};
var marks=(payload.marks||[]).map(function(m){return Object.assign({}, m);});
var focusId='';
function send(next){
  marks=next;
  parent.postMessage({type:'dorph-ann',recordId:String(payload.recordId),surface:payload.surface,marks:marks},'*');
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
  var h=Math.max(body.scrollHeight,document.documentElement.scrollHeight,400);
  layer.style.height=h+'px';
  layer.innerHTML='';
  marks.forEach(function(m){
    if(m.kind!=='sticky') return;
    var box=document.createElement('div');
    box.className='ann-sticky ann-c-'+(m.color||'amber');
    box.style.left=(m.x||0)+'px';
    box.style.top=(m.y||0)+'px';
    box.style.width=(m.width||200)+'px';
    box.style.height=(m.height||200)+'px';
    if(m.id===focusId) box.style.outline='1px solid #65D6C4';
    var head=document.createElement('div');
    head.className='ann-sticky-head';
    head.textContent='Sticky note';
    var ta=document.createElement('textarea');
    ta.className='ann-sticky-body';
    ta.value=m.text||'';
    ta.addEventListener('input', function(){
      var row=marks.find(function(r){return r.id===m.id;});
      if(!row) return;
      row.text=ta.value;
      send(marks.slice());
    });
    head.addEventListener('pointerdown', function(ev){
      ev.preventDefault();
      focusId=m.id;
      var startX=ev.clientX, startY=ev.clientY, ox=m.x||0, oy=m.y||0;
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
      function onMove(mv){
        box.style.left=Math.max(0,ox+(mv.clientX-startX))+'px';
        box.style.top=Math.max(0,oy+(mv.clientY-startY))+'px';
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
  paint();
});
paint();
})();</script>`;
}

export function withDarkPreviewSrcDoc(
  html: string,
  annotations?: {
    marks: unknown[];
    recordId: string;
    surface: string;
    stickyWorkspace?: boolean;
  }
) {
  const src = String(html || '');
  const inject = `<meta name="color-scheme" content="dark">${DARK_SCROLL_STYLE}`;
  let out = src.trim()
    ? src
  : `<!DOCTYPE html><html><head>${inject}</head><body><p>No HTML</p></body></html>`;
  if (src.trim() && !/<head[\s>]/i.test(out)) {
    out = `<!DOCTYPE html><html><head>${inject}</head><body>${out}</body></html>`;
  } else if (src.trim() && !/color-scheme/i.test(out)) {
    out = injectBeforeHeadClose(out, inject);
  }
  if (annotations?.stickyWorkspace) {
    out = injectBeforeHeadClose(out, `<style id="dorph-ann">${annotationCss()}</style>`);
    out = injectBeforeBodyClose(out, stickyWorkspaceHost(annotations));
  }
  return out;
}

export const darkPreviewIframeClass = 'w-full h-full border-0 block bg-[#0b1220]';