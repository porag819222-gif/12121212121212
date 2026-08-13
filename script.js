(() => {
  const pagesEl = document.getElementById('pages');
  const pages = [...document.querySelectorAll('.page')];
  const dots = [...document.querySelectorAll('[data-go]')];
  const pageNumber = document.getElementById('pageNumber');
  const opening = document.getElementById('opening');
  const story = document.getElementById('story');
  const start = document.getElementById('startButton');
  const audio = document.getElementById('memoryAudio');
  const sound = document.getElementById('soundToggle');
  const forgive = document.getElementById('forgiveButton');
  const afterMessage = document.getElementById('afterMessage');
  const videoButton = document.getElementById('videoButton');
  const videoModal = document.getElementById('videoModal');
  const videoStatus = document.getElementById('videoStatus');
  const videoProgress = document.getElementById('videoProgress');
  let active = 0;

  function setPage(index) {
    active = Math.max(0, Math.min(2, index));
    pages.forEach((page, i) => page.classList.toggle('is-current', i === active));
    dots.forEach((dot) => dot.classList.toggle('is-active', Number(dot.dataset.go) === active));
    pageNumber.textContent = String(active + 1).padStart(2, '0');
  }
  function go(index) { pages[index].scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  dots.forEach((dot) => dot.addEventListener('click', () => go(Number(dot.dataset.go))));
  setPage(0);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) setPage(Number(entry.target.dataset.page)); });
  }, { root: pagesEl, threshold: .57 });
  pages.forEach((page) => observer.observe(page));

  async function startMusic() {
    try { await audio.play(); sound.classList.add('is-playing'); sound.setAttribute('aria-pressed', 'true'); sound.lastElementChild.textContent = 'সুর বাজছে'; }
    catch { sound.lastElementChild.textContent = 'সুর চালু করো'; }
  }
  start.addEventListener('click', () => { opening.classList.add('is-gone'); story.classList.add('is-visible'); startMusic(); });
  sound.addEventListener('click', async () => {
    if (audio.paused) startMusic(); else { audio.pause(); sound.classList.remove('is-playing'); sound.setAttribute('aria-pressed', 'false'); sound.lastElementChild.textContent = 'সুর চালু করো'; }
  });
  forgive.addEventListener('click', () => { afterMessage.classList.add('is-shown'); forgive.innerHTML = '<span>এভাবেই থেকো</span><i>♥</i>'; burst(); });

  document.addEventListener('pointermove', (event) => {
    document.querySelector('.cursor-glow').style.transform = `translate(${event.clientX}px,${event.clientY}px) translate(-50%,-50%)`;
    document.querySelectorAll('[data-parallax]').forEach((element) => {
      const amount = Number(element.dataset.parallax); const x = (event.clientX / innerWidth - .5) * amount; const y = (event.clientY / innerHeight - .5) * amount;
      element.style.translate = `${x}px ${y}px`;
    });
  });

  const canvas = document.getElementById('starfield'); const ctx = canvas.getContext('2d'); let specks = [];
  function resizeStars() { canvas.width = innerWidth * devicePixelRatio; canvas.height = innerHeight * devicePixelRatio; ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0); specks = Array.from({length:Math.min(80, Math.floor(innerWidth / 13))}, () => ({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*1.35+.15,s:Math.random()*.17+.03,p:Math.random()*6.2})); }
  function stars(t=0) { ctx.clearRect(0,0,innerWidth,innerHeight); specks.forEach((s) => { s.y -= s.s; if(s.y < -3) { s.y = innerHeight+3; s.x = Math.random()*innerWidth; } ctx.globalAlpha=.18+Math.sin(t*.001+s.p)*.18; ctx.fillStyle='#ffe1a7'; ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill(); }); requestAnimationFrame(stars); }
  resizeStars(); addEventListener('resize',resizeStars); stars();
  function burst() { for (let i=0;i<28;i++) { const bit=document.createElement('i'); bit.textContent=i%3===0?'✦':'♥'; bit.style.cssText=`position:fixed;z-index:70;left:50%;top:55%;color:${i%2?'#f5c576':'#f2b9c4'};font-style:normal;pointer-events:none;transition:1.1s cubic-bezier(.1,.8,.2,1);`; document.body.append(bit); requestAnimationFrame(()=> { const a=Math.random()*Math.PI*2,d=80+Math.random()*200; bit.style.transform=`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) rotate(${Math.random()*360}deg)`; bit.style.opacity=0; }); setTimeout(()=>bit.remove(),1250); } }

  // Creates a downloadable 45-second WebM montage in the browser itself, so the memory music stays attached.
  async function makeVideo() {
    if (!('MediaRecorder' in window)) { alert('এই ব্রাউজারে ভিডিও বানানো যাচ্ছে না। Chrome বা Edge দিয়ে পেজটি খুলো।'); return; }
    videoModal.classList.add('is-visible'); videoModal.setAttribute('aria-hidden','false');
    const imageSources = ['assets/her-01.png','assets/her-02.png','assets/her-03.png','assets/her-04.png','assets/me-02.jpg','assets/me-03.jpg'];
    try {
      const images = await Promise.all(imageSources.map((source) => new Promise((resolve,reject) => { const image=new Image(); image.onload=()=>resolve(image); image.onerror=reject; image.src=source; })));
      const out = document.createElement('canvas'); out.width=1280; out.height=720; const c=out.getContext('2d');
      const videoStream = out.captureStream(30); let stream = videoStream; let recorderAudio;
      try { const ac = new AudioContext(); const src = ac.createMediaElementSource(audio); const destination = ac.createMediaStreamDestination(); src.connect(destination); src.connect(ac.destination); recorderAudio = destination.stream.getAudioTracks()[0]; await ac.resume(); }
      catch { recorderAudio = null; }
      if (recorderAudio) stream = new MediaStream([...videoStream.getVideoTracks(), recorderAudio]);
      const chunks=[]; const recorder=new MediaRecorder(stream,{mimeType:MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')?'video/webm;codecs=vp9,opus':'video/webm'}); recorder.ondataavailable=(event)=>event.data.size&&chunks.push(event.data);
      recorder.onstop=()=> { const link=document.createElement('a'); link.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'})); link.download='tomar-jonno-ekto-kotha.webm'; link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),2000); videoStatus.textContent='ভিডিও তৈরি হয়ে গেছে!'; videoProgress.textContent='ডাউনলোড শুরু হয়েছে—এখন এই ছোট্ট স্মৃতিটা তোমার।'; setTimeout(()=>{videoModal.classList.remove('is-visible');videoModal.setAttribute('aria-hidden','true');},2200); };
      let priorTime=audio.currentTime; audio.currentTime=0; await audio.play().catch(()=>{}); recorder.start(1000); const duration=45000, startTime=performance.now();
      function draw(time) {
        const elapsed=time-startTime, p=Math.min(1,elapsed/duration), index=Math.min(images.length-1,Math.floor(p*images.length)); const within=(p*images.length)%1, image=images[index];
        const gradient=c.createLinearGradient(0,0,1280,720); gradient.addColorStop(0,'#211426'); gradient.addColorStop(1,'#8a4259'); c.fillStyle=gradient;c.fillRect(0,0,1280,720);
        const scale=1.08+within*.13; const ratio=Math.max(1280/image.width,720/image.height)*scale; const iw=image.width*ratio, ih=image.height*ratio; c.save(); c.globalAlpha=within<.13?within/.13:within>.87?(1-within)/.13:1; c.translate(640+Math.sin(elapsed/4000)*22,360); c.drawImage(image,-iw/2,-ih/2,iw,ih); c.restore();
        c.fillStyle='rgba(21,12,23,.38)';c.fillRect(0,0,1280,720);c.strokeStyle='rgba(252,225,193,.6)';c.lineWidth=2;c.strokeRect(45,45,1190,630); c.fillStyle='#fff4e1';c.font='42px serif';c.fillText(index<4?'তুমি একটা সুন্দর উপন্যাস।':'সবকিছুর জন্য আমি সত্যিই দুঃখিত।',88,605); c.fillStyle='#e8b878';c.font='15px monospace';c.fillText('FOR MY SENIOR BEST FRIEND  ✦',89,94);
        videoProgress.textContent=`ভিডিওর ${Math.round(p*100)}% তৈরি হচ্ছে…`;
        if (elapsed<duration) requestAnimationFrame(draw); else { recorder.stop(); audio.pause(); audio.currentTime=priorTime; }
      } requestAnimationFrame(draw);
    } catch (error) { videoStatus.textContent='ভিডিও বানানো গেল না'; videoProgress.textContent='একবার ইন্টারনেটসহ পেজটি আবার খুলে চেষ্টা করো।'; setTimeout(()=>videoModal.classList.remove('is-visible'),2500); }
  }
  videoButton.addEventListener('click', makeVideo);
})();
