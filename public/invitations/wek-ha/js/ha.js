// Thiệp cưới HẠ — cùng bố cục thiệp Xuân, khác loài hoa và màu chủ đạo
// Toàn bộ dữ liệu nằm ở assets/data/wedding.json (khuôn mẫu chung trong SKILL.md).
// Không ghi tên, ngày, địa chỉ, ảnh... vào file này — chỉ sửa file JSON.

(function () {
  "use strict";

  let weddingData = null;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = () => typeof window.gsap !== "undefined";
  const el = (tag, cls, attrs = {}) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    Object.entries(attrs).forEach(([k, v]) => (n[k] = v));
    return n;
  };
  const pad = (n) => String(n).padStart(2, "0");

  /* chiều cao màn hình ổn định trên mobile */
  (function setAppHeight() {
    let lastW = 0;
    const apply = () => {
      if (innerWidth === lastW) return;
      lastW = innerWidth;
      document.documentElement.style.setProperty("--app-h", innerHeight + "px");
    };
    apply();
    addEventListener("resize", apply);
  })();
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);

  /* =========================================================
     NẠP & GẮN DỮ LIỆU
     ========================================================= */
  async function loadWeddingData() {
    const res = await fetch("./assets/data/wedding.json");
    if (!res.ok) throw new Error("Máy chủ trả về mã lỗi " + res.status + ".");
    weddingData = await res.json();
    const ev = weddingData.event;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ev.date || "");
    if (!m) throw new Error("event.date không hợp lệ (cần YYYY-MM-DD).");
    const [, y, mo, d] = m;
    ev.weekday = new Date(`${ev.date}T12:00:00+07:00`)
      .toLocaleDateString("vi-VN", { weekday: "long", timeZone: "Asia/Ho_Chi_Minh" })
      .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
    ev.day = pad(Number(d));
    ev.monthNum = pad(Number(mo));
    ev.month = "Tháng " + Number(mo);
    ev.year = y;
    ev.dateHuman = `${Number(d)} tháng ${Number(mo)}, ${y}`;
    // "(Tức ngày 19/11 Bính Ngọ)" -> "19/11 Bính Ngọ"
    ev.lunarShort = String(ev.lunarDate || "").replace(/^\(?\s*(tức\s*)?(ngày\s*)?/i, "").replace(/\)\s*$/, "");
    const c = weddingData.couple;
    c.dateDisplay = `${pad(d)} · ${pad(mo)} · ${y}`;
    c.dateCompact = `${pad(d)}.${pad(mo)}.${y}`;
    c.dateYear = String(y);
    const values = { groom: c.groom.name, bride: c.bride.name, dateCompact: c.dateCompact, dateHuman: ev.dateHuman, venue: ev.venue || "" };
    const render = (t) => String(t || "").replace(/\{(\w+)\}/g, (a, k) => (k in values ? values[k] : a));
    weddingData.site.title = render(weddingData.site.title);
    weddingData.site.description = render(weddingData.site.description);
  }

  const getValue = (path) => path.split(".").reduce((v, k) => (v == null ? undefined : v[k]), weddingData);

  function bindData() {
    $$("[data-wedding]").forEach((n) => {
      const v = getValue(n.dataset.wedding);
      if (typeof v === "string" || typeof v === "number") n.textContent = v;
      else console.error("Không tìm thấy dữ liệu:", n.dataset.wedding);
    });
    $$("[data-wedding-content]").forEach((n) => {
      const v = getValue(n.dataset.weddingContent);
      if (typeof v === "string") n.setAttribute("content", v);
    });
    $$("[data-wedding-src]").forEach((n) => {
      const v = getValue(n.dataset.weddingSrc);
      if (typeof v === "string" && v) n.src = v;
      else console.error("Đường dẫn ảnh/âm thanh không hợp lệ:", n.dataset.weddingSrc);
    });
    $$("[data-wedding-alt]").forEach((n) => {
      const v = getValue(n.dataset.weddingAlt);
      if (typeof v === "string") n.alt = v;
    });
    $$("[data-wedding-lines]").forEach((n) => {
      const lines = getValue(n.dataset.weddingLines);
      if (!Array.isArray(lines)) return;
      n.replaceChildren();
      lines.forEach((line, i) => {
        if (i) n.appendChild(document.createElement("br"));
        n.appendChild(document.createTextNode(line));
      });
    });
    const guest = new URLSearchParams(location.search).get("to");
    if (guest) $("#gate-guest").textContent = guest.replace(/[<>]/g, "").slice(0, 60);
  }

  /* =========================================================
     HERO — bìa poster: mỗi dải ảnh chứa đủ bộ ảnh bìa, đổi ảnh đồng loạt
     ========================================================= */
  function buildHero() {
    const slides = weddingData.images.heroSlides || [];
    $$(".hx-pic").forEach((pic) =>
      slides.forEach((s, i) => {
        const img = el("img", i === 0 ? "is-active" : "", { src: s.src, alt: i === 0 ? s.alt || "" : "" });
        if (i === 0) img.fetchPriority = "high";
        pic.appendChild(img);
      }),
    );
    // cánh hoa rơi chỉ hiện khi đã cuộn qua ảnh bìa
    const hero = $(".hx");
    const onScroll = () => document.body.classList.toggle("at-hero", scrollY < hero.offsetHeight * 0.7);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
  }
  function startHeroSlideshow() {
    const n = (weddingData.images.heroSlides || []).length;
    if (n < 2) return;
    let i = 0;
    setInterval(() => {
      const k = (i + 1) % n;
      $$(".hx-pic").forEach((pic) => {
        pic.children[i].classList.remove("is-active");
        pic.children[k].classList.add("is-active");
      });
      i = k;
    }, 5200);
  }

  /* =========================================================
     THƯ NGỎ — viền ren vỏ sò cho tấm thiệp, ảnh dâu rể trong 2 mặt dây chuyền
     ========================================================= */
  function buildIntro() {
    const card = $("#lace-card");
    if (!card) return;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.classList.add("lace-frame");
    svg.setAttribute("aria-hidden", "true");
    card.prepend(svg);
    const draw = () => {
      const w = card.offsetWidth, h = card.offsetHeight;
      if (!w || !h) return;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const r = 9; // bán kính vỏ sò
      const edge = (x0, y0, x1, y1) => {
        const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / (2 * r)));
        const s = len / n / 2;
        let d = "";
        for (let k = 1; k <= n; k++) d += ` A${s.toFixed(2)} ${s.toFixed(2)} 0 0 1 ${(x0 + ((x1 - x0) * k) / n).toFixed(2)} ${(y0 + ((y1 - y0) * k) / n).toFixed(2)}`;
        return d;
      };
      const a = r, b = w - r, c = h - r;
      const outline = `M${a} ${a}` + edge(a, a, b, a) + edge(b, a, b, c) + edge(b, c, a, c) + edge(a, c, a, a) + "Z";
      // lỗ đục: 1 hàng lỗ to + 1 hàng lỗ nhỏ chạy quanh viền
      const ring = (ins, gap, rad) => {
        let out = "";
        const W = w - 2 * ins, H = h - 2 * ins;
        const nx = Math.round(W / gap), ny = Math.round(H / gap);
        for (let i = 0; i <= nx; i++) {
          const x = ins + (W * i) / nx;
          out += `<circle cx="${x.toFixed(1)}" cy="${ins}" r="${rad}"/><circle cx="${x.toFixed(1)}" cy="${h - ins}" r="${rad}"/>`;
        }
        for (let j = 1; j < ny; j++) {
          const y = ins + (H * j) / ny;
          out += `<circle cx="${ins}" cy="${y.toFixed(1)}" r="${rad}"/><circle cx="${w - ins}" cy="${y.toFixed(1)}" r="${rad}"/>`;
        }
        return out;
      };
      svg.innerHTML = `
        <defs><pattern id="lace-pat" patternUnits="userSpaceOnUse" width="220" height="220">
          <rect width="220" height="220" fill="#faf5ec"/>
          <image href="./assets/img/lace-texture.webp" width="220" height="220" preserveAspectRatio="xMidYMid slice" style="mix-blend-mode:multiply" opacity="0.3"/>
        </pattern></defs>
        <path d="${outline}" fill="url(#lace-pat)"/>
        <path d="${outline}" fill="none" stroke="rgb(0 0 0 / 12%)" stroke-width="1"/>
        <g class="lace-holes">${ring(17, 21, 3)}</g>
        <g class="lace-holes lace-holes--s">${ring(26, 10, 1.2)}</g>
        <rect x="32" y="32" width="${w - 64}" height="${h - 64}" fill="#fbf7f0" stroke="rgb(0 0 0 / 10%)"/>`;
    };
    draw();
    if (window.ResizeObserver) new ResizeObserver(draw).observe(card);

  }

  /* =========================================================
     ALBUM — các khối ảnh lơ lửng, xếp so le sát nhau (9 ô / cụm, cụm sau lật gương)
     ========================================================= */
  // [x, y, rộng, cao] theo % chiều rộng khung
  const FLOAT_SLOTS = [
    [3, 8, 30, 44], [36, 0, 31, 45], [70, 14, 28, 40],
    [8, 57, 22, 31], [33, 49, 33, 47], [70, 59, 24, 34],
    [2, 96, 36, 51], [41, 102, 23, 33], [68, 99, 30, 43],
  ];
  const FLOAT_H = 147; // chiều cao 1 cụm (% chiều rộng)

  function setupAlbum() {
    // lưới ảnh kiểu tạp chí: 12 ô ảnh (trục giữa hàng trên/dưới mỗi hàng 2 ảnh) bao quanh chữ The Wedding
    const list = (weddingData.images.gallery || []).filter(Boolean);
    const board = $("#float-board");
    const bg = $("#float-bg-img");
    if (list[0]) bg.src = list[0];
    board.classList.add("ag");
    board.replaceChildren();
    if (!list.length) return;
    const lb = $("#lightbox");
    ["a", "b", "k", "c", "d", "e", "f", "g", "h", "i", "l", "j"].forEach((slot, i) => {
      const src = list[i % list.length];
      const f = el("figure", "fl ag-" + slot);
      f.dataset.depth = "0";
      f.appendChild(el("img", "", { src, alt: "Ảnh cưới", loading: "lazy" }));
      f.addEventListener("click", () => {
        showPhoto(i);
        lb.hidden = false;
      });
      board.appendChild(f);
    });
    // nền giữa: ảnh mờ gợn sóng, lần lượt chuyển ảnh nối tiếp (GSAP + bộ lọc SVG)
    const wave = el("div", "ag-wave");
    wave.setAttribute("aria-hidden", "true");
    wave.innerHTML =
      '<svg width="0" height="0" style="position:absolute"><filter id="ag-ripple" x="-10%" y="-10%" width="120%" height="120%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.012 0.032" numOctaves="2" seed="4" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="28" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      // bộ lọc sóng nhẹ cho mọi ảnh trong lưới (gợn ít hơn để ảnh vẫn rõ)
      '<filter id="ag-ripple-s" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.01 0.03" numOctaves="1" seed="9" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
    const pics = list.slice(0, 6).map((src, i) => el("img", i ? "" : "is-on", { src, alt: "" }));
    pics.forEach((p) => wave.appendChild(p));
    board.appendChild(wave);
    const mid = el("div", "ag-mid");
    mid.append(el("p", "ag-the", { textContent: "The" }), el("p", "ag-wed", { textContent: "Wedding" }));
    board.appendChild(mid);
    let active = 0;
    const count = el("span", "album-count");
    lb.appendChild(count);
    function showPhoto(index) {
      active = (index + list.length) % list.length;
      const image = $("img", lb);
      image.src = list[active];
      image.alt = "Ảnh cưới " + (active + 1);
      count.textContent = (active + 1) + " / " + list.length;
    }
    for (const step of [-1, 1]) {
      const button = el("button", "album-nav", { type: "button", textContent: step < 0 ? "‹" : "›" });
      button.setAttribute("aria-label", step < 0 ? "Ảnh trước" : "Ảnh tiếp theo");
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        showPhoto(active + step);
      });
      lb.appendChild(button);
    }
    document.addEventListener("keydown", (event) => {
      if (lb.hidden) return;
      if (event.key === "Escape") lb.hidden = true;
      if (event.key === "ArrowLeft") showPhoto(active - 1);
      if (event.key === "ArrowRight") showPhoto(active + 1);
    });
    lb.addEventListener("click", () => (lb.hidden = true));

    // ảnh nền giữa: chuyển ảnh nối tiếp + sóng gợn lay chuyển liên tục
    let k = 0;
    if (pics.length > 1)
      setInterval(() => {
        if (document.hidden) return;
        pics[k].classList.remove("is-on");
        k = (k + 1) % pics.length;
        pics[k].classList.add("is-on");
      }, 4200);
    if (!hasGsap() || reduceMotion) return;
    const tweens = [];
    // sóng vỗ: cứ 6 giây một lượt — gợn nước lan qua các ảnh theo đường chéo rồi lặng hẳn (ảnh đứng yên, không méo mặt)
    const disp = wave.querySelector("#ag-ripple feDisplacementMap");
    const dispS = wave.querySelector("#ag-ripple-s feDisplacementMap");
    disp.setAttribute("scale", "0");
    dispS.setAttribute("scale", "0");
    const POS = { a: [0, 0], b: [0, 1], k: [0, 2], c: [0, 3], d: [1, 0], e: [1, 3], f: [2, 0], g: [2, 3], h: [3, 0], i: [3, 1], l: [3, 2], j: [3, 3] };
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 3.6, delay: 1 });
    tl.to(dispS, { attr: { scale: 9 }, duration: 0.7, ease: "sine.out" }, 0)
      .to(dispS, { attr: { scale: 0 }, duration: 1.2, ease: "sine.inOut" }, 1.2)
      .to(disp, { attr: { scale: 26 }, duration: 0.9, ease: "sine.out" }, 0.2)
      .to(disp, { attr: { scale: 0 }, duration: 1.3, ease: "sine.inOut" }, 1.3);
    $$(".fl", board).forEach((f) => {
      const slot = (f.className.match(/ag-(\w)/) || [])[1];
      const [r, c] = POS[slot] || [0, 0];
      const at = (r + c) * 0.16;
      tl.to($("img", f), { yPercent: -2.5, scale: 1.05, duration: 0.45, ease: "sine.out" }, at).to($("img", f), { yPercent: 0, scale: 1, duration: 0.7, ease: "sine.inOut" }, at + 0.45);
    });
    tweens.push(tl);
    // ra khỏi màn hình thì dừng sóng cho nhẹ máy
    if ("IntersectionObserver" in window)
      new IntersectionObserver(([e]) => tweens.forEach((t) => (e.isIntersecting ? t.resume() : t.pause()))).observe(board);
    gsap.fromTo(pics, { xPercent: -3, yPercent: 2, scale: 1.08 }, { xPercent: 3, yPercent: -2, scale: 1.16, rotation: 1.5, duration: 5.5, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.7, from: "start" } });
  }

  /* =========================================================
     THÔNG TIN — lịch trình xếp theo giờ · địa điểm
     ========================================================= */
  function buildSchedule() {
    // chỉ 2 mốc: giờ làm lễ và giờ khai tiệc
    const ev = weddingData.event;
    const sc = ev.schedule || [];
    const cer = sc.find((x) => /thành hôn|lễ cưới|vu quy/i.test(x.label)) || sc[0];
    const feast = ev.time ? { label: "Khai tiệc", time: ev.time } : sc.find((x) => /tiệc|cỗ/i.test(x.label));
    if (cer) $("#sb-cer").textContent = cer.time;
    else $("#sb-cer-l").parentElement.remove();
    if (feast) $("#sb-feast").textContent = feast.time;
    else $("#sb-feast-l").parentElement.remove();
    // mép giấy xé ngẫu nhiên
    const torn = (seed) => {
      let r = seed;
      const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
      const pts = [];
      const edge = (n, f) => { for (let i = 0; i < n; i++) pts.push(f(i / n, rnd())); };
      edge(26, (t, q) => [t * 100, q * 2.2]);
      edge(34, (t, q) => [100 - q * 2.6, t * 100]);
      edge(26, (t, q) => [100 - t * 100, 100 - q * 2.2]);
      edge(34, (t, q) => [q * 2.6, 100 - t * 100]);
      return "polygon(" + pts.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(",") + ")";
    };
    $$(".sb-sheet, .sb-scrap").forEach((n, i) => n.style.setProperty("--torn", torn(17 + i * 31)));
  }
  /* hai bên gia đình trong phần Thông tin lễ cưới (ông/bà + địa chỉ) */
  function buildFamilies() {
    const box = $("#sb-fam");
    if (!box) return;
    const title = (name, who) => (!name ? "" : /^(ông|bà|cụ)\s/i.test(name) ? name : `${who} ${name}`);
    let any = false;
    $$(".sb-f", box).forEach((col) => {
      const p = (weddingData.couple[col.dataset.side] || {});
      const parents = p.parents || {};
      const names = [title(parents.father, "Ông"), title(parents.mother, "Bà")].filter(Boolean);
      const nameEl = $(".sb-f-n", col);
      nameEl.replaceChildren();
      names.forEach((n, i) => {
        if (i) nameEl.appendChild(document.createElement("br"));
        nameEl.appendChild(document.createTextNode(n));
      });
      $(".sb-f-a", col).textContent = (p.address || []).join(" ");
      col.hidden = !names.length;
      any = any || names.length > 0;
    });
    box.hidden = !any;
  }
  function buildVenue() {
    const loc = (weddingData.locations || [])[0];
    if (!loc) return;
    $("#venue-name").textContent = loc.label;
    $("#venue-addr").textContent = loc.address || "";
    const q = encodeURIComponent(loc.address);
    $("#venue-link").href = loc.mapUrl || `https://www.google.com/maps/search/?api=1&query=${q}`;
  }

  /* =========================================================
     ĐẾM NGƯỢC — thẻ số lật + lưu vào Google Calendar
     ========================================================= */
  function setupCountdown() {
    buildCalendar();
    const { date, countdownTime } = weddingData.event;
    const target = new Date(`${date}T${countdownTime || "00:00"}:00+07:00`).getTime();
    const units = Object.fromEntries(["days", "hours", "minutes", "seconds"].map((u) => [u, $(`[data-unit="${u}"]`)]));
    const set = (node, v) => {
      const ring = node.closest(".ring");
      if (ring) ring.style.setProperty("--p", Math.min(100, (Number(v) / Number(ring.dataset.max)) * 100).toFixed(1));
      if (node.textContent === v) return;
      node.textContent = v;
      if (hasGsap() && !reduceMotion) gsap.fromTo(node, { yPercent: -40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: "power2.out" });
    };
    let timer;
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const s = Math.floor(diff / 1000);
      set(units.days, pad(Math.floor(s / 86400)));
      set(units.hours, pad(Math.floor((s % 86400) / 3600)));
      set(units.minutes, pad(Math.floor((s % 3600) / 60)));
      set(units.seconds, pad(s % 60));
      if (diff === 0) {
        $("#countdown-note").textContent = "Cảm ơn bạn đã cùng chúng mình đi qua ngày trọng đại.";
        clearInterval(timer);
      }
    };
    timer = setInterval(tick, 1000);
    tick();

    const btn = $("#cd-save");
    const start = new Date(`${date}T${countdownTime || weddingData.event.time || "09:00"}:00+07:00`);
    if (isNaN(start)) return (btn.hidden = true);
    const fmt = (t) => t.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const loc = (weddingData.locations || [])[0] || {};
    const u = new URL("https://calendar.google.com/calendar/render");
    u.searchParams.set("action", "TEMPLATE");
    u.searchParams.set("text", `Đám cưới ${weddingData.couple.groom.name} & ${weddingData.couple.bride.name}`);
    u.searchParams.set("dates", `${fmt(start)}/${fmt(new Date(start.getTime() + 4 * 3600e3))}`);
    if (loc.address) u.searchParams.set("location", loc.address);
    btn.href = u.toString();
  }

  /* dải 7 ngày của tuần cưới (Thứ Hai → Chủ Nhật), ngày cưới nổi bật */
  function buildCalendar() {
    const [y, m, d] = weddingData.event.date.split("-").map(Number);
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    $("#week-m").textContent = `${MONTHS[m - 1]} · ${y}`;
    const day = new Date(Date.UTC(y, m - 1, d));
    const offset = (day.getUTCDay() + 6) % 7;
    const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const box = $("#week");
    for (let k = 0; k < 7; k++) {
      const t = new Date(day.getTime() + (k - offset) * 86400000);
      const w = el("div", "wd" + (k === offset ? " is-day" : ""));
      w.append(el("i", "", { textContent: names[k] }), el("b", "", { textContent: String(t.getUTCDate()) }));
      box.appendChild(w);
    }
  }

  /* =========================================================
     HỘP THOẠI · TOAST · SAO CHÉP
     ========================================================= */
  function openModal(m) {
    m.hidden = false;
    const f = m.querySelector("button, [href], input");
    if (f) f.focus();
    if (hasGsap() && !reduceMotion) gsap.fromTo(m.querySelector(".modal-card"), { y: 30, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: "power3.out" });
  }
  function setupModals() {
    $$(".modal").forEach((m) => m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-close]")) m.hidden = true;
    }));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") $$(".modal").forEach((m) => (m.hidden = true));
    });
  }
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-shown"), 2200);
  }
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = el("textarea", "", { value: text });
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast("Đã sao chép số tài khoản");
  }

  /* =========================================================
     MỪNG CƯỚI — phong bao lì xì mở ra mã QR
     ========================================================= */
  function setupGift() {
    $("#lixi-names").textContent = `${weddingData.couple.groom.name} & ${weddingData.couple.bride.name}`;
    const gift = weddingData.gift || {};
    const sides = ["groom", "bride"].filter((s) => gift[s]);
    const tabs = $("#gift-tabs");
    const panels = $("#gift-panels");
    const label = { groom: "Chú rể", bride: "Cô dâu" };
    sides.forEach((side, i) => {
      const g = gift[side];
      const panel = el("div", "gift-panel");
      panel.id = "gift-panel-" + side;
      panel.setAttribute("role", "tabpanel");
      panel.hidden = i > 0;
      if (g.qr) {
        const qr = el("div", "gift-qr");
        qr.appendChild(el("img", "", { src: g.qr, alt: "Mã QR mừng cưới " + label[side].toLowerCase() }));
        panel.appendChild(qr);
      }
      if (g.holder) panel.appendChild(el("p", "gift-line", { textContent: g.holder }));
      if (g.bank) panel.appendChild(el("p", "gift-line", { textContent: g.bank }));
      if (g.accountNumber) {
        panel.appendChild(el("p", "gift-account", { textContent: g.accountNumber }));
        const b = el("button", "btn btn--red", { type: "button", textContent: "Sao chép số tài khoản" });
        b.addEventListener("click", () => copyText(g.accountNumber));
        panel.appendChild(b);
      }
      panels.appendChild(panel);
      if (sides.length > 1) {
        const tab = el("button", "", { type: "button", textContent: label[side] });
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-selected", String(i === 0));
        tab.addEventListener("click", () => {
          $$("button", tabs).forEach((b) => b.setAttribute("aria-selected", String(b === tab)));
          $$(".gift-panel", panels).forEach((p) => (p.hidden = p !== panel));
        });
        tabs.appendChild(tab);
      }
    });
    const tag = $("#gift-tag");
    $("#gift-open").addEventListener("click", () => {
      if (!sides.length) return toast("Chưa có thông tin mừng cưới");
      tag.classList.add("is-flipped");
    });
    $("#gift-back").addEventListener("click", () => tag.classList.remove("is-flipped"));
  }

  /* =========================================================
     GỬI LỜI CHÚC (Google Apps Script)
     ========================================================= */
  function setupRsvp() {
    const form = $("#rsvp-form");
    const status = $("#rsvp-status");
    const row = $("[data-when-attend]", form);
    const submit = $('button[type="submit"]', form);
    form.addEventListener("change", (e) => {
      if (e.target.name === "attend") row.hidden = e.target.value !== "yes";
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      if (data.website) return;
      const name = (data.name || "").trim();
      if (!name) {
        status.textContent = "Bạn vui lòng nhập tên nhé.";
        form.elements.name.focus();
        return;
      }
      const endpoint = weddingData.rsvp && weddingData.rsvp.endpoint;
      if (!endpoint) {
        status.textContent = "Chức năng gửi lời chúc chưa được kết nối.";
        console.error("[rsvp] Chưa cấu hình rsvp.endpoint trong assets/data/wedding.json.");
        return;
      }
      const attending = data.attend === "yes";
      submit.disabled = true;
      status.textContent = "Đang gửi...";
      try {
        await fetch(endpoint, {
          method: "POST",
          mode: "no-cors",
          body: new URLSearchParams({
            name,
            attend: attending ? "Tham dự" : "Không tham dự",
            side: attending ? data.side : "",
            guests: attending ? data.guests : "",
            message: (data.message || "").trim(),
          }),
        });
        status.textContent = "";
        $("#thanks-text").textContent = attending
          ? `${name} ơi, cảm ơn bạn đã phản hồi. Chúng mình rất mong được gặp bạn trong ngày vui.`
          : `${name} ơi, cảm ơn lời chúc của bạn. Tiếc là không được gặp bạn hôm ấy.`;
        form.reset();
        row.hidden = false;
        openModal($("#thanks-modal"));
      } catch (err) {
        console.error("[rsvp]", err);
        status.textContent = "Gửi chưa thành công, bạn thử lại giúp chúng mình nhé.";
      } finally {
        submit.disabled = false;
      }
    });
  }

  /* =========================================================
     NHẠC NỀN
     ========================================================= */
  const music = () => $("#bg-music");
  function setupMusic() {
    const a = music();
    const btn = $("#music-toggle");
    const sync = () => {
      btn.setAttribute("aria-pressed", String(!a.paused));
      btn.setAttribute("aria-label", a.paused ? "Bật nhạc" : "Tắt nhạc");
    };
    a.addEventListener("play", sync);
    a.addEventListener("pause", sync);
    btn.addEventListener("click", () => (a.paused ? playMusic() : a.pause()));
  }
  function playMusic() {
    const a = music();
    if (a && a.src) a.play().catch(() => {});
  }

  /* ---- bướm trắng: bay từ giữa ra (cổng) hoặc lượn ngang (hero) ---- */
  const FLY_SVG = '<svg viewBox="-40 -30 80 60"><g fill="currentColor"><path class="w-l" d="M-2,-4 C-14,-14 -36,-16 -38,-10 C-36,-4 -14,-2 -2,-2Z" opacity=".75"/><path class="w-l" d="M-2,0 C-14,2 -34,8 -35,14 C-30,16 -12,8 -2,2Z" opacity=".6"/><path class="w-r" d="M2,-4 C14,-14 36,-16 38,-10 C36,-4 14,-2 2,-2Z" opacity=".75"/><path class="w-r" d="M2,0 C14,2 34,8 35,14 C30,16 12,8 2,2Z" opacity=".6"/></g><path d="M0,-12 L0,28" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="-13" r="3.4" fill="currentColor"/></svg>';
  const FLY_COLORS = ["#4a5e70", "#657a8c", "#394a55", "#869da5"];
  function flyOut(stage, n) {
    if (reduceMotion || !stage) return;
    for (let k = 0; k < n; k++) {
      const b = el("span", "fly");
      b.innerHTML = FLY_SVG;
      b.style.color = FLY_COLORS[k % FLY_COLORS.length];
      Object.assign(b.style, { left: "50%", top: "58%" });
      stage.appendChild(b);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, r = 280 + Math.random() * 240, s = 0.7 + Math.random() * 0.6;
      const ang = (a * 180) / Math.PI + 90;
      b.animate(
        [
          { transform: `translate(-50%,-50%) rotate(${ang}deg) scale(${s * 0.3})`, opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { transform: `translate(${Math.cos(a) * r * 0.5 + (Math.random() - 0.5) * 90}px, ${Math.sin(a) * r * 0.5}px) rotate(${ang + 20}deg) scale(${s})`, offset: 0.55 },
          { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) rotate(${ang}deg) scale(${s})`, opacity: 0 },
        ],
        { duration: 2200 + Math.random() * 1400, delay: Math.random() * 400, easing: "cubic-bezier(.3,.5,.4,1)", fill: "both" },
      ).onfinish = () => b.remove();
    }
  }
  function heroFlyers() {
    if (reduceMotion) return;
    const hero = $(".hero");
    const go = () => {
      const b = el("span", "fly");
      b.innerHTML = FLY_SVG;
      b.style.color = "#e3eaf7";
      hero.appendChild(b);
      const y0 = 25 + Math.random() * 35, ltr = Math.random() < 0.5;
      b.animate(
        [
          { left: ltr ? "-10%" : "105%", top: y0 + "%", transform: `rotate(${ltr ? 90 : -90}deg)` },
          { left: "40%", top: y0 - 6 + "%", transform: `rotate(${ltr ? 70 : -70}deg)`, offset: 0.4 },
          { left: "55%", top: y0 + 4 + "%", transform: `rotate(${ltr ? 110 : -110}deg)`, offset: 0.6 },
          { left: ltr ? "105%" : "-10%", top: y0 - 10 + "%", transform: `rotate(${ltr ? 90 : -90}deg)` },
        ],
        { duration: 6000 + Math.random() * 3000, easing: "ease-in-out" },
      ).onfinish = () => b.remove();
    };
    go();
    setInterval(go, 8000);
  }
  /* =========================================================
     CỔNG — 4 cánh ren (kiểu wek-2): con dấu sáp tan, 4 cánh từ từ mở, bướm trắng bay ra
     ========================================================= */
  function setupGate(onReveal, onDone) {
    const gate = $("#gate");
    const seal = $("#gate-seal");
    let opened = false;
    let introTl = null;

    /* ---- dựng viền ren + lỗ đục cho 2 cánh bên theo kích thước thật của cổng ---- */
    const SVGNS = "http://www.w3.org/2000/svg";
    const env = $(".envelope", gate);
    function buildLace() {
      const W = env.clientWidth;
      const H = env.clientHeight;
      const top = { x: W * 0.14, y: -24 }; // mép cánh chạm cạnh trên
      const tip = { x: W * 0.56, y: H * 0.5 }; // mũi cánh (dưới con dấu)
      const bot = { x: W * 0.14, y: H + 24 }; // mép cánh chạm cạnh dưới
      const SCALLOP = Math.max(20, W * 0.062); // bề rộng 1 lá ren
      const TIP_D = W * 0.085; // độ lớn lá duy nhất ở mũi
      const HOLE_IN = 6.5; // lỗ đục cách mép ren
      const HOLE_GAP = 6.2; // khoảng cách giữa 2 lỗ
      const pts = [top];
      const holes = [];
      const inner = [];

      // 1 lá ren: nửa vòng tròn từ P tới Q, phình ra phía ngoài cánh
      function lobe(P, Q, out) {
        const C = { x: (P.x + Q.x) / 2, y: (P.y + Q.y) / 2 };
        const r = Math.hypot(Q.x - P.x, Q.y - P.y) / 2;
        const a0 = Math.atan2(P.y - C.y, P.x - C.x);
        const mid = a0 + Math.PI / 2;
        const s = Math.cos(mid) * out.x + Math.sin(mid) * out.y > 0 ? 1 : -1;
        const N = Math.max(8, Math.round(r / 2));
        for (let i = 1; i <= N; i++) {
          const a = a0 + s * Math.PI * (i / N);
          pts.push({ x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r });
        }
        const rh = r - HOLE_IN;
        if (rh > 2) {
          const n = Math.max(2, Math.round((Math.PI * rh) / HOLE_GAP));
          for (let i = 1; i < n; i++) {
            const a = a0 + s * Math.PI * (i / n);
            holes.push({ x: C.x + Math.cos(a) * rh, y: C.y + Math.sin(a) * rh });
          }
        }
        const ri = r - HOLE_IN * 1.9;
        if (ri > 2) {
          for (let i = 0; i <= 10; i++) {
            const a = a0 + s * Math.PI * (i / 10);
            inner.push({ x: C.x + Math.cos(a) * ri, y: C.y + Math.sin(a) * ri });
          }
        }
      }
      // cạnh thẳng A→B chia đều thành nhiều lá ren
      function edge(A, B) {
        const L = Math.hypot(B.x - A.x, B.y - A.y);
        const n = Math.max(1, Math.round(L / SCALLOP));
        const ux = (B.x - A.x) / L;
        const uy = (B.y - A.y) / L;
        let nx = uy;
        let ny = -ux;
        if (nx < 0) {
          nx = -nx;
          ny = -ny;
        }
        for (let i = 0; i < n; i++) {
          const P = { x: A.x + (B.x - A.x) * (i / n), y: A.y + (B.y - A.y) * (i / n) };
          const Q = { x: A.x + (B.x - A.x) * ((i + 1) / n), y: A.y + (B.y - A.y) * ((i + 1) / n) };
          lobe(P, Q, { x: nx, y: ny });
        }
      }
      const back = (from, d) => {
        const L = Math.hypot(tip.x - from.x, tip.y - from.y);
        return { x: tip.x + ((from.x - tip.x) / L) * d, y: tip.y + ((from.y - tip.y) / L) * d };
      };
      const t1 = back(top, TIP_D);
      const t2 = back(bot, TIP_D);
      edge(top, t1);
      lobe(t1, t2, { x: 1, y: 0 }); // 1 lá duy nhất ở mũi cánh
      edge(t2, bot);

      const f = (v) => v.toFixed(1);
      const rim = "M" + pts.map((p) => `${f(p.x)} ${f(p.y)}`).join(" L");
      const shape = `${rim} L-40 ${f(H + 40)} L-40 -40 Z`;
      const innerD = "M" + inner.map((p) => `${f(p.x)} ${f(p.y)}`).join(" L");

      $$(".lt-wing", gate).forEach((wing) => {
        wing.querySelector(".lt-face").style.setProperty("--lace", `path("${shape}")`);
        const svg = wing.querySelector(".lt-lace");
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.innerHTML = "";
        const mk = (tag, attrs) => {
          const n = document.createElementNS(SVGNS, tag);
          Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
          svg.appendChild(n);
        };
        mk("path", { d: rim, class: "rim-shadow" });
        mk("path", { d: rim, class: "rim-light" });
        mk("path", { d: innerD, class: "rim-inner" });
        holes.forEach((h) => {
          mk("circle", { cx: f(h.x + 0.4), cy: f(h.y + 0.6), r: "1.75", class: "hole-lip" });
          mk("circle", { cx: f(h.x), cy: f(h.y), r: "1.55", class: "hole" });
        });
      });
    }
    buildLace();
    addEventListener("resize", () => gate.isConnected && !opened && buildLace());

    function finish() {
      gate.remove();
      document.body.classList.remove("is-locked");
      onDone();
    }

    function open() {
      if (opened) return;
      opened = true;
      gate.classList.add("is-opening");

      const unlock = $("#unlock-sound");
      if (unlock) {
        unlock.currentTime = 0;
        unlock.play().catch(() => {});
      }
      setTimeout(() => playMusic(), 900);

      if (!hasGsap() || reduceMotion) {
        gate.classList.add("is-unfolding");
        setTimeout(onReveal, 600);
        setTimeout(finish, reduceMotion ? 50 : 1700);
        return;
      }
      if (introTl) introTl.kill();
      gsap.killTweensOf(seal);

      gsap
        .timeline({ onComplete: finish })
        // chữ trên thư tan đi, con dấu nhấn xuống rồi mờ dần
        .to([".env-text", ".gate-hint"], { opacity: 0, duration: 0.6, ease: "power1.out" }, 0)
        .to(seal, { scale: 0.9, duration: 0.18, ease: "power1.in" }, 0)
        .to(seal, { scale: 1.2, opacity: 0, duration: 0.7, ease: "power2.out" }, 0.18)
        .add(() => typeof butterflies === "function" && butterflies($(".envelope", gate), 9), 0.3) // bướm chỉ có ở thiệp Xuân
        // 4 cánh TỪ TỪ mở ra 4 phía, thiệp hiện dần qua khe hở ở giữa
        .to(".lt-wing--l", { xPercent: -62, duration: 3.2, ease: "power2.inOut" }, 0.45)
        .to(".lt-wing--r", { xPercent: 62, duration: 3.2, ease: "power2.inOut" }, 0.45)
        .to(".lt-flap--t", { yPercent: -102, duration: 3, ease: "power2.inOut" }, 0.9)
        .to(".lt-flap--b", { yPercent: 102, duration: 3, ease: "power2.inOut" }, 0.9)
        // hero bắt đầu chạy chữ khi khe hở đã đủ rộng
        .add(onReveal, 1.7)
        .to(gate, { opacity: 0, duration: 0.5 }, 3.5);
    }

    seal.addEventListener("click", open);

    if (hasGsap() && !reduceMotion) {
      introTl = gsap
        .timeline({ delay: 0.1 })
        .from(".lt-flap--t", { yPercent: -20, opacity: 0, duration: 1, ease: "power3.out" })
        .from(".lt-flap--b", { yPercent: 20, opacity: 0, duration: 1, ease: "power3.out" }, 0)
        .from(".lt-wing--l", { xPercent: -18, opacity: 0, duration: 1.1, ease: "power3.out" }, 0.2)
        .from(".lt-wing--r", { xPercent: 18, opacity: 0, duration: 1.1, ease: "power3.out" }, 0.2)
        .from(seal, { scale: 0.4, opacity: 0, rotate: -30, duration: 0.9, ease: "back.out(1.8)" }, 0.7)
        .from([".env-text > *", ".gate-hint"], { opacity: 0, y: 14, duration: 0.8, stagger: 0.1, ease: "power2.out" }, 0.9)
        // con dấu "thở" nhẹ mời chạm
        .to(seal, { scale: 1.05, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: -1 }, 1.7);
    }
  }

  /* =========================================================
     NHẠC
     ========================================================= */
  /* =========================================================
     HIỆU ỨNG KHI CUỘN
     ========================================================= */
  function setupScrollMotion() {
    if (!hasGsap() || reduceMotion || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const once = (trigger, start = "top 86%") => ({ trigger, start, once: true });
    // tiêu đề: mỗi dòng "viết" ra từ trái sang (dòng 1 trượt từ trái, dòng 2 trượt từ phải, mờ -> nét)
    $(".ttl h2").forEach((h) => {
      const lines = $$(".t1, .t2", h);
      gsap.set(lines, { display: "block" });
      const tl = gsap.timeline({ scrollTrigger: once(h, "top 88%") });
      lines.forEach((ln, i) => {
        tl.fromTo(
          ln,
          { xPercent: i ? 18 : -18, opacity: 0, filter: "blur(6px)", clipPath: "inset(-40% 100% -40% -12%)" },
          { xPercent: 0, opacity: 1, filter: "blur(0px)", clipPath: "inset(-40% -12% -40% -12%)", duration: 1.1, ease: "power3.out", clearProps: "filter,clipPath" },
          i * 0.35,
        );
      });
      // nét gạch mảnh nối tiêu đề với nội dung bên dưới
      const rule = document.createElement("i");
      rule.className = "ttl-rule";
      h.after(rule);
      tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power2.out" }, 0.6);
    });
    $$(".fl").forEach((f) => {
      gsap.from(f, { opacity: 0, scale: 0.86, duration: 1.1, ease: "power3.out", scrollTrigger: once(f, "top 92%") });
      // trôi chậm theo độ sâu khi cuộn (khối "gần" trôi nhanh hơn)
      gsap.fromTo(f, { yPercent: 8 * f.dataset.depth }, { yPercent: -8 * f.dataset.depth, ease: "none", scrollTrigger: { trigger: "#float-board", start: "top bottom", end: "bottom top", scrub: true } });
    });
    gsap.from(".lace-card", { y: 50, opacity: 0, duration: 1.2, ease: "power3.out", scrollTrigger: once(".lace-card") });
    gsap.from(".vp", { y: 60, rotate: (i) => (i ? 18 : -18), opacity: 0, stagger: 0.25, duration: 1.2, ease: "back.out(1.4)", scrollTrigger: once(".vp-stage") });
    gsap.fromTo(".vp-twine path:not(.vp-heart)", { strokeDashoffset: 300 }, { strokeDashoffset: 0, duration: 1.6, delay: 0.6, ease: "power2.out", scrollTrigger: once(".vp-stage") });
    gsap.from(".vp-heart, .vp-amp", { scale: 0, transformOrigin: "50% 50%", stagger: 0.2, duration: 0.8, delay: 1.2, ease: "back.out(2.5)", scrollTrigger: once(".vp-stage") });
    gsap.from(".sb-sheet", { y: 50, rotate: -4, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: once(".sb") });
    gsap.from(".sb-scrap", { scale: 0.8, opacity: 0, stagger: 0.12, duration: 0.8, ease: "back.out(1.6)", scrollTrigger: once(".sb") });
    gsap.from(".sb-clip", { y: -30, opacity: 0, duration: 0.6, delay: 0.6, ease: "back.out(2)", scrollTrigger: once(".sb") });
    gsap.from(".sb-flower", { x: -60, rotate: -10, opacity: 0, duration: 1.1, delay: 0.4, ease: "power3.out", scrollTrigger: once(".sb") });
    gsap.from(".sb-t", { y: 20, opacity: 0, stagger: 0.2, duration: 0.8, scrollTrigger: once(".sb-times") });
    gsap.from(".notebook", { y: 40, rotate: -2, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: once(".notebook") });
    $$(".venue, .cd-note, .lead, .thanks-big, .thanks-names").forEach((n) =>
      gsap.from(n, { y: 26, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: once(n) }),
    );
  }
  function playHeroIntro() {
    startHeroSlideshow();
    if (!hasGsap() || reduceMotion) return;
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .fromTo(".hx-strip", { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.4, stagger: 0.18, ease: "power4.inOut" }, 0.1)
      .from(".hx-pic", { scale: 1.15, duration: 2.4, ease: "power2.out" }, 0.1)
      .fromTo(".hx-word", { clipPath: (i) => ["inset(0 100% 0 0)", "inset(0 100% 0 0)", "inset(0 100% 0 37%)"][i] }, { clipPath: (i) => ["inset(0 0% 0 0)", "inset(0 63% 0 0)", "inset(0 11% 0 37%)"][i], duration: 1.6, ease: "power3.inOut" }, 0.7)
      .from(".hx-names > *", { y: 16, opacity: 0, filter: "blur(6px)", stagger: 0.3, duration: 1.3, clearProps: "filter" }, 1.4)
      .fromTo(".hx-arch path", { strokeDasharray: 2200, strokeDashoffset: 2200 }, { strokeDashoffset: 0, duration: 2.2, stagger: 0.2, ease: "power2.inOut" }, 0.3)
      .from(".hx-tw", { opacity: 0, scale: 0, stagger: 0.12, duration: 0.6 }, 1.8)
      .from(".hx-brand, .hx-note, .hx-est, .hx-code, .hx-foot, .hx-vline", { opacity: 0, y: 10, stagger: 0.05, duration: 0.8 }, 1.6)
      .from(".hx-sign", { opacity: 0, x: 20, duration: 1.2 }, 2.1);
  }


  function setupPetals() {
    if (reduceMotion) return;
    const canvas = $("#petal-canvas");
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let W, H, running = true;
    const resize = () => {
      W = canvas.width = innerWidth * dpr;
      H = canvas.height = innerHeight * dpr;
    };
    resize();
    addEventListener("resize", resize);

    /* vẽ sẵn sprite hoa cúc hoạ mi: cánh trắng dài, nhụy vàng, nét hơi lệch như vẽ tay */
    const tones = [
      ["#ffffff", "#e9c45a"], ["#fffaf0", "#e2b84c"], ["#fdf6ea", "#efcf6e"],
      ["#ffffff", "#d9aa3c"], ["#fbf3e6", "#e9c45a"],
    ];
    function sprite([petal, core], S, seed) {
      const cv = document.createElement("canvas");
      cv.width = S; cv.height = S;
      const g = cv.getContext("2d");
      let r = seed * 9301 + 49297;
      const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
      const c = S / 2, R = S * 0.46, n = 13 + ((seed * 3) % 5);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + (rnd() - 0.5) * 0.18;
        const L = R * (0.78 + rnd() * 0.22), w = R * (0.11 + rnd() * 0.06);
        g.save();
        g.translate(c, c);
        g.rotate(a);
        g.beginPath();
        g.moveTo(R * 0.14, -w * 0.4);
        g.bezierCurveTo(L * 0.45, -w, L * 0.92, -w * 0.7, L, 0);
        g.bezierCurveTo(L * 0.92, w * 0.7, L * 0.45, w, R * 0.14, w * 0.4);
        g.closePath();
        g.fillStyle = petal;
        g.fill();
        g.lineWidth = Math.max(0.6, S * 0.008);
        g.strokeStyle = "rgba(190,160,120,0.45)"; /* viền be mảnh để hoa trắng vẫn thấy trên nền kem */
        g.stroke();
        g.restore();
      }
      const cr = R * 0.24;
      const gr = g.createRadialGradient(c - cr * 0.3, c - cr * 0.3, cr * 0.1, c, c, cr);
      gr.addColorStop(0, "#f7dc85");
      gr.addColorStop(1, core);
      g.beginPath();
      g.arc(c, c, cr, 0, Math.PI * 2);
      g.fillStyle = gr;
      g.fill();
      g.fillStyle = "rgba(150,110,30,0.35)";
      for (let k = 0; k < 9; k++) {
        const a = rnd() * Math.PI * 2, d = rnd() * cr * 0.7;
        g.beginPath();
        g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, Math.max(0.6, S * 0.01), 0, Math.PI * 2);
        g.fill();
      }
      return cv;
    }

    /* ---- các kiểu vật rơi theo mùa: đọc từ biến CSS --fall-kind (daisy | blossom | leaf | snow) ---- */
    const kind = (getComputedStyle(document.documentElement).getPropertyValue("--fall-kind") || "daisy").trim();
    const mk = (S) => { const cv = document.createElement("canvas"); cv.width = S; cv.height = S; return [cv, cv.getContext("2d")]; };

    /* hoa đào 5 cánh tròn, đầu cánh khía nhẹ, nhụy hồng đậm + nhị */
    function blossomSprite([p1, p2, core], S) {
      const [cv, g] = mk(S); const c = S / 2, R = S * 0.46;
      for (let k = 0; k < 5; k++) {
        g.save(); g.translate(c, c); g.rotate((k / 5) * Math.PI * 2 + 0.2);
        const gr = g.createLinearGradient(0, 0, 0, -R);
        gr.addColorStop(0, p2); gr.addColorStop(1, p1);
        g.beginPath();
        g.moveTo(0, -R * 0.08);
        g.bezierCurveTo(-R * 0.55, -R * 0.3, -R * 0.5, -R * 0.95, -R * 0.12, -R * 0.98);
        g.quadraticCurveTo(0, -R * 0.86, R * 0.12, -R * 0.98);
        g.bezierCurveTo(R * 0.5, -R * 0.95, R * 0.55, -R * 0.3, 0, -R * 0.08);
        g.fillStyle = gr; g.fill();
        g.strokeStyle = "rgba(170,70,100,0.18)"; g.lineWidth = S * 0.008; g.stroke();
        g.restore();
      }
      g.strokeStyle = core; g.lineWidth = Math.max(0.6, S * 0.01);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2; const L = R * (0.3 + (k % 2) * 0.1);
        g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * L, c + Math.sin(a) * L); g.stroke();
        g.beginPath(); g.arc(c + Math.cos(a) * L, c + Math.sin(a) * L, S * 0.018, 0, Math.PI * 2); g.fillStyle = "#e9b44c"; g.fill();
      }
      g.beginPath(); g.arc(c, c, R * 0.14, 0, Math.PI * 2); g.fillStyle = core; g.fill();
      return cv;
    }
    /* một cánh hoa rời */
    function petalSprite([p1, p2], S) {
      const [cv, g] = mk(S); const c = S / 2, R = S * 0.44;
      const gr = g.createLinearGradient(c, c + R, c, c - R);
      gr.addColorStop(0, p2); gr.addColorStop(1, p1);
      g.beginPath();
      g.moveTo(c, c + R);
      g.bezierCurveTo(c - R * 0.75, c + R * 0.3, c - R * 0.7, c - R * 0.85, c - R * 0.12, c - R * 0.92);
      g.quadraticCurveTo(c, c - R * 0.74, c + R * 0.12, c - R * 0.92);
      g.bezierCurveTo(c + R * 0.7, c - R * 0.85, c + R * 0.75, c + R * 0.3, c, c + R);
      g.fillStyle = gr; g.fill();
      return cv;
    }
    /* lá phong 5 thuỳ có gân */
    function leafSprite([c1, c2], S) {
      const [cv, g] = mk(S); const c = S / 2, R = S * 0.44;
      const pts = [[0, -1], [0.22, -0.55], [0.62, -0.72], [0.5, -0.28], [0.98, -0.1], [0.55, 0.08], [0.66, 0.5], [0.2, 0.36], [0.04, 0.62]];
      g.beginPath();
      const P = (x, y) => [c + x * R, c + y * R * 0.95];
      g.moveTo(...P(0, -1));
      pts.slice(1).forEach(([x, y]) => g.lineTo(...P(x, y)));
      [...pts].reverse().slice(1).forEach(([x, y]) => g.lineTo(...P(-x, y)));
      g.closePath();
      const gr = g.createRadialGradient(c, c, R * 0.1, c, c, R);
      gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.fill();
      g.strokeStyle = "rgba(90,30,10,0.35)"; g.lineWidth = S * 0.012;
      [[0, -0.9], [0.85, -0.1], [-0.85, -0.1], [0.55, 0.45], [-0.55, 0.45]].forEach(([x, y]) => {
        g.beginPath(); g.moveTo(...P(0, 0.3)); g.lineTo(...P(x, y)); g.stroke();
      });
      g.beginPath(); g.moveTo(...P(0, 0.3)); g.lineTo(...P(0.02, 0.95)); g.lineWidth = S * 0.02; g.stroke();
      return cv;
    }
    /* bông tuyết 6 cánh có nhánh */
    function snowSprite([c1], S) {
      const [cv, g] = mk(S); const c = S / 2, R = S * 0.44;
      g.strokeStyle = c1; g.lineCap = "round"; g.lineWidth = Math.max(1, S * 0.035);
      g.shadowColor = "rgba(255,255,255,0.8)"; g.shadowBlur = S * 0.06;
      for (let k = 0; k < 6; k++) {
        g.save(); g.translate(c, c); g.rotate((k / 6) * Math.PI * 2);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R); g.stroke();
        [0.45, 0.7].forEach((t) => {
          g.beginPath(); g.moveTo(0, -R * t); g.lineTo(-R * 0.18, -R * (t + 0.16));
          g.moveTo(0, -R * t); g.lineTo(R * 0.18, -R * (t + 0.16)); g.stroke();
        });
        g.restore();
      }
      return cv;
    }

    /* chuông hoa linh lan trắng, đầu có đài xanh */
    function lilySprite([c1, c2], S) {
      const [cv, g] = mk(S); const c = S / 2, R = S * 0.42;
      const gr = g.createRadialGradient(c - R * 0.3, c - R * 0.4, R * 0.1, c, c, R * 1.2);
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.7, c1); gr.addColorStop(1, c2);
      g.beginPath();
      g.moveTo(c - R * 0.42, c - R * 0.5);
      g.bezierCurveTo(c - R * 0.55, c + R * 0.2, c - R * 0.62, c + R * 0.55, c - R * 0.82, c + R * 0.72);
      g.quadraticCurveTo(c - R * 0.5, c + R * 0.58, c - R * 0.36, c + R * 0.82);
      g.quadraticCurveTo(c - R * 0.15, c + R * 0.6, c, c + R * 0.84);
      g.quadraticCurveTo(c + R * 0.15, c + R * 0.6, c + R * 0.36, c + R * 0.82);
      g.quadraticCurveTo(c + R * 0.5, c + R * 0.58, c + R * 0.82, c + R * 0.72);
      g.bezierCurveTo(c + R * 0.62, c + R * 0.55, c + R * 0.55, c + R * 0.2, c + R * 0.42, c - R * 0.5);
      g.quadraticCurveTo(c, c - R * 0.82, c - R * 0.42, c - R * 0.5);
      g.fillStyle = gr; g.fill();
      g.strokeStyle = "rgba(120,150,100,0.45)"; g.lineWidth = S * 0.012; g.stroke();
      g.beginPath(); g.moveTo(c, c - R * 0.7); g.quadraticCurveTo(c + R * 0.2, c - R * 1.0, c + R * 0.05, c - R * 1.08);
      g.strokeStyle = "#7f9a62"; g.lineWidth = S * 0.03; g.lineCap = "round"; g.stroke();
      return cv;
    }

    let bigSprites, smallSprites;
    if (kind === "lotus") {
      const lt = [["#fff5f7", "#f0b0c1"], ["#ffffff", "#f6cad5"], ["#fde9ee", "#e795ab"]];
      bigSprites = lt.map((t) => petalSprite(t, 112));
      smallSprites = lt.map((t) => petalSprite(t, 48));
    } else if (kind === "lily") {
      const tn = [["#f7f8f1", "#dfe7d2"], ["#fbfbf6", "#e8eedf"], ["#f4f6ec", "#d3dfc4"]];
      bigSprites = tn.map((t) => lilySprite(t, 112));
      smallSprites = tn.map((t) => petalSprite(["#ffffff", "#e6ecd9"], 48)).concat(tn.map((t) => lilySprite(t, 48)));
    } else if (kind === "blossom") {
      const pk = [["#fde4ea", "#f4a7bb", "#c2456b"], ["#fff0f3", "#f7bccb", "#b83a60"], ["#fcd5df", "#ee8fa9", "#a93358"]];
      bigSprites = pk.map((t) => blossomSprite(t, 112));
      smallSprites = pk.map((t) => petalSprite(t, 48)).concat(pk.map((t) => petalSprite(t, 48)));
    } else if (kind === "leaf") {
      const lf = [["#f2a33a", "#c4521c"], ["#e8c25a", "#b8761e"], ["#d9622b", "#8f2a14"], ["#f0b35a", "#a8461c"]];
      bigSprites = lf.map((t) => leafSprite(t, 112));
      smallSprites = lf.map((t) => leafSprite(t, 48));
    } else if (kind === "snow") {
      bigSprites = [snowSprite(["#ffffff"], 112), snowSprite(["#f2f2fa"], 112)];
      smallSprites = [snowSprite(["#ffffff"], 48), snowSprite(["#f8fbfc"], 48)];
    } else {
      bigSprites = tones.map((t, i) => sprite(t, 112, i + 1));
      smallSprites = tones.map((t, i) => sprite(t, 48, i + 7));
    }

    function newPetal(initial, big) {
      const r = big ? 15 + Math.random() * 9 : 7 + Math.random() * 4;
      return {
        big,
        img: ((s) => s[(Math.random() * s.length) | 0])(big ? bigSprites : smallSprites),
        x: Math.random() * W,
        y: initial ? Math.random() * H : -40 * dpr,
        r: r * dpr,
        vy: (big ? 0.28 + Math.random() * 0.22 : 0.3 + Math.random() * 0.3) * dpr,
        drift: (Math.random() - 0.5) * 0.25 * dpr,
        sway: (big ? 0.9 : 0.5) * dpr,
        ph: Math.random() * Math.PI * 2,
        vph: (big ? 0.006 : 0.012) + Math.random() * 0.008,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * (big ? 0.008 : 0.02),
        flip: Math.random() * Math.PI * 2,
        vflip: (big ? 0.012 : 0.02) + Math.random() * 0.012,
        o: big ? 0.75 + Math.random() * 0.2 : 0.45 + Math.random() * 0.3,
      };
    }
    const petals = [
      ...Array.from({ length: 9 }, () => newPetal(true, false)),
      ...Array.from({ length: 6 }, () => newPetal(true, true)),
    ];

    let last = 0;
    function frame(t) {
      if (!running) return;
      requestAnimationFrame(frame);
      if (t - last < 30) return; /* ~30fps cho mượt mà nhẹ máy */
      const k = last ? Math.min((t - last) / 16.7, 3) : 1;
      last = t;
      ctx.clearRect(0, 0, W, H);
      petals.forEach((p, i) => {
        p.ph += p.vph * k;
        p.rot += p.vrot * k + Math.sin(p.ph) * 0.002 * k;
        p.flip += p.vflip * k;
        p.x += (p.drift + Math.sin(p.ph) * p.sway) * k;
        p.y += p.vy * k * (0.8 + Math.abs(Math.cos(p.ph)) * 0.4);
        if (p.y > H + 40 * dpr || p.x < -60 * dpr || p.x > W + 60 * dpr) {
          petals[i] = newPetal(false, p.big);
          return;
        }
        const s = p.r * 2;
        ctx.save();
        ctx.globalAlpha = p.o;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(0.35 + Math.abs(Math.cos(p.flip)) * 0.65, 1);
        ctx.drawImage(p.img, -s / 2, -s / 2, s, s);
        ctx.restore();
      });
    }
    document.addEventListener("visibilitychange", () => {
      running = !document.hidden;
      if (running) { last = 0; requestAnimationFrame(frame); }
    });
    requestAnimationFrame(frame);
  }

  function safe(fn) {
    try { fn(); } catch (err) { console.error("[" + fn.name + "]", err); }
  }

  (async function boot() {
    try {
      await loadWeddingData();
    } catch (err) {
      console.error("Không thể tải dữ liệu thiệp cưới từ assets/data/wedding.json:", err);
      return;
    }
    [bindData, buildIntro, buildHero, setupAlbum, buildSchedule, buildVenue, buildFamilies, setupMusic, setupModals, setupRsvp, setupScrollMotion].forEach(safe);
    setupGate(
      () => [playHeroIntro, setupPetals].forEach(safe),
      () => window.ScrollTrigger && ScrollTrigger.refresh(),
    );
  })();
})();
