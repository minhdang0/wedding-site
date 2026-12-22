/*
 * season-extras.js — các phần dùng chung cho bộ thiệp Bốn mùa (Xuân · Hạ · Thu · Đông)
 *   1. Album: ảnh nền chạy lần lượt từng ảnh trong images.gallery
 *   2. Đếm ngược: Ảnh dọc đếm ngày/giờ/phút/giây + tờ lịch khung cổ điển khoanh tim ngày cưới
 *   3. Mừng cưới: vé mời của chú rể & cô dâu, chạm để lật xem mã QR ngân hàng
 *   4. Thank you: scrapbook — khung oval, lịch khoanh ngày cưới, polaroid
 * Mọi chữ / ảnh lấy từ assets/data/wedding.json. Màu lấy từ biến CSS của từng mùa.
 */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsapOk = () => typeof window.gsap !== "undefined" && !reduce;
  const pad = (n) => String(n).padStart(2, "0");
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function el(tag, cls, props) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (props) Object.assign(n, props);
    return n;
  }

  /** ngày giờ lễ chính */
  function mainDate(d) {
    const ev = d.event || {};
    const [y, m, day] = String(ev.date || "").split("-").map(Number);
    return { y, m, day, time: ev.countdownTime || ev.time || "09:00", ok: !!(y && m && day) };
  }

  /* ───────── 1. ALBUM: ảnh nền chạy lần lượt ───────── */
  function albumBackground(d) {
    const list = ((d.images || {}).gallery || []).filter(Boolean);
    const first = $("#float-bg-img");
    if (!first || list.length < 2) return;
    const box = first.parentElement;
    const second = el("img", "float-bg-next", { alt: "" });
    second.setAttribute("aria-hidden", "true");
    box.insertBefore(second, first.nextSibling);
    let i = 0;
    let front = first;
    let back = second;
    first.src = list[0];
    // tải trước ảnh kế tiếp rồi mới cross-fade
    const next = () => {
      i = (i + 1) % list.length;
      const img = new Image();
      img.onload = () => {
        back.src = list[i];
        back.classList.add("is-on");
        front.classList.remove("is-on");
        [front, back] = [back, front];
      };
      img.src = list[i];
    };
    first.classList.add("is-on");
    let visible = false;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(box.closest("section") || box);
    setInterval(() => visible && !document.hidden && next(), reduce ? 9000 : 4500);
  }

  /* ───────── 2. ĐẾM NGƯỢC: Ảnh dọc + tờ lịch khung cổ điển ───────── */
  function calendar(box, d, md) {
    const first = new Date(Date.UTC(md.y, md.m - 1, 1));
    const days = new Date(Date.UTC(md.y, md.m, 0)).getUTCDate();
    const lead = (first.getUTCDay() + 6) % 7; // tuần bắt đầu thứ Hai
    const weekday = ["Chủ Nhật","Thứ Hai","Thứ Ba","Thứ Tư","Thứ Năm","Thứ Sáu","Thứ Bảy"][new Date(Date.UTC(md.y,md.m-1,md.day)).getUTCDay()];
    $(".sd-stamp", box.parentElement).textContent = [pad(md.day), pad(md.m), md.y].join(" · ");
    const monthNames = ["Một","Hai","Ba","Tư","Năm","Sáu","Bảy","Tám","Chín","Mười","Mười Một","Mười Hai"];
    const head = el("h3", "sd-month");
    head.append(el("span", "", {textContent: "Tháng " + monthNames[md.m-1]}), el("small", "", {textContent: String(md.y)}));
    const grid = el("div","sd-cal-g");
    ["T2","T3","T4","T5","T6","T7","CN"].forEach(w=>grid.append(el("span","day",{textContent:w})));
    for (let k = 0; k < lead; k++) grid.append(el("span"));
    for (let k = 1; k <= days; k++) {
      const s = el("span", k === md.day ? "is-day" : "", { textContent: String(k) });
      grid.append(s);
    }
    const foot = el("div", "sd-cal-f");
    const sch = ((d.event || {}).schedule || []).find((x) => /lễ|thành hôn/i.test(x.label || "")) || {};
    foot.append(el("span","",{textContent:sch.label || "Lễ thành hôn"}),el("time","",{textContent:sch.time || md.time}));
    foot.prepend(el("span", "", {textContent: weekday}));
    box.replaceChildren(head, grid, foot);
  }

  function countdown(d) {
    const sec = $("#countdown.sd");
    if (!sec) return;
    const c = d.couple || {};
    const g = (c.groom || {}).name || "";
    const b = (c.bride || {}).name || "";
    const bgph = $("#sd-bgph", sec);
    const im = d.images || {};
    const pick = (x) => (x && typeof x === "object" ? x.src : x);
    const bsrc = pick(im.calendar) || pick(im.countdownMain) || (im.gallery || [])[4];
    if (bgph && bsrc) bgph.src = bsrc;
    const md = mainDate(d);
    const cal = $("#sd-cal", sec);
    if (md.ok && cal) calendar(cal, d, md);

    // Đếm ngược theo giờ Việt Nam
    const target = new Date(`${d.event.date}T${md.time}:00+07:00`).getTime();
    const units = Object.fromEntries(["days", "hours", "minutes", "seconds"].map((u) => [u, $(`[data-unit="${u}"]`, sec)]));
    let timer;
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const s = Math.floor(diff / 1000);
      const v = { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
      for (const k in units) {
        const n = units[k];
        const t = pad(v[k]);
        if (n && n.textContent !== t) {
          n.textContent = t;
          n.classList.toggle("long", t.length > 2);
        }
      }
      if (diff === 0) {
        const note = $(".sd-note", sec);
        if (note) note.textContent = "Cảm ơn bạn đã cùng chúng mình đi qua ngày trọng đại.";
        clearInterval(timer);
      }
    };
    if (!isNaN(target)) {
      timer = setInterval(tick, 1000);
      tick();
    }

    // lưu vào Google Calendar
    const btn = $("#cd-save", sec);
    if (btn && !isNaN(target)) {
      const start = new Date(target);
      const fmt = (t) => t.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
      const loc = (d.locations || [])[0] || {};
      const u = new URL("https://calendar.google.com/calendar/render");
      u.searchParams.set("action", "TEMPLATE");
      u.searchParams.set("text", `Đám cưới ${g} & ${b}`);
      u.searchParams.set("dates", `${fmt(start)}/${fmt(new Date(target + 4 * 3600e3))}`);
      if (loc.address) u.searchParams.set("location", loc.address);
      btn.href = u.toString();
    }
  }

  /* ───────── 3. MỪNG CƯỚI: vé mời — chạm lật ra mã QR ngân hàng ───────── */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-shown"), 2200);
  }
  async function copy(text) {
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

  function gift(d) {
    const list = $("#tk-list");
    if (!list) return;
    const c = d.couple || {};
    const gf = d.gift || {};
    const md = mainDate(d);
    const when = md.ok ? `${pad(md.day)} · ${pad(md.m)} · ${md.y}` : "";
    const sides = ["groom", "bride"].filter((s) => gf[s] && (gf[s].accountNumber || gf[s].qr));
    const word = { groom: ["Gift for the", "Groom", "Chú rể"], bride: ["Gift for the", "Bride", "Cô dâu"] };
    list.textContent = "";
    sides.forEach((side) => {
      const x = gf[side];
      const name = (c[side] || {}).name || "";
      const tk = el("div", "tk", { tabIndex: 0 });
      tk.setAttribute("role", "button");
      tk.setAttribute("aria-pressed", "false");
      tk.setAttribute("aria-label", `Mừng cưới ${word[side][2].toLowerCase()} ${name} — chạm để lật xem mã QR`);
      const inner = el("div", "tk-in");
      // mặt trước
      const front = el("div", "tk-face tk-front");
      const fm = el("div", "tk-main");
      fm.append(el("span", "tk-k", { textContent: word[side][0] }), el("span", "tk-t", { textContent: word[side][1] }), el("span", "tk-n", { textContent: name }));
      const fs = el("div", "tk-stub");
      const fv = el("p", "tk-v");
      fv.append(el("b", "", { textContent: "Mừng cưới" }), document.createTextNode(when));
      fs.append(fv);
      front.append(fm, fs);
      // mặt sau
      const back = el("div", "tk-face tk-back");
      const bm = el("div", "tk-main");
      if (x.qr) {
        const q = el("div", "tk-qr");
        q.append(el("img", "", { src: x.qr, alt: `Mã QR mừng cưới ${word[side][2].toLowerCase()}`, loading: "lazy" }));
        bm.append(q);
      }
      const info = el("div", "tk-info");
      info.append(el("p", "tk-who", { textContent: `${word[side][2]} ${name}` }));
      if (x.bank) info.append(el("p", "tk-bank", { textContent: x.bank }));
      if (x.accountNumber) info.append(el("p", "tk-acc", { textContent: x.accountNumber }));
      if (x.holder) info.append(el("p", "tk-holder", { textContent: x.holder }));
      if (x.accountNumber) {
        const bt = el("button", "tk-copy", { type: "button", textContent: "Sao chép STK" });
        bt.addEventListener("click", (e) => {
          e.stopPropagation();
          copy(x.accountNumber);
        });
        info.append(bt);
      }
      bm.append(info);
      const bs = el("div", "tk-stub");
      bs.append(el("p", "tk-v", { textContent: "Quét mã QR" }));
      back.append(bm, bs);
      inner.append(front, back);
      tk.append(inner);
      const flip = () => {
        const on = tk.classList.toggle("is-flip");
        tk.setAttribute("aria-pressed", String(on));
      };
      tk.addEventListener("click", flip);
      tk.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          flip();
        }
      });
      list.append(tk);
    });
    if (!sides.length) list.append(el("p", "lead", { textContent: "Chưa có thông tin mừng cưới." }));
  }

  /* ───────── 4. THANK YOU: lịch khoanh ngày cưới + polaroid ───────── */
  function thanks(d) {
    const cal = $("#ty-cal");
    if (!cal) return;
    const md = mainDate(d);
    if (md.ok) {
      const first = new Date(Date.UTC(md.y, md.m - 1, 1));
      const days = new Date(Date.UTC(md.y, md.m, 0)).getUTCDate();
      const lead = (first.getUTCDay() + 6) % 7; // tuần bắt đầu thứ Hai
      const head = el("div", "ty-cal-h");
      head.append(el("b", "", { textContent: MONTHS[md.m - 1] }), el("i", "", { textContent: String(md.y) }));
      const grid = el("div", "ty-cal-g");
      ["M", "T", "W", "T", "F", "S", "S"].forEach((w) => grid.append(el("i", "", { textContent: w })));
      for (let k = 0; k < lead; k++) grid.append(el("span"));
      for (let k = 1; k <= days; k++) grid.append(el("span", k === md.day ? "is-day" : "", { textContent: String(k) }));
      const loc = (d.locations || [])[0] || {};
      const info = el("div", "ty-cal-i");
      info.append(el("p", "ty-cal-t", { textContent: md.time.replace(/^0/, "") + (Number(md.time.slice(0, 2)) < 12 ? " SA" : " CH") }));
      if (loc.label || d.event.venue) info.append(el("p", "", { textContent: loc.label || d.event.venue }));
      if (loc.address) info.append(el("p", "ty-cal-a", { textContent: loc.address }));
      cal.replaceChildren(head, grid, info);
    }
    const g = ((d.images || {}).gallery || []).filter(Boolean);
    const pola = $("#ty-pola-img");
    if (pola && g.length) pola.src = g[g.length - 1];
    const c = d.couple || {};
    $$(".ty-sig").forEach((n) => (n.textContent = `${(c.groom || {}).name || ""} & ${(c.bride || {}).name || ""}`));
  }

  /* ───────── hiệu ứng xuất hiện khi cuộn tới ───────── */
  function motion() {
    if (!gsapOk() || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const once = (trigger, start = "top 82%") => ({ trigger, start, once: true });

    if ($(".tk")) gsap.from(".tk", { y: 60, rotate: (i) => (i % 2 ? 10 : -10), opacity: 0, stagger: 0.2, duration: 1.1, ease: "back.out(1.3)", scrollTrigger: once(".tk-list") });
    // Thank you: chữ tự viết từng nét như chữ ký rồi tô màu
    const sign = $(".ty3-sign text");
    if (sign) {
      $(".ty3-sign").classList.add("is-ready");
      gsap.from(".ty3-photo img", { scale: 1.12, duration: 2.2, ease: "power2.out", scrollTrigger: once(".ty3", "top 70%") });
      gsap.timeline({ scrollTrigger: once(".ty3", "top 45%") })
        .to(sign, { strokeDashoffset: 0, duration: 2.6, ease: "power1.inOut" })
        .to(sign, { fill: getComputedStyle(sign).stroke, duration: 0.9, ease: "power1.out" }, "-=0.5")
        .from(".ty3-meta > *", { y: 14, opacity: 0, stagger: 0.15, duration: 0.7, ease: "power2.out" }, "-=0.6");
    }
    if ($(".ty2")) {
      gsap.from(".ty2-photo", { scale: 0.9, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: once(".ty2-photo") });
      gsap.fromTo(".ty2-title", { clipPath: "inset(-40% 100% -40% -12%)" }, { clipPath: "inset(-40% -12% -40% -12%)", duration: 1.3, ease: "power3.inOut", clearProps: "clipPath", scrollTrigger: once(".ty2-title", "top 90%") });
    }
    if ($(".ty-board")) {
      const tl = gsap.timeline({ scrollTrigger: once(".ty-board") });
      tl.from(".ty-oval", { scale: 0.85, opacity: 0, duration: 1, ease: "power3.out" })
        .from(".ty-cal", { x: 50, rotate: 8, opacity: 0, duration: 0.9, ease: "power3.out" }, 0.2)
        .from(".ty-clover", { scale: 0.7, opacity: 0, duration: 0.9, ease: "back.out(1.6)" }, 0.45)
        .from(".ty-pola", { y: 50, rotate: 12, opacity: 0, duration: 0.9, ease: "back.out(1.4)" }, 0.6)
        .from(".ty-pearls, .ty-ribbon, .ty-petal", { opacity: 0, stagger: 0.08, duration: 0.6 }, 0.9);
    }
  }

  async function init() {
    let d;
    try {
      const r = await fetch("./assets/data/wedding.json", { cache: "no-store" });
      d = await r.json();
    } catch (e) {
      console.error("[season-extras] Không đọc được assets/data/wedding.json", e);
      return;
    }
    [albumBackground, countdown, gift, thanks].forEach((fn) => {
      try {
        fn(d);
      } catch (e) {
        console.error("[season-extras]", fn.name, e);
      }
    });
    motion();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
