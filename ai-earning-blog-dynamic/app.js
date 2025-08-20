const $ = (s, d=document)=>d.querySelector(s);
const $$ = (s, d=document)=>Array.from(d.querySelectorAll(s));

// Theme toggle (persist)
const prefs = JSON.parse(localStorage.getItem('prefs')||'{}');
if(prefs.theme==='light'){ document.documentElement.classList.add('light'); }
function toggleTheme(){
  const isLight = document.documentElement.classList.toggle('light');
  localStorage.setItem('prefs', JSON.stringify({theme: isLight?'light':'dark'}));
}

// Newsletter
function subscribe(){
  const name=$('#sub-name').value.trim();
  const email=$('#sub-email').value.trim();
  const msg=$('#sub-msg');
  if(!email || !email.includes('@')){ msg.textContent='❌ Enter a valid email.'; return; }
  const list = JSON.parse(localStorage.getItem('subs')||'[]');
  if(list.find(x=>x.email===email)){ msg.textContent='ℹ️ Already subscribed.'; return; }
  list.push({name,email,ts:Date.now()});
  localStorage.setItem('subs', JSON.stringify(list));
  msg.textContent='✅ Subscribed!';
  $('#sub-name').value=''; $('#sub-email').value='';
}
function exportSubs(){
  const list = JSON.parse(localStorage.getItem('subs')||'[]');
  if(!list.length){ alert('No subscribers yet.'); return; }
  const csv = ['name,email,timestamp']
    .concat(list.map(r=>`${r.name||''},${r.email},${new Date(r.ts).toISOString()}`)).join('\n');
  const url = URL.createObjectURL(new Blob([csv], {type:'text/csv'}));
  const a = Object.assign(document.createElement('a'),{href:url,download:'subscribers.csv'});
  a.click();
}

// List page
async function loadPosts(){
  const res = await fetch('/data/posts.json'); const posts = await res.json();
  const q = $('#q').value.toLowerCase();
  const t = $('#tag').value;
  const sort = $('#sort').value;
  let list = posts.filter(p=> (t==='all'||p.tags.includes(t)) && (!q || (p.title+p.desc+p.content).toLowerCase().includes(q)));
  list.sort((a,b)=> sort==='new' ? (new Date(b.date)-new Date(a.date)) : a.title.localeCompare(b.title));
  const grid = $('#grid');
  grid.innerHTML = list.map(p=>`
    <article class="card post-card" data-tags="${p.tags.join(',')}">
      <a href="/post.html?slug=${encodeURIComponent(p.slug)}">
        <h3>${p.title}</h3>
        <div class="post-meta">${p.date} • ${p.tags.join(', ')}</div>
        <p>${p.desc}</p>
        <div class="tags">${p.tags.map(t=>`<span class="tag">${t}</span>`).join(' ')}</div>
      </a>
    </article>
  `).join('');
}

// Detail page
async function loadPost(){
  const url = new URL(location.href);
  const slug = url.searchParams.get('slug');
  const res = await fetch('/data/posts.json'); const posts = await res.json();
  const post = posts.find(p=>p.slug===slug);
  if(!post){ $('.article')?.insertAdjacentHTML('beforeend','<p>Not found.</p>'); return; }
  $('#title').textContent = post.title;
  $('#meta').textContent = `${post.date} • ${post.tags.join(', ')}`;
  $('#content').innerHTML = post.content;
  document.title = post.title + ' | AI Tools & Online Earning';
  // progress
  document.addEventListener('scroll', ()=>{
    const el = $('.article'); const bar = $('.bar');
    if(!el||!bar) return;
    const max = el.scrollHeight - window.innerHeight;
    const pct = Math.min(100, Math.max(0, (window.scrollY / (max||1))*100));
    bar.style.width = pct + '%';
  });
  renderComments(slug);
}

// Comments
function addComment(slug){
  const name = $('#c-name').value.trim() || 'Guest';
  const text = $('#c-text').value.trim();
  if(!text) return;
  const key='c:'+slug;
  const list = JSON.parse(localStorage.getItem(key)||'[]');
  list.push({name,text,ts:Date.now()});
  localStorage.setItem(key, JSON.stringify(list));
  $('#c-text').value='';
  renderComments(slug);
}
function renderComments(slug){
  const key='c:'+slug;
  const box=$('#comments');
  const list=(JSON.parse(localStorage.getItem(key)||'[]')).reverse();
  box.innerHTML = list.map(c=>`
    <div class="comment">
      <div class="post-meta"><strong>${c.name}</strong> • ${new Date(c.ts).toLocaleString()}</div>
      <div>${c.text.replace(/</g,'&lt;')}</div>
    </div>
  `).join('') || '<div class="post-meta">Be the first to comment.</div>';
}

// Share/copy
function copyLink(){ navigator.clipboard.writeText(location.href).then(()=>alert('Link copied!')); }
function shareNative(){
  if(navigator.share){ navigator.share({title:document.title,url:location.href}); }
  else copyLink();
}

// PWA
if('serviceWorker' in navigator){ navigator.serviceWorker.register('/service-worker.js'); }

// Shortcuts
document.addEventListener('DOMContentLoaded', ()=>{
  if($('#grid')){
    loadPosts();
    $('#q').addEventListener('input', loadPosts);
    $('#tag').addEventListener('change', loadPosts);
    $('#sort').addEventListener('change', loadPosts);
    document.addEventListener('keydown', (e)=>{
      if(e.key==='/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)){ e.preventDefault(); $('#q').focus(); }
    });
  }
  if($('#content')) loadPost();
});
