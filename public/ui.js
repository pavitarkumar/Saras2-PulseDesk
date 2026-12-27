export const $=s=>document.querySelector(s);
export const $$=s=>[...document.querySelectorAll(s)];
const paths={
  arrow:'M4 12h16m-7-7 7 7-7 7',
  bookmark:'M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z',
  chart:'M4 19V9m6 10V4m6 15v-7m5 7V6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  close:'M6 6l12 12M18 6L6 18',
  download:'M3 15v4q0 2 2 2h14q2 0 2-2v-4M12 3v13M6 10l6 6 6-6',
  reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  sliders:'M3 7h3m4 0h11M6 5h4v4H6ZM3 17h11m4 0h3m-7-2h4v4h-4Z',
  spark:'M10 3q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9ZM19 2v6m-3-3h6m-3 12v4m-2-2h4'
};
export const icon=name=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
$$('dialog').forEach(d=>{
  d.querySelector('.close')?.addEventListener('click',()=>d.close());
  d.addEventListener('click',e=>{if(e.target===d) {
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  }});
});
let timeout;
export function toast(message) {
  let t=$('.toast');
  t.textContent=message;
  t.hidden=false;
  clearTimeout(timeout);
  timeout=setTimeout(()=>t.hidden=true,3800);
}
export async function api(path,body) {
  const r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  const data=await r.json();
  if (!r.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
export function load(key,fallback) {
  try {return JSON.parse(localStorage.getItem(key)) ?? fallback;} catch {return fallback;}
}
export function save(key,value) {
  try {localStorage.setItem(key,JSON.stringify(value));} catch {toast('Browser storage unavailable. Changes will last for this session.');}
}
