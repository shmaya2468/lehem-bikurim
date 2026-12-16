/* לחם ביכורים - order + reveal logic */
(function () {
  'use strict';

  var WA = '972526329331';
  var PRICE = { bread: { s: 40, p: 70 }, challah: { s: 45, p: 80 } };
  var qty = { seeded: 0, plain: 0, challah: 0 };
  var day = '';
  var dates = {};
  var dayNames = { monday: 'יום שני', thursday: 'יום חמישי' };
  var CUTOFF_HOUR = 18; // שעת סגירה משוערת, ניתנת לשינוי לאחר אישור האופה
  var jerusalem = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
  function loadDates() {
    var p = {};
    jerusalem.formatToParts(new Date()).forEach(function(x) { p[x.type] = x.value; });
    var today = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
    Object.keys(dayNames).forEach(function(key) {
      var n = key === 'monday' ? 1 : 4;
      var ahead = (n - today.getUTCDay() + 7) % 7 || 7;
      if (ahead === 1 && +p.hour >= CUTOFF_HOUR) ahead += 7;
      var next = new Date(today.getTime() + ahead * 86400000);
      dates[key] = next.getUTCDate() + '.' + (next.getUTCMonth() + 1) + '.' + next.getUTCFullYear();
      document.querySelector('[data-day="' + key + '"] .date-label').textContent = dates[key];
    });
  }
  loadDates();

  function bundle(n, s, p) { return Math.floor(n / 2) * p + (n % 2) * s; }

  var summary = document.getElementById('summary');
  var linesEl = document.getElementById('summary-lines');
  var totalEl = document.getElementById('summary-total');
  var waLink = document.getElementById('wa-link');
  var pending = document.getElementById('wa-pending');
  var originalEl = document.getElementById('summary-original');
  var savingEl = document.getElementById('summary-saving');
  var suggestions = document.getElementById('deal-suggestions');
  var summaryDate = document.getElementById('summary-date');
  var hint = document.getElementById('order-hint');
  var bar = document.getElementById('order-bar');
  var barTotal = document.getElementById('order-bar-total');

  function displayPrice(el, label, value) {
    el.textContent = label;
    var price = document.createElement('bdi');
    price.dir = 'ltr';
    price.textContent = value + '\u00a0₪';
    el.appendChild(price);
  }

  function render() {
    var bread = qty.seeded + qty.plain;
    var lines = [];
    if (bread > 0) {
      var bp = Math.floor(bread / 2), bs = bread % 2;
      if (bp > 0) lines.push([(bp * 2) + ' כיכרות במחיר זוג: ', bp * PRICE.bread.p]);
      if (bs > 0) lines.push([bp ? 'כיכר נוספת: ' : 'כיכר אחת: ', PRICE.bread.s]);
    }
    if (qty.challah > 0) {
      var cp = Math.floor(qty.challah / 2), cs = qty.challah % 2;
      if (cp > 0) lines.push([(cp * 2) + ' חלות במחיר זוג: ', cp * PRICE.challah.p]);
      if (cs > 0) lines.push([cp ? 'חלה נוספת: ' : 'חלה אחת: ', PRICE.challah.s]);
    }
    var total = bundle(bread, PRICE.bread.s, PRICE.bread.p) + bundle(qty.challah, PRICE.challah.s, PRICE.challah.p);
    var items = bread + qty.challah;

    summary.hidden = items === 0;
    hint.hidden = items !== 0;
    if (items === 0) { barTotal.textContent = 'לחם טרי בהזמנה מראש'; updateBar(); return; }

    linesEl.textContent = '';
    lines.forEach(function (l) {
      var d = document.createElement('div');
      displayPrice(d, l[0], l[1]);
      linesEl.appendChild(d);
    });
    var original = bread * PRICE.bread.s + qty.challah * PRICE.challah.s;
    var saved = original - total;
    originalEl.hidden = saved === 0;
    displayPrice(originalEl, 'מחיר לפני מבצעים', original);
    displayPrice(savingEl, 'חסכתם בהזמנה', saved);
    savingEl.classList.toggle('has-saving', saved > 0);
    displayPrice(totalEl, 'סה״כ באיסוף: ', total);
    // Show a real upgrade only when there is an unpaired item. Never change the cart without a click.
    suggestions.textContent = '';
    var offers = [];
    if (bread % 2) {
      var breadOptions = [];
      if (qty.seeded < 10) breadOptions.push(['seeded','עם גרעינים']);
      if (qty.plain < 10) breadOptions.push(['plain','בלי גרעינים']);
      if (breadOptions.length) offers.push(['עוד כיכר ב־30 ₪ בלבד', 'השלימו זוג כיכרות ב־70 ₪ וחסכו 10 ₪ נוספים.', breadOptions]);
    }
    if (qty.challah % 2 && qty.challah < 10) offers.push(['עוד חלה ב־35 ₪ בלבד','השלימו זוג חלות ב־80 ₪ וחסכו 10 ₪ נוספים.', [['challah','להוסיף חלה']]]);
    suggestions.hidden = !offers.length;
    offers.forEach(function(o) {
      var wrap = document.createElement('div'); wrap.className='deal-suggestion';
      var title = document.createElement('strong'); title.textContent=o[0]; wrap.appendChild(title);
      var desc = document.createElement('p'); desc.textContent=o[1]; wrap.appendChild(desc);
      var actions = document.createElement('div'); actions.className='offer-actions';
      o[2].forEach(function(opt) {var b=document.createElement('button'); b.type='button'; b.textContent='+ '+opt[1]; b.addEventListener('click',function(){document.querySelector('.stepper[data-item="'+opt[0]+'"] [data-d="1"]').click();}); actions.appendChild(b);});
      wrap.appendChild(actions); suggestions.appendChild(wrap);
    });

    var name = document.getElementById('cust-name').value.trim();
    var msg = ['🌾 *הזמנה חדשה | לחם ביכורים*', '', 'שלום אור, אשמח להזמין:', '', '━━━━━━━━━━━━━━━━', '*🛒 פרטי ההזמנה*', ''];
    if (qty.seeded > 0) msg.push('🍞 כיכר מחמצת עם גרעינים × ' + qty.seeded);
    if (qty.plain > 0) msg.push('🍞 כיכר מחמצת בלי גרעינים × ' + qty.plain);
    if (qty.challah > 0) msg.push('🥖 חלת מחמצת × ' + qty.challah);
    msg.push('', '━━━━━━━━━━━━━━━━', '*🧾 סיכום ההזמנה*', '');
    lines.forEach(function(l) { msg.push(l[0] + l[1] + ' ₪'); });
    if (saved > 0) msg.push('', 'מחיר לפני מבצעים: ' + original + ' ₪', '🎁 חיסכון במבצעים: ' + saved + ' ₪');
    msg.push('', '*סה״כ לתשלום באיסוף: ' + total + ' ₪*', '', '━━━━━━━━━━━━━━━━', '*פרטי האיסוף*', '');
    if (name) msg.push('👤 שם: ' + name);
    if (day) msg.push('📅 יום איסוף: ' + dayNames[day] + ', ' + dates[day]);
    msg.push('📍 איסוף עצמי – פתח תקווה', 'תשלום בביט או במזומן באיסוף', '', 'אשמח לקבל אישור להזמנה.', 'תודה רבה! 🤎');
    summaryDate.textContent = day ? dayNames[day] + ', ' + dates[day] + ' · בכפוף לאישור' : '';
    waLink.hidden = !day;
    pending.hidden = !!day;
    if (day) waLink.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg.join('\n'));
    else waLink.removeAttribute('href');

    displayPrice(barTotal, (items === 1 ? 'פריט אחד' : items + ' פריטים') + ' · ', total);
    updateBar();
  }

  document.querySelectorAll('.stepper').forEach(function (st) {
    var item = st.getAttribute('data-item');
    var count = st.querySelector('.count');
    st.querySelectorAll('.step').forEach(function (btn) {
      btn.setAttribute('aria-label', btn.getAttribute('aria-label') + ': ' + st.querySelector('strong').textContent);
      btn.addEventListener('click', function () {
        var d = Number(btn.getAttribute('data-d'));
        qty[item] = Math.max(0, Math.min(10, qty[item] + d));
        count.textContent = qty[item];
        st.querySelector('[data-d="-1"]').disabled = qty[item] === 0;
        st.querySelector('[data-d="1"]').disabled = qty[item] === 10;
        render();
      });
    });
  });

  document.querySelectorAll('.day').forEach(function (btn) {
    btn.addEventListener('click', function () {
      day = btn.getAttribute('data-day');
      document.querySelectorAll('.day').forEach(function (b) { b.classList.toggle('is-on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      render();
    });
  });

  document.getElementById('cust-name').addEventListener('input', render);

  /* Order bar: visible only when the order section is off screen */
  var orderSection = document.getElementById('order');
  var orderVisible = false;
  function updateBar() {
    var has = (qty.seeded + qty.plain + qty.challah) > 0;
    bar.hidden = orderVisible || (!has && window.innerWidth > 700);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      orderVisible = es[0].isIntersecting;
      updateBar();
    }, { threshold: 0.05 }).observe(orderSection);
  }

  /* FAQ */
  var FAQ = [
    ['מה זה בעצם לחם מחמצת?', 'במקום שמרים מהחבילה, הבצק תוסס בעזרת תרבית חיה של שמרים פראיים וחיידקי חומצת חלב. התסיסה איטית ולוקחת שעות ארוכות, וזה מה שנותן את הטעם העמוק, הארומה והקרום הפריך.'],
    ['איך מזמינים?', 'מסמנים כמות ליד כל מוצר, בוחרים יום איסוף ולוחצים על כפתור הוואטסאפ. נפתחת שיחה עם הודעת הזמנה מוכנה. שולחים אותה, וההזמנה הופכת למאושרת רק אחרי שמקבלים תשובה בוואטסאפ.'],
    ['מתי נסגרות ההזמנות?', 'הזמנה ליום מסוים נסגרת בערב שלפני, כי כל כיכר תוססת שעות לפני האפייה. הזמנות לאיסוף למחרת נסגרות באתר בשעה 18:00. אפשר לברר זמינות נוספת בוואטסאפ.'],
    ['מאיפה אוספים?', 'האיסוף העצמי הוא מפתח תקווה, בימים שני וחמישי. הכתובת המדויקת נשלחת בוואטסאפ אחרי אישור ההזמנה.'],
    ['יש משלוחים?', 'כרגע איסוף עצמי בלבד.'],
    ['איך משלמים?', 'בביט או במזומן בעת האיסוף. אין תשלום דרך הדף.'],
    ['מה לגבי גלוטן ואלרגנים?', 'כוסמין הוא זן עתיק של חיטה, והלחם מכיל גלוטן, הוא אינו מתאים לחולי צליאק. הכיכר עם הגרעינים מכילה שומשום, וכל האפייה נעשית באותו מטבח ביתי, אז אי אפשר להבטיח אפס מגע עם אלרגנים. רגישים למשהו? כדאי לשאול בוואטסאפ לפני ההזמנה.'],
    ['מה יש בכיכר?', 'לפי האופה: קמח כוסמין 80%, מים, מלח ומחמצת, בלי חומרים משמרים. בגרסת הגרעינים מתווספים גרעיני חמנייה, דלעת ושומשום. לגבי הרכיבים המלאים של החלה, ניתן לברר בוואטסאפ לפני ההזמנה.'],
    ['כמה זמן הלחם נשאר טרי?', 'בלי חומרים משמרים הכי טעים ביום האפייה וביום שאחריו. שומרים בשקית סגורה בטמפרטורת החדר, ומה שנשאר אפשר לפרוס ולהקפיא, פרוסה קפואה מתחדשת מצוין בטוסטר.'],
    ['מי אופה פה?', 'אור, במטבח הביתי בפתח תקווה. כל אפייה נעשית בסדרות קטנות לפי ההזמנות שהתקבלו.']
  ];
  var list = document.querySelector('.faq-list');
  FAQ.forEach(function (pair) {
    var item = document.createElement('div');
    item.className = 'faq-item rv';
    var q = document.createElement('button');
    q.type = 'button';
    q.className = 'faq-q';
    q.setAttribute('aria-expanded', 'false');
    var id = 'faq-' + list.children.length;
    q.setAttribute('aria-controls', id);
    var qt = document.createElement('span');
    qt.textContent = pair[0];
    var fx = document.createElement('span');
    fx.className = 'fx';
    fx.setAttribute('aria-hidden', 'true');
    fx.textContent = '+';
    q.appendChild(qt);
    q.appendChild(fx);
    var a = document.createElement('div');
    a.className = 'faq-a';
    a.id = id;
    a.textContent = pair[1];
    a.hidden = true;
    q.addEventListener('click', function () {
      var open = q.getAttribute('aria-expanded') === 'true';
      q.setAttribute('aria-expanded', String(!open));
      a.hidden = open;
    });
    item.appendChild(q);
    item.appendChild(a);
    list.appendChild(item);
  });

  /* Scroll reveals */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('rv-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
    document.documentElement.classList.add('has-reveals');
    document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('rv-in'); });
  }

  var toast = document.getElementById('toast'), timer;
  document.querySelectorAll('[data-add]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var plus = document.querySelector('.stepper[data-item="'+btn.dataset.add+'"] [data-d="1"]');
      if (plus.disabled) {toast.textContent = 'עד 10 יחידות מסוג זה להזמנה';} else {plus.click();toast.textContent = 'נוסף לסל';}
      toast.classList.add('show');clearTimeout(timer);timer=setTimeout(function(){toast.classList.remove('show');},1800);
    });
  });
  var toggle=document.querySelector('.menu-toggle'), nav=document.getElementById('navlinks');
  function closeMenu(){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','פתיחת תפריט');}
  toggle.addEventListener('click',function(){var open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'סגירת תפריט':'פתיחת תפריט');});
  nav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',closeMenu);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu();});
  var track=document.getElementById('gallery-track'), figures=Array.from(track.querySelectorAll('figure')), active=0;
  var dots=document.getElementById('gallery-dots');
  figures.forEach(function(f,i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','הצגת פריט '+(i+1));b.addEventListener('click',function(){goTo(i);});dots.appendChild(b);});
  function galleryUpdate(){
    var r=track.getBoundingClientRect(), pad=parseFloat(getComputedStyle(track).paddingRight)||0, anchor=r.right-pad;
    active=figures.reduce(function(best,f,i){return Math.abs(f.getBoundingClientRect().right-anchor)<Math.abs(figures[best].getBoundingClientRect().right-anchor)?i:best;},0);
    if(Math.abs(track.scrollLeft)>=track.scrollWidth-track.clientWidth-4)active=figures.length-1;
    document.getElementById('gallery-counter').textContent=String(active+1).padStart(2,'0')+' / '+String(figures.length).padStart(2,'0');
    document.querySelector('.gallery-meter i').style.width=((active+1)/figures.length*100)+'%';
    document.getElementById('gallery-prev').disabled=active===0;document.getElementById('gallery-next').disabled=active===figures.length-1;
    Array.from(dots.children).forEach(function(b,i){b.classList.toggle('active',i===active);b.setAttribute('aria-current',i===active?'true':'false');});
    figures.forEach(function(f,i){f.classList.toggle('gallery-active',i===active);});
  }
  function goTo(i){i=Math.max(0,Math.min(figures.length-1,i));var pad=parseFloat(getComputedStyle(track).paddingRight)||0;var delta=figures[i].getBoundingClientRect().right-(track.getBoundingClientRect().right-pad);track.scrollBy({left:delta,behavior:reduce?'instant':'smooth'});}
  document.getElementById('gallery-prev').addEventListener('click',function(){goTo(active-1);});
  document.getElementById('gallery-next').addEventListener('click',function(){goTo(active+1);});
  track.addEventListener('keydown',function(e){if(e.target!==track)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();goTo(active+(e.key==='ArrowLeft'?1:-1));}});
  var galleryRAF=0;track.addEventListener('scroll',function(){if(!galleryRAF)galleryRAF=requestAnimationFrame(function(){galleryRAF=0;galleryUpdate();});},{passive:true});galleryUpdate();
  if('IntersectionObserver' in window){
    var v=track.querySelector('video'), reelVisible=false;
    function updateReel(visible){
      if(visible===reelVisible)return;
      reelVisible=visible;
      if(!visible){v.pause();return;}
      if(!reduce&&!document.hidden){v.play().catch(function(){});}
    }
    new IntersectionObserver(function(es){updateReel(es[0].isIntersecting&&es[0].intersectionRatio>=.7);},{threshold:[0,.7]}).observe(v);
    document.addEventListener('visibilitychange',function(){if(document.hidden)v.pause();});
  }
  function refreshDates(){var old=day?dates[day]:null;loadDates();if(day&&dates[day]!==old){day='';document.querySelectorAll('.day').forEach(function(b){b.classList.remove('is-on');b.setAttribute('aria-pressed','false');});}render();}
  setInterval(refreshDates,60000);window.addEventListener('focus',refreshDates);
  waLink.addEventListener('click',function(e){var previous=day?dates[day]:null;refreshDates();if(!day||dates[day]!==previous){e.preventDefault();document.querySelector('.day').focus();}});
  var progress=document.querySelector('.progress');function onScroll(){var max=document.documentElement.scrollHeight-window.innerHeight;progress.style.width=(max>0?window.scrollY/max*100:0)+'%';}window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',function(){onScroll();updateBar();galleryUpdate();});onScroll();
  document.getElementById('year').textContent=new Date().getFullYear();
  render();
})();
