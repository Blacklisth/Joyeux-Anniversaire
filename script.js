/* script.js
   Remarques sur les placeholders à remplacer :
   - PHOTO_URL_1, PHOTO_URL_2, PHOTO_URL_3 -> mettez vos liens Dropbox
   - MUSIC_URL -> URL mp3
   - MESSAGE personnel -> ligne 420 du index.html (voir commentaire dans le HTML)
   - DATES timeline -> remplacez <!-- DATES_PLACEHOLDER --> dans index.html par vos <li>
*/

(() => {
  // Config
  const PASSWORD = 'marie2026';
  const AUTH_KEY = 'birthday_auth';
  const MSG_KEY = 'birthday_messages';
  const INSTALL_PROMPT_KEY = 'deferred_install_prompt';

  // DOM
  const loginSection = document.getElementById('login');
  const mainEl = document.getElementById('main');
  const loginBtn = document.getElementById('loginBtn');
  const pwInput = document.getElementById('pw');
  const musicToggle = document.getElementById('musicToggle');
  const bgMusic = document.getElementById('bgMusic');
  const themeToggle = document.getElementById('themeToggle');
  const daysCountEl = document.getElementById('daysCount');
  const navBtns = document.querySelectorAll('.nav-btn');
  const pages = document.querySelectorAll('.page');
  const photos = document.querySelectorAll('.gallery-grid .photo, .grid .photo');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxClose = document.getElementById('lightboxClose');
  const guestForm = document.getElementById('guestForm');
  const guestMsg = document.getElementById('guestMsg');
  const messagesList = document.getElementById('messages');
  const emojiBtns = document.querySelectorAll('.emoji');
  const clearMsgsBtn = document.getElementById('clearMsgs');
  const confettiCanvas = document.getElementById('confetti');
  const installBtn = document.getElementById('installBtn');
  const shareWhats = document.getElementById('shareWhats');
  const shareTiktok = document.getElementById('shareTiktok');

  // Utility
  const showMain = () => {
    loginSection.classList.add('hidden');
    mainEl.classList.remove('hidden');
    initAfterAuth();
  };
  const showLogin = () => {
    loginSection.classList.remove('hidden');
    mainEl.classList.add('hidden');
  };

  // Auth
  function initAuth() {
    if (localStorage.getItem(AUTH_KEY) === '1') {
      showMain();
    } else {
      showLogin();
    }
  }
  loginBtn.addEventListener('click', () => {
    const v = pwInput.value || '';
    if (v === PASSWORD) {
      localStorage.setItem(AUTH_KEY, '1');
      showMain();
    } else {
      loginBtn.textContent = 'Mot de passe invalide';
      setTimeout(()=> loginBtn.textContent = 'Se connecter',1200);
    }
  });

  // Nav
  navBtns.forEach(b => {
    b.addEventListener('click', () => {
      navBtns.forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      const t = b.dataset.target;
      pages.forEach(p => {
        if (p.id === t) p.classList.add('active');
        else p.classList.remove('active');
      });
    });
  });

  // Theme
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    themeToggle.textContent = document.body.classList.contains('dark') ? 'Light' : 'Dark';
  });

  // Music toggle
  musicToggle.addEventListener('click', () => {
    if (bgMusic.paused) {
      bgMusic.play().catch(()=>{/* autoplay prevented */});
      musicToggle.textContent = 'Musique ⏸';
    } else {
      bgMusic.pause();
      musicToggle.textContent = 'Musique ▶';
    }
  });

  // Days counter since meeting: default date placeholder; user can edit in timeline section
  function setDaysCounter(meetDateStr = null) {
    // If there is at least one timeline li with a date, use the first date's data-date attribute.
    const firstLi = document.querySelector('#timelineList li[data-date]');
    let meetDate = meetDateStr ? new Date(meetDateStr) : null;
    if (!meetDate && firstLi) {
      meetDate = new Date(firstLi.getAttribute('data-date'));
    }
    if (!meetDate || isNaN(meetDate.getTime())) {
      daysCountEl.textContent = '—';
      return;
    }
    const diff = Math.floor((Date.now() - meetDate.getTime()) / (1000*60*60*24));
    daysCountEl.textContent = diff;
  }

  // Lightbox
  photos.forEach(p => {
    p.addEventListener('click', e => {
      const src = p.dataset.full || p.src;
      lightboxImg.src = src;
      lightbox.classList.remove('hidden');
      lightbox.setAttribute('aria-hidden','false');
    });
  });
  lightboxClose.addEventListener('click', () => {
    lightbox.classList.add('hidden');
    lightbox.setAttribute('aria-hidden','true');
    lightboxImg.src = '';
  });

  // Guestbook
  function loadMessages() {
    const raw = localStorage.getItem(MSG_KEY);
    if (!raw) return [];
    try { return JSON.parse(raw) } catch(e){ return [] }
  }
  function saveMessages(arr) {
    localStorage.setItem(MSG_KEY, JSON.stringify(arr));
  }
  function renderMessages() {
    const arr = loadMessages();
    messagesList.innerHTML = '';
    arr.slice().reverse().forEach(m => {
      const li = document.createElement('li');
      li.innerHTML = `<div class="msg-text">${escapeHtml(m.text)}</div><div class="msg-meta"><small>${new Date(m.ts).toLocaleString()}</small></div>`;
      messagesList.appendChild(li);
    });
  }
  guestForm.addEventListener('submit', e => {
    e.preventDefault();
    const txt = (guestMsg.value || '').trim();
    if (!txt) return;
    const arr = loadMessages();
    arr.push({text: txt, ts: Date.now()});
    saveMessages(arr);
    guestMsg.value = '';
    renderMessages();
  });
  emojiBtns.forEach(btn => {
    btn.addEventListener('click', () => guestMsg.value += btn.textContent);
  });
  clearMsgsBtn && clearMsgsBtn.addEventListener('click', () => {
    if (confirm('Effacer tous les messages stockés localement ?')) {
      localStorage.removeItem(MSG_KEY);
      renderMessages();
    }
  });

  // Confetti canvas (simple particles triggered on scroll / click)
  const confetti = {
    canvas: confettiCanvas,
    ctx: null,
    particles: [],
    running: true,
    init() {
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.resize();
      window.addEventListener('resize', ()=> this.resize());
      window.addEventListener('click', (e)=> this.emitAt(e.clientX, e.clientY, 30));
      window.addEventListener('scroll', ()=> this.emit(6));
      requestAnimationFrame(()=> this.render());
    },
    resize() {
      this.canvas.width = innerWidth;
      this.canvas.height = innerHeight;
    },
    rand(min,max){ return Math.random()*(max-min)+min },
    emit(n=20){ for(let i=0;i<n;i++) this.particles.push(this.createParticle()) },
    emitAt(x,y,n=20){ for(let i=0;i<n;i++) this.particles.push(this.createParticle(x,y)) },
    createParticle(x=null,y=null){
      const w = this.canvas.width, h = this.canvas.height;
      const angle = this.rand(0, Math.PI*2);
      const speed = this.rand(1,6);
      return {
        x: x===null ? this.rand(0,w) : x,
        y: y===null ? this.rand(0,h/2) : y,
        vx: Math.cos(angle)*speed,
        vy: Math.sin(angle)*speed,
        size: this.rand(4,10),
        life: this.rand(60,140),
        color: ['#FFB6C1','#FFD700','#FFF8DC','#DDA0DD'][Math.floor(this.rand(0,4))]
      };
    },
    render() {
      if (!this.ctx) return;
      this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
      for(let i=this.particles.length-1;i>=0;i--){
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12; // gravity
        p.life--;
        this.ctx.fillStyle = p.color;
        this.ctx.beginPath();
        this.ctx.ellipse(p.x,p.y,p.size, p.size*0.7, 0,0,Math.PI*2);
        this.ctx.fill();
        if (p.life<=0 || p.y>this.canvas.height+50) this.particles.splice(i,1);
      }
      requestAnimationFrame(()=> this.render());
    }
  };

  // GSAP subtle animations
  function gsapInit(){
    if (window.gsap) {
      gsap.to('.balloon',{y:-30, repeat:-1, yoyo:true, ease:'sine.inOut', duration:3, stagger:0.4});
      gsap.from('.hero-photo',{scale:0.95, duration:1.2, ease:'elastic.out(1,0.6)'});
      gsap.from('.nav-btn',{y:-10, opacity:0, duration:.8, stagger:0.06});
      // Scroll trigger for sections if available
      try {
        if (gsap && gsap.registerPlugin) {
          gsap.registerPlugin(ScrollTrigger);
          document.querySelectorAll('.content').forEach(sec => {
            gsap.from(sec,{y:50,opacity:0,duration:0.8,scrollTrigger:{trigger:sec,start:'top 85%'}});
          });
        }
      } catch(e){}
    }
  }

  // Install prompt (PWA)
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.style.display = 'inline-block';
  });
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.style.display = 'none';
  });

  // Sharing
  shareWhats && shareWhats.addEventListener('click', () => {
    const text = encodeURIComponent('Joyeux anniversaire Marie 🎉 — surprise privée ❤');
    const url = encodeURIComponent(location.href);
    const wa = `https://api.whatsapp.com/send?text=${text}%20${url}`;
    window.open(wa, '_blank');
  });
  shareTiktok && shareTiktok.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      alert('Lien copié — collez-le dans TikTok ou où vous voulez');
    } catch(e){
      prompt('Copiez ce lien pour TikTok :', location.href);
    }
  });

  // Escape HTML
  function escapeHtml(str) {
    return String(str).replace(/[&<>"]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));
  }

  // Service worker registration
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(reg=>{
        console.log('SW registered', reg.scope);
      }).catch(err=>console.warn('SW failed',err));
    });
  }

  // Initialize features after auth
  function initAfterAuth() {
    // Start confetti
    confetti.init();
    // GSAP
    gsapInit();
    // Load messages
    renderMessages();
    // Set days counter using first timeline date if exists
    setDaysCounter();
    // Register click listeners for photos (dynamic)
    document.querySelectorAll('.photo').forEach(img => {
      img.addEventListener('click', ()=> {
        lightboxImg.src = img.dataset.full || img.src;
        lightbox.classList.remove('hidden');
      });
    });
    // Setup close on backdrop
    lightbox.addEventListener('click', (e)=>{
      if (e.target === lightbox || e.target === lightboxClose) {
        lightbox.classList.add('hidden');
      }
    });

    // Auto-play music if user interacted
    document.addEventListener('click', function once(){
      try { bgMusic.play().catch(()=>{}); } catch(e){}
      document.removeEventListener('click', once);
    });

    // Allow share via Web Share API
    const shareData = {title:'Joyeux anniversaire Marie', text:'Surprise privée pour Marie', url:location.href};
    const shareBtn = document.createElement('button');
    shareBtn.textContent = 'Partager';
    shareBtn.className = 'btn';
    shareBtn.style.marginLeft = '8px';
    shareBtn.addEventListener('click', async () => {
      if (navigator.share) {
        await navigator.share(shareData).catch(()=>{});
      } else {
        prompt('Copiez ce lien :', location.href);
      }
    });
    document.querySelector('.controls')?.appendChild(shareBtn);

    // Light animations when page loads
    gsap.from('.hero-text h2',{y:10,opacity:0,duration:.8});
  }

  // Start
  initAuth();

  // Expose for debugging (optional)
  window.__birthday = {
    setDaysCounter,
    loadMessages,
    saveMessages,
    renderMessages
  };
})();