const CACHE='ai-earn-dyn-v1';
const CORE=['/','/index.html','/post.html','/styles.css','/app.js','/data/posts.json','/assets/logo-512.png','/favicon.png','/manifest.json'];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)));
});
self.addEventListener('fetch', e=>{
  e.respondWith(
    caches.match(e.request).then(r=> r || fetch(e.request).then(res=>{
      const copy=res.clone(); caches.open(CACHE).then(c=>c.put(e.request, copy)); return res;
    }).catch(()=>caches.match('/index.html')))
  );
});
