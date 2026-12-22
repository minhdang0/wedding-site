/*
 * wish-wall.js — SECTION "LỜI CHÚC" dạng thiệp nhỏ vuốt ngang (theo mẫu wek-2), dùng chung cho mọi thiệp.
 *
 * Cách gắn:
 *   <div class="ww ww--lace" data-wish-wall data-deco="❀" data-corner="❀" data-cta="#rsvp"></div>
 *   <script src="./js/wish-wall.js" defer></script>
 *   - data-deco   : ký tự trên dấu sáp / nhãn ở mép thiệp (✦, ❀, 囍…)
 *   - data-corner : hoạ tiết nhỏ góc dưới trái thiệp
 *   - data-cta    : phần tử form gửi lời chúc (nút "Gửi lời chúc của bạn" cuộn tới đó)
 *   - data-mode="letter" : một phong bì, lời chúc đổi bên trong lá thư (lớp .wl-* do CSS thiệp vẽ)
 *   - data-front  : chữ trên mặt phong bì ở chế độ thư (mặc định "With love")
 *   Màu / phông / giấy của thiệp đặt trong CSS của từng thiệp qua biến --ww-* (xem BASE_CSS).
 *
 * Nguồn lời chúc (gộp lại, không trùng):
 *   1. Google Sheet: GET {rsvp.endpoint}?action=wishes (wedding.json) — mới nhất lên trước
 *   2. assets/data/wish.json — { "data": [ { "name": "...", "content_wish": "..." } ] }
 *   3. Lời chúc khách vừa gửi trong form của thiệp -> thêm ngay lên đầu
 */
(function () {
  "use strict";
  if (window.inviteWishWall) return;

  var me = document.currentScript;
  var BASE = (me && me.src ? me.src.replace(/[^/]*$/, "") : "./").replace(/(assets\/)?js\/$/, "");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var BASE_CSS =
    ".ww{--ww-paper:#fbf7ee;--ww-ink:#2f2a28;--ww-accent:#963e58;--ww-on:currentColor;" +
    "--ww-serif:'Cormorant Garamond',Georgia,serif;--ww-script:'Great Vibes',cursive;--ww-ui:'Be Vietnam Pro',system-ui,sans-serif;" +
    "position:relative;margin:0 auto;max-width:520px;text-align:center}" +
    ".ww-track{display:flex;align-items:center;gap:4%;padding:28px 14% 34px;overflow-x:auto;overscroll-behavior-x:contain;" +
    "scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}" +
    ".ww-track::-webkit-scrollbar{display:none}.ww-track:focus-visible{outline:none}" +
    ".ww-card{--rot:0deg;--k:1;position:relative;display:flex;flex-direction:column;flex:0 0 72%;min-height:300px;aspect-ratio:3/3.9;" +
    "padding:40px 26px 30px;scroll-snap-align:center;text-align:left;color:var(--ww-ink);border-radius:6px;background:var(--ww-paper);" +
    "box-shadow:0 16px 30px rgb(40 25 20 / 22%),0 2px 0 rgb(255 255 255 / 60%) inset;" +
    "transform:rotate(calc(var(--rot) * (1 - var(--k)))) scale(calc(.88 + .12 * var(--k)));opacity:calc(.45 + .55 * var(--k));will-change:transform,opacity}" +
    ".ww-card:nth-child(odd){--rot:-4deg}.ww-card:nth-child(even){--rot:4deg}" +
    ".ww-card::before{content:'';position:absolute;inset:9px;border:1px solid color-mix(in srgb,var(--ww-accent) 30%,transparent);border-radius:4px;pointer-events:none}" +
    ".ww-deco{position:absolute;top:-14px;left:26px;display:grid;place-items:center;width:38px;height:38px;border-radius:46% 54% 50% 50%/52% 48% 52% 48%;" +
    "background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--ww-accent) 55%,#fff),var(--ww-accent) 55%,color-mix(in srgb,var(--ww-accent) 70%,#000));" +
    "box-shadow:0 3px 6px rgb(0 0 0 / 30%);color:#fff;font-size:15px;line-height:1}" +
    ".ww-stamp{position:absolute;top:20px;right:18px;display:grid;place-items:center;align-content:center;width:60px;height:60px;border-radius:50%;" +
    "border:1.5px solid color-mix(in srgb,var(--ww-accent) 50%,transparent);color:color-mix(in srgb,var(--ww-accent) 80%,transparent);transform:rotate(-14deg)}" +
    ".ww-stamp b{font-family:var(--ww-ui);font-size:8px;font-weight:600;letter-spacing:.14em;text-transform:uppercase}" +
    ".ww-stamp i{margin-top:2px;font-family:var(--ww-ui);font-style:normal;font-size:12px;letter-spacing:.06em}" +
    ".ww-q{margin:0;font-family:var(--ww-serif);font-size:72px;line-height:.55;color:var(--ww-accent);opacity:.75}" +
    ".ww-text{max-height:220px;margin:12px 0 0;overflow-y:auto;font-family:var(--ww-serif);font-style:italic;font-size:19px;line-height:1.5;" +
    "white-space:pre-line;overflow-wrap:anywhere;scrollbar-width:thin}" +
    ".ww-sign{margin-top:auto;padding-top:18px;text-align:right}" +
    ".ww-name{display:block;font-family:var(--ww-script);font-size:34px;line-height:1.05;color:var(--ww-accent)}" +
    ".ww-time{display:block;margin-top:4px;font-family:var(--ww-ui);font-size:9px;letter-spacing:.2em;text-transform:uppercase;opacity:.65}" +
    ".ww-corner{position:absolute;left:20px;bottom:18px;font-size:22px;line-height:1;color:var(--ww-accent);opacity:.45}" +
    ".ww-card.is-new .ww-time:before{content:'✦ Mới · ';font-weight:600;opacity:1;color:var(--ww-accent)}" +
    ".ww-card.is-new::before{border-color:var(--ww-accent)}" +
    ".ww-card.is-empty .ww-text{font-size:18px;text-align:center;margin:auto 0}" +
    ".ww-nav{display:flex;align-items:center;justify-content:center;gap:20px;margin-top:-6px;color:var(--ww-on)}" +
    ".ww-arrow{display:grid;place-items:center;width:40px;height:40px;padding:0;border:1px solid currentColor;border-radius:50%;background:transparent;" +
    "color:inherit;font-size:22px;line-height:1;cursor:pointer;opacity:.75;transition:opacity .3s,background-color .3s}" +
    ".ww-arrow:hover{opacity:1}.ww-arrow:active{background:color-mix(in srgb,currentColor 12%,transparent)}" +
    ".ww-count{min-width:100px;margin:0;font-family:var(--ww-ui);font-size:10px;letter-spacing:.28em;text-transform:uppercase}" +
    ".ww-dots{display:flex;justify-content:center;gap:6px;margin-top:16px;color:var(--ww-on)}" +
    ".ww-dots i{width:6px;height:6px;border-radius:3px;background:currentColor;opacity:.28;transition:width .3s,opacity .3s}" +
    ".ww-dots i.on{width:18px;opacity:.9}" +
    ".ww-cta{display:inline-block;margin-top:26px;padding:10px 22px;border:1px solid currentColor;border-radius:999px;color:var(--ww-on);" +
    "font-family:var(--ww-ui);font-size:10px;letter-spacing:.26em;text-transform:uppercase;text-decoration:none}" +
    "@media (prefers-reduced-motion:reduce){.ww-card{transition:none}}";

  /* ---------- dữ liệu ---------- */
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var clean = function (s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  };
  function pick(o, words) {
    for (var k in o) {
      var n = k.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
      for (var i = 0; i < words.length; i++) if (n.indexOf(words[i]) >= 0) return o[k];
    }
    return "";
  }
  function norm(o) {
    if (!o || typeof o !== "object") return null;
    var msg = clean(o.content_wish || o.message || pick(o, ["wish", "message", "loi chuc", "loichuc", "chuc", "content", "noi dung"]));
    if (!msg) return null;
    return {
      name: clean(o.name || pick(o, ["name", "ten", "ho ten"])) || "Một người bạn",
      message: msg,
      side: clean(o.side || pick(o, ["side", "khach cua", "ben"])),
      time: o.time || pick(o, ["time", "timestamp", "thoi gian", "ngay"]),
    };
  }
  var asList = function (j) {
    return Array.isArray(j) ? j : (j && (j.data || j.wishes || j.rows)) || [];
  };
  var getJson = function (url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  };
  function ago(t) {
    var d = new Date(t);
    if (!t || isNaN(d)) return "";
    var s = (Date.now() - d) / 1000;
    if (s < 60) return "vừa xong";
    if (s < 3600) return Math.floor(s / 60) + " phút trước";
    if (s < 86400) return Math.floor(s / 3600) + " giờ trước";
    if (s < 86400 * 30) return Math.floor(s / 86400) + " ngày trước";
    return d.toLocaleDateString("vi-VN");
  }
  /** ngày cưới chính -> "19·12" cho dấu bưu điện */
  function dateTag(d) {
    var ev = (d && d.event) || {};
    var dates = [ev.date];
    var cer = ev.ceremonies || {};
    for (var k in cer) if (cer[k] && cer[k].date) dates.push(cer[k].date);
    dates = dates.filter(function (x) {
      return /^\d{4}-\d{2}-\d{2}$/.test(x || "");
    }).sort();
    var last = dates[dates.length - 1];
    return last ? Number(last.slice(8, 10)) + "·" + last.slice(5, 7) : "";
  }

  /* ---------- giao diện ---------- */
  function buildCards(root, data) {
    var deco = root.hasAttribute("data-deco") ? root.getAttribute("data-deco") : "✦"; // data-deco="" = không chữ (vd. băng dính washi)
    var corner = root.getAttribute("data-corner") || "";
    var ctaSel = root.getAttribute("data-cta") || "#rsvp";
    var tag = dateTag(data);
    root.innerHTML =
      '<div class="ww-stage"><div class="ww-track" tabindex="0" aria-label="Lời chúc — vuốt ngang để xem"></div></div>' +
      '<div class="ww-nav"><button type="button" class="ww-arrow" data-dir="-1" aria-label="Lời chúc trước">‹</button>' +
      '<p class="ww-count" aria-live="polite">Đang tải lời chúc…</p>' +
      '<button type="button" class="ww-arrow" data-dir="1" aria-label="Lời chúc sau">›</button></div>' +
      '<div class="ww-dots" aria-hidden="true"></div>' +
      '<a class="ww-cta" href="' + esc(ctaSel.charAt(0) === "#" ? ctaSel : "#") + '">✦ Gửi lời chúc của bạn</a>';
    var track = root.querySelector(".ww-track");
    var countEl = root.querySelector(".ww-count");
    var dotsEl = root.querySelector(".ww-dots");
    var total = 0, index = 0;

    root.querySelector(".ww-cta").addEventListener("click", function (e) {
      var t = document.querySelector(ctaSel);
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });

    function cardHTML(w, isNew) {
      var side = w.side ? w.side.replace(/^Nhà\s*/i, "Nhà ") : "Thân gửi";
      return (
        '<article class="ww-card' + (isNew ? " is-new" : "") + '">' +
        '<span class="ww-deco" aria-hidden="true">' + esc(deco) + "</span>" +
        '<span class="ww-stamp" aria-hidden="true"><b>' + esc(side) + "</b>" + (tag ? "<i>" + esc(tag) + "</i>" : "") + "</span>" +
        '<p class="ww-q" aria-hidden="true">“</p>' +
        '<p class="ww-text">' + esc(w.message) + "</p>" +
        '<div class="ww-sign"><span class="ww-name">' + esc(w.name) + '</span><span class="ww-time">' + esc(ago(w.time) || side) + "</span></div>" +
        (corner ? '<span class="ww-corner" aria-hidden="true">' + esc(corner) + "</span>" : "") +
        "</article>"
      );
    }
    var emptyHTML =
      '<article class="ww-card is-empty"><span class="ww-deco" aria-hidden="true">' + esc(deco) + "</span>" +
      '<p class="ww-q" aria-hidden="true">“</p><p class="ww-text">Chưa có lời chúc nào.<br>Hãy là người đầu tiên gửi đến chúng mình nhé!</p></article>';

    var cards = function () {
      return Array.prototype.slice.call(track.children);
    };

    // thiệp ở giữa đứng thẳng, hai bên nghiêng + mờ
    var raf = 0;
    function update() {
      raf = 0;
      var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bestD = Infinity;
      cards().forEach(function (el, i) {
        var d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
        el.style.setProperty("--k", Math.max(0, 1 - d / el.offsetWidth).toFixed(3));
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best !== index) {
        index = best;
        nav();
      }
    }
    track.addEventListener("scroll", function () {
      if (!raf) raf = requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener("resize", function () {
      requestAnimationFrame(update);
    });

    function nav() {
      countEl.textContent = total ? String(index + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0") : "Lời chúc";
      var N = Math.min(total, 7);
      var on = total ? Math.round((index / Math.max(1, total - 1)) * (N - 1)) : 0;
      var h = "";
      for (var i = 0; i < N; i++) h += i === on ? '<i class="on"></i>' : "<i></i>";
      dotsEl.innerHTML = h;
    }
    function go(i, smooth) {
      var list = cards();
      if (!list.length) return;
      index = (i + list.length) % list.length;
      var el = list[index];
      track.scrollTo({ left: el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2, behavior: smooth === false || reduce ? "auto" : "smooth" });
      nav();
    }
    Array.prototype.forEach.call(root.querySelectorAll(".ww-arrow"), function (b) {
      b.addEventListener("click", function () {
        pause();
        go(index + Number(b.getAttribute("data-dir")));
      });
    });

    // tự chuyển mỗi 5,5 giây khi section đang hiện; khách chạm/vuốt thì nghỉ 10 giây
    var idle = 0, visible = false;
    var pause = function () {
      idle = Date.now() + 10000;
    };
    ["pointerdown", "touchstart", "wheel", "focusin"].forEach(function (ev) {
      track.addEventListener(ev, pause, { passive: true });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting;
      }, { threshold: 0.4 }).observe(track);
    }
    if (!reduce) {
      setInterval(function () {
        if (visible && total > 1 && Date.now() > idle) go(index + 1);
      }, 5500);
    }

    function render(list) {
      total = list.length;
      track.innerHTML = total ? list.map(function (w) { return cardHTML(w, false); }).join("") : emptyHTML;
      index = 0;
      nav();
      requestAnimationFrame(function () {
        go(0, false);
        update();
      });
    }

    function add(w) {
      var n = norm(w);
      if (!n) return;
      if (!total) track.innerHTML = "";
      total++;
      n.time = new Date().toISOString();
      track.insertAdjacentHTML("afterbegin", cardHTML(n, true));
      requestAnimationFrame(function () {
        go(0, false);
        update();
      });
      pause();
    }
    return { render: render, add: add };
  }


  /*
   * Chế độ "thư" (data-mode="letter"): MỘT phong bì nắp ren trên khay bạc, lá thư nhô lên khỏi miệng phong bì;
   * chuyển lời chúc thì lá thư trượt xuống vào phong bì, đổi nội dung rồi trượt lên lại.
   * Giao diện (phong bì, khay…) do CSS của thiệp vẽ qua các lớp .wl-*
   */
  /* khay bạc chạm viền, khăn ren, chuỗi ngọc trai, mặt trước phong bì nắp ren vỏ sò (vẽ sẵn bằng SVG) */
  var WL_SVG = {'tray': '<svg class="wl-tray" viewBox="0 0 400 320" aria-hidden="true"><defs><linearGradient id="wl-ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfdfe"/><stop offset=".22" stop-color="#b9bec6"/><stop offset=".45" stop-color="#f4f5f7"/><stop offset=".62" stop-color="#9ea5af"/><stop offset=".8" stop-color="#e9ebee"/><stop offset="1" stop-color="#8e96a1"/></linearGradient><radialGradient id="wl-af" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#eceef1"/><stop offset="1" stop-color="#cdd2d8"/></radialGradient></defs><path d="M378 160 L382 182 L384 191 L387 199 L389 205 L391 211 L391 216 L391 221 L391 224 L390 228 L388 230 L387 233 L388 237 L388 241 L388 244 L388 247 L388 250 L387 252 L386 254 L384 256 L383 257 L381 258 L380 261 L380 264 L380 266 L379 269 L379 271 L378 273 L376 274 L375 276 L373 277 L371 277 L368 277 L368 280 L367 282 L366 284 L365 286 L364 288 L362 289 L360 290 L358 291 L356 291 L353 291 L350 291 L350 294 L348 296 L347 297 L345 299 L343 300 L341 301 L338 301 L335 301 L332 301 L329 300 L326 301 L324 303 L322 305 L319 306 L316 307 L313 308 L310 308 L306 308 L302 308 L298 307 L294 305 L290 307 L286 308 L282 309 L277 310 L271 310 L265 309 L258 307 L250 305 L241 302 L229 300 L200 296 L171 300 L159 302 L150 305 L142 307 L135 309 L129 310 L123 310 L118 309 L114 308 L110 307 L106 305 L102 307 L98 308 L94 308 L90 308 L87 308 L84 307 L81 306 L78 305 L76 303 L74 301 L71 300 L68 301 L65 301 L62 301 L59 301 L57 300 L55 299 L53 297 L52 296 L50 294 L50 291 L47 291 L44 291 L42 291 L40 290 L38 289 L36 288 L35 286 L34 284 L33 282 L32 280 L32 277 L29 277 L27 277 L25 276 L24 274 L22 273 L21 271 L21 269 L20 266 L20 264 L20 261 L19 258 L17 257 L16 256 L14 254 L13 252 L12 250 L12 247 L12 244 L12 241 L12 237 L13 233 L12 230 L10 228 L9 224 L9 221 L9 216 L9 211 L11 205 L13 199 L16 191 L18 182 L22 160 L18 138 L16 129 L13 121 L11 115 L9 109 L9 104 L9 99 L9 96 L10 92 L12 90 L13 87 L12 83 L12 79 L12 76 L12 73 L12 70 L13 68 L14 66 L16 64 L17 63 L19 62 L20 59 L20 56 L20 54 L21 51 L21 49 L22 47 L24 46 L25 44 L27 43 L29 43 L32 43 L32 40 L33 38 L34 36 L35 34 L36 32 L38 31 L40 30 L42 29 L44 29 L47 29 L50 29 L50 26 L52 24 L53 23 L55 21 L57 20 L59 19 L62 19 L65 19 L68 19 L71 20 L74 19 L76 17 L78 15 L81 14 L84 13 L87 12 L90 12 L94 12 L98 12 L102 13 L106 15 L110 13 L114 12 L118 11 L123 10 L129 10 L135 11 L142 13 L150 15 L159 18 L171 20 L200 24 L229 20 L241 18 L250 15 L258 13 L265 11 L271 10 L277 10 L282 11 L286 12 L290 13 L294 15 L298 13 L302 12 L306 12 L310 12 L313 12 L316 13 L319 14 L322 15 L324 17 L326 19 L329 20 L332 19 L335 19 L338 19 L341 19 L343 20 L345 21 L347 23 L348 24 L350 26 L350 29 L353 29 L356 29 L358 29 L360 30 L362 31 L364 32 L365 34 L366 36 L367 38 L368 40 L368 43 L371 43 L373 43 L375 44 L376 46 L378 47 L379 49 L379 51 L380 54 L380 56 L380 59 L381 62 L383 63 L384 64 L386 66 L387 68 L388 70 L388 73 L388 76 L388 79 L388 83 L387 87 L388 90 L390 92 L391 96 L391 99 L391 104 L391 109 L389 115 L387 121 L384 129 L382 138Z" fill="url(#wl-ag)" stroke="#8a929d" stroke-width="1"/><path d="M367 160 L369 180 L370 188 L371 195 L372 200 L373 205 L373 210 L373 214 L373 217 L372 220 L371 223 L370 225 L371 228 L371 231 L371 234 L370 237 L370 239 L369 241 L368 243 L367 245 L366 247 L365 248 L364 250 L364 252 L363 254 L363 256 L362 258 L361 260 L360 261 L358 262 L357 263 L355 264 L353 265 L353 267 L352 269 L351 270 L350 272 L348 273 L347 274 L345 275 L344 276 L342 276 L340 277 L337 277 L336 279 L335 280 L333 281 L331 283 L329 283 L327 284 L325 285 L323 285 L320 285 L317 285 L315 286 L313 287 L311 288 L308 289 L305 290 L303 290 L300 291 L296 291 L293 291 L289 291 L285 290 L282 291 L278 292 L274 292 L270 293 L265 293 L259 292 L253 291 L246 290 L238 289 L227 288 L200 286 L173 288 L162 289 L154 290 L147 291 L141 292 L135 293 L130 293 L126 292 L122 292 L118 291 L115 290 L111 291 L107 291 L104 291 L100 291 L97 290 L95 290 L92 289 L89 288 L87 287 L85 286 L83 285 L80 285 L77 285 L75 285 L73 284 L71 283 L69 283 L67 281 L65 280 L64 279 L63 277 L60 277 L58 276 L56 276 L55 275 L53 274 L52 273 L50 272 L49 270 L48 269 L47 267 L47 265 L45 264 L43 263 L42 262 L40 261 L39 260 L38 258 L37 256 L37 254 L36 252 L36 250 L35 248 L34 247 L33 245 L32 243 L31 241 L30 239 L30 237 L29 234 L29 231 L29 228 L30 225 L29 223 L28 220 L27 217 L27 214 L27 210 L27 205 L28 200 L29 195 L30 188 L31 180 L33 160 L31 140 L30 132 L29 125 L28 120 L27 115 L27 110 L27 106 L27 103 L28 100 L29 97 L30 95 L29 92 L29 89 L29 86 L30 83 L30 81 L31 79 L32 77 L33 75 L34 73 L35 72 L36 70 L36 68 L37 66 L37 64 L38 62 L39 60 L40 59 L42 58 L43 57 L45 56 L47 55 L47 53 L48 51 L49 50 L50 48 L52 47 L53 46 L55 45 L56 44 L58 44 L60 43 L63 43 L64 41 L65 40 L67 39 L69 37 L71 37 L73 36 L75 35 L77 35 L80 35 L83 35 L85 34 L87 33 L89 32 L92 31 L95 30 L97 30 L100 29 L104 29 L107 29 L111 29 L115 30 L118 29 L122 28 L126 28 L130 27 L135 27 L141 28 L147 29 L154 30 L162 31 L173 32 L200 34 L227 32 L238 31 L246 30 L253 29 L259 28 L265 27 L270 27 L274 28 L278 28 L282 29 L285 30 L289 29 L293 29 L296 29 L300 29 L303 30 L305 30 L308 31 L311 32 L313 33 L315 34 L317 35 L320 35 L323 35 L325 35 L327 36 L329 37 L331 37 L333 39 L335 40 L336 41 L337 43 L340 43 L342 44 L344 44 L345 45 L347 46 L348 47 L350 48 L351 50 L352 51 L353 53 L353 55 L355 56 L357 57 L358 58 L360 59 L361 60 L362 62 L363 64 L363 66 L364 68 L364 70 L365 72 L366 73 L367 75 L368 77 L369 79 L370 81 L370 83 L371 86 L371 89 L371 92 L370 95 L371 97 L372 100 L373 103 L373 106 L373 110 L373 115 L372 120 L371 125 L370 132 L369 140Z" fill="none" stroke="#fff" stroke-width="2.2" opacity=".85"/><path d="M367 160 L369 180 L370 188 L371 195 L372 200 L373 205 L373 210 L373 214 L373 217 L372 220 L371 223 L370 225 L371 228 L371 231 L371 234 L370 237 L370 239 L369 241 L368 243 L367 245 L366 247 L365 248 L364 250 L364 252 L363 254 L363 256 L362 258 L361 260 L360 261 L358 262 L357 263 L355 264 L353 265 L353 267 L352 269 L351 270 L350 272 L348 273 L347 274 L345 275 L344 276 L342 276 L340 277 L337 277 L336 279 L335 280 L333 281 L331 283 L329 283 L327 284 L325 285 L323 285 L320 285 L317 285 L315 286 L313 287 L311 288 L308 289 L305 290 L303 290 L300 291 L296 291 L293 291 L289 291 L285 290 L282 291 L278 292 L274 292 L270 293 L265 293 L259 292 L253 291 L246 290 L238 289 L227 288 L200 286 L173 288 L162 289 L154 290 L147 291 L141 292 L135 293 L130 293 L126 292 L122 292 L118 291 L115 290 L111 291 L107 291 L104 291 L100 291 L97 290 L95 290 L92 289 L89 288 L87 287 L85 286 L83 285 L80 285 L77 285 L75 285 L73 284 L71 283 L69 283 L67 281 L65 280 L64 279 L63 277 L60 277 L58 276 L56 276 L55 275 L53 274 L52 273 L50 272 L49 270 L48 269 L47 267 L47 265 L45 264 L43 263 L42 262 L40 261 L39 260 L38 258 L37 256 L37 254 L36 252 L36 250 L35 248 L34 247 L33 245 L32 243 L31 241 L30 239 L30 237 L29 234 L29 231 L29 228 L30 225 L29 223 L28 220 L27 217 L27 214 L27 210 L27 205 L28 200 L29 195 L30 188 L31 180 L33 160 L31 140 L30 132 L29 125 L28 120 L27 115 L27 110 L27 106 L27 103 L28 100 L29 97 L30 95 L29 92 L29 89 L29 86 L30 83 L30 81 L31 79 L32 77 L33 75 L34 73 L35 72 L36 70 L36 68 L37 66 L37 64 L38 62 L39 60 L40 59 L42 58 L43 57 L45 56 L47 55 L47 53 L48 51 L49 50 L50 48 L52 47 L53 46 L55 45 L56 44 L58 44 L60 43 L63 43 L64 41 L65 40 L67 39 L69 37 L71 37 L73 36 L75 35 L77 35 L80 35 L83 35 L85 34 L87 33 L89 32 L92 31 L95 30 L97 30 L100 29 L104 29 L107 29 L111 29 L115 30 L118 29 L122 28 L126 28 L130 27 L135 27 L141 28 L147 29 L154 30 L162 31 L173 32 L200 34 L227 32 L238 31 L246 30 L253 29 L259 28 L265 27 L270 27 L274 28 L278 28 L282 29 L285 30 L289 29 L293 29 L296 29 L300 29 L303 30 L305 30 L308 31 L311 32 L313 33 L315 34 L317 35 L320 35 L323 35 L325 35 L327 36 L329 37 L331 37 L333 39 L335 40 L336 41 L337 43 L340 43 L342 44 L344 44 L345 45 L347 46 L348 47 L350 48 L351 50 L352 51 L353 53 L353 55 L355 56 L357 57 L358 58 L360 59 L361 60 L362 62 L363 64 L363 66 L364 68 L364 70 L365 72 L366 73 L367 75 L368 77 L369 79 L370 81 L370 83 L371 86 L371 89 L371 92 L370 95 L371 97 L372 100 L373 103 L373 106 L373 110 L373 115 L372 120 L371 125 L370 132 L369 140Z" fill="none" stroke="#9aa1ab" stroke-width="1" stroke-dasharray="1.5 3.5" transform="translate(0 1.2)"/><path d="M356 160 L356 177 L356 184 L356 189 L356 194 L356 198 L355 201 L355 205 L355 208 L355 211 L354 213 L354 216 L354 218 L353 221 L353 223 L352 225 L352 227 L351 229 L350 231 L350 233 L349 235 L348 236 L348 238 L347 240 L346 241 L345 243 L344 244 L343 246 L342 247 L341 248 L340 250 L339 251 L338 252 L337 253 L336 255 L334 256 L333 257 L332 258 L330 259 L329 260 L328 261 L326 262 L325 263 L323 264 L321 264 L320 265 L318 266 L316 267 L314 268 L312 268 L310 269 L308 270 L306 270 L304 271 L302 271 L299 272 L297 272 L295 273 L292 273 L289 274 L287 274 L284 274 L281 275 L278 275 L275 275 L271 276 L268 276 L264 276 L260 276 L255 277 L250 277 L245 277 L239 277 L232 277 L223 277 L200 277 L177 277 L168 277 L161 277 L155 277 L150 277 L145 277 L140 276 L136 276 L132 276 L129 276 L125 275 L122 275 L119 275 L116 274 L113 274 L111 274 L108 273 L105 273 L103 272 L101 272 L98 271 L96 271 L94 270 L92 270 L90 269 L88 268 L86 268 L84 267 L82 266 L80 265 L79 264 L77 264 L75 263 L74 262 L72 261 L71 260 L70 259 L68 258 L67 257 L66 256 L64 255 L63 253 L62 252 L61 251 L60 250 L59 248 L58 247 L57 246 L56 244 L55 243 L54 241 L53 240 L52 238 L52 236 L51 235 L50 233 L50 231 L49 229 L48 227 L48 225 L47 223 L47 221 L46 218 L46 216 L46 213 L45 211 L45 208 L45 205 L45 201 L44 198 L44 194 L44 189 L44 184 L44 177 L44 160 L44 143 L44 136 L44 131 L44 126 L44 122 L45 119 L45 115 L45 112 L45 109 L46 107 L46 104 L46 102 L47 99 L47 97 L48 95 L48 93 L49 91 L50 89 L50 87 L51 85 L52 84 L52 82 L53 80 L54 79 L55 77 L56 76 L57 74 L58 73 L59 72 L60 70 L61 69 L62 68 L63 67 L64 65 L66 64 L67 63 L68 62 L70 61 L71 60 L72 59 L74 58 L75 57 L77 56 L79 56 L80 55 L82 54 L84 53 L86 52 L88 52 L90 51 L92 50 L94 50 L96 49 L98 49 L101 48 L103 48 L105 47 L108 47 L111 46 L113 46 L116 46 L119 45 L122 45 L125 45 L129 44 L132 44 L136 44 L140 44 L145 43 L150 43 L155 43 L161 43 L168 43 L177 43 L200 43 L223 43 L232 43 L239 43 L245 43 L250 43 L255 43 L260 44 L264 44 L268 44 L271 44 L275 45 L278 45 L281 45 L284 46 L287 46 L289 46 L292 47 L295 47 L297 48 L299 48 L302 49 L304 49 L306 50 L308 50 L310 51 L312 52 L314 52 L316 53 L318 54 L320 55 L321 56 L323 56 L325 57 L326 58 L328 59 L329 60 L330 61 L332 62 L333 63 L334 64 L336 65 L337 67 L338 68 L339 69 L340 70 L341 72 L342 73 L343 74 L344 76 L345 77 L346 79 L347 80 L348 82 L348 84 L349 85 L350 87 L350 89 L351 91 L352 93 L352 95 L353 97 L353 99 L354 102 L354 104 L354 107 L355 109 L355 112 L355 115 L355 119 L356 122 L356 126 L356 131 L356 136 L356 143Z" fill="url(#wl-af)" stroke="#a7aeb7" stroke-width="1.4"/><path d="M364 160 L364 179 L364 186 L364 192 L364 197 L364 201 L363 205 L363 209 L363 212 L363 215 L362 218 L362 220 L361 223 L361 225 L361 228 L360 230 L359 232 L359 234 L358 236 L358 238 L357 240 L356 242 L355 244 L355 245 L354 247 L353 248 L352 250 L351 251 L350 253 L349 254 L348 256 L347 257 L346 258 L344 260 L343 261 L342 262 L341 263 L339 264 L338 265 L336 266 L335 267 L333 268 L332 269 L330 270 L328 271 L327 272 L325 273 L323 273 L321 274 L319 275 L317 276 L315 276 L313 277 L310 278 L308 278 L306 279 L303 279 L301 280 L298 280 L295 281 L292 281 L290 281 L286 282 L283 282 L280 282 L276 283 L272 283 L268 283 L264 283 L260 284 L255 284 L249 284 L243 284 L235 284 L225 284 L200 284 L175 284 L165 284 L157 284 L151 284 L145 284 L140 284 L136 283 L132 283 L128 283 L124 283 L120 282 L117 282 L114 282 L110 281 L108 281 L105 281 L102 280 L99 280 L97 279 L94 279 L92 278 L90 278 L87 277 L85 276 L83 276 L81 275 L79 274 L77 273 L75 273 L73 272 L72 271 L70 270 L68 269 L67 268 L65 267 L64 266 L62 265 L61 264 L59 263 L58 262 L57 261 L56 260 L54 258 L53 257 L52 256 L51 254 L50 253 L49 251 L48 250 L47 248 L46 247 L45 245 L45 244 L44 242 L43 240 L42 238 L42 236 L41 234 L41 232 L40 230 L39 228 L39 225 L39 223 L38 220 L38 218 L37 215 L37 212 L37 209 L37 205 L36 201 L36 197 L36 192 L36 186 L36 179 L36 160 L36 141 L36 134 L36 128 L36 123 L36 119 L37 115 L37 111 L37 108 L37 105 L38 102 L38 100 L39 97 L39 95 L39 92 L40 90 L41 88 L41 86 L42 84 L42 82 L43 80 L44 78 L45 76 L45 75 L46 73 L47 72 L48 70 L49 69 L50 67 L51 66 L52 64 L53 63 L54 62 L56 60 L57 59 L58 58 L59 57 L61 56 L62 55 L64 54 L65 53 L67 52 L68 51 L70 50 L72 49 L73 48 L75 47 L77 47 L79 46 L81 45 L83 44 L85 44 L87 43 L90 42 L92 42 L94 41 L97 41 L99 40 L102 40 L105 39 L108 39 L110 39 L114 38 L117 38 L120 38 L124 37 L128 37 L132 37 L136 37 L140 36 L145 36 L151 36 L157 36 L165 36 L175 36 L200 36 L225 36 L235 36 L243 36 L249 36 L255 36 L260 36 L264 37 L268 37 L272 37 L276 37 L280 38 L283 38 L286 38 L290 39 L292 39 L295 39 L298 40 L301 40 L303 41 L306 41 L308 42 L310 42 L313 43 L315 44 L317 44 L319 45 L321 46 L323 47 L325 47 L327 48 L328 49 L330 50 L332 51 L333 52 L335 53 L336 54 L338 55 L339 56 L341 57 L342 58 L343 59 L344 60 L346 62 L347 63 L348 64 L349 66 L350 67 L351 69 L352 70 L353 72 L354 73 L355 75 L355 76 L356 78 L357 80 L358 82 L358 84 L359 86 L359 88 L360 90 L361 92 L361 95 L361 97 L362 100 L362 102 L363 105 L363 108 L363 111 L363 115 L364 119 L364 123 L364 128 L364 134 L364 141Z" fill="none" stroke="#c3c8cf" stroke-width=".8"/></svg>', 'doily': '<svg class="wl-doily" viewBox="0 0 200 200" aria-hidden="true"><defs><mask id="wl-dm"><rect width="200" height="200" fill="#fff"/><g fill="#000"><circle cx="188.0" cy="100.0" r="2.6"/><circle cx="187.0" cy="113.1" r="2.6"/><circle cx="184.1" cy="125.9" r="2.6"/><circle cx="179.3" cy="138.2" r="2.6"/><circle cx="172.7" cy="149.6" r="2.6"/><circle cx="164.5" cy="159.9" r="2.6"/><circle cx="154.9" cy="168.8" r="2.6"/><circle cx="144.0" cy="176.2" r="2.6"/><circle cx="132.2" cy="181.9" r="2.6"/><circle cx="119.6" cy="185.8" r="2.6"/><circle cx="106.6" cy="187.8" r="2.6"/><circle cx="93.4" cy="187.8" r="2.6"/><circle cx="80.4" cy="185.8" r="2.6"/><circle cx="67.8" cy="181.9" r="2.6"/><circle cx="56.0" cy="176.2" r="2.6"/><circle cx="45.1" cy="168.8" r="2.6"/><circle cx="35.5" cy="159.9" r="2.6"/><circle cx="27.3" cy="149.6" r="2.6"/><circle cx="20.7" cy="138.2" r="2.6"/><circle cx="15.9" cy="125.9" r="2.6"/><circle cx="13.0" cy="113.1" r="2.6"/><circle cx="12.0" cy="100.0" r="2.6"/><circle cx="13.0" cy="86.9" r="2.6"/><circle cx="15.9" cy="74.1" r="2.6"/><circle cx="20.7" cy="61.8" r="2.6"/><circle cx="27.3" cy="50.4" r="2.6"/><circle cx="35.5" cy="40.1" r="2.6"/><circle cx="45.1" cy="31.2" r="2.6"/><circle cx="56.0" cy="23.8" r="2.6"/><circle cx="67.8" cy="18.1" r="2.6"/><circle cx="80.4" cy="14.2" r="2.6"/><circle cx="93.4" cy="12.2" r="2.6"/><circle cx="106.6" cy="12.2" r="2.6"/><circle cx="119.6" cy="14.2" r="2.6"/><circle cx="132.2" cy="18.1" r="2.6"/><circle cx="144.0" cy="23.8" r="2.6"/><circle cx="154.9" cy="31.2" r="2.6"/><circle cx="164.5" cy="40.1" r="2.6"/><circle cx="172.7" cy="50.4" r="2.6"/><circle cx="179.3" cy="61.8" r="2.6"/><circle cx="184.1" cy="74.1" r="2.6"/><circle cx="187.0" cy="86.9" r="2.6"/><circle cx="175.7" cy="106.6" r="3.4"/><circle cx="173.4" cy="119.7" r="3.4"/><circle cx="168.9" cy="132.1" r="3.4"/><circle cx="162.3" cy="143.6" r="3.4"/><circle cx="153.7" cy="153.7" r="3.4"/><circle cx="143.6" cy="162.3" r="3.4"/><circle cx="132.1" cy="168.9" r="3.4"/><circle cx="119.7" cy="173.4" r="3.4"/><circle cx="106.6" cy="175.7" r="3.4"/><circle cx="93.4" cy="175.7" r="3.4"/><circle cx="80.3" cy="173.4" r="3.4"/><circle cx="67.9" cy="168.9" r="3.4"/><circle cx="56.4" cy="162.3" r="3.4"/><circle cx="46.3" cy="153.7" r="3.4"/><circle cx="37.7" cy="143.6" r="3.4"/><circle cx="31.1" cy="132.1" r="3.4"/><circle cx="26.6" cy="119.7" r="3.4"/><circle cx="24.3" cy="106.6" r="3.4"/><circle cx="24.3" cy="93.4" r="3.4"/><circle cx="26.6" cy="80.3" r="3.4"/><circle cx="31.1" cy="67.9" r="3.4"/><circle cx="37.7" cy="56.4" r="3.4"/><circle cx="46.3" cy="46.3" r="3.4"/><circle cx="56.4" cy="37.7" r="3.4"/><circle cx="67.9" cy="31.1" r="3.4"/><circle cx="80.3" cy="26.6" r="3.4"/><circle cx="93.4" cy="24.3" r="3.4"/><circle cx="106.6" cy="24.3" r="3.4"/><circle cx="119.7" cy="26.6" r="3.4"/><circle cx="132.1" cy="31.1" r="3.4"/><circle cx="143.6" cy="37.7" r="3.4"/><circle cx="153.7" cy="46.3" r="3.4"/><circle cx="162.3" cy="56.4" r="3.4"/><circle cx="168.9" cy="67.9" r="3.4"/><circle cx="173.4" cy="80.3" r="3.4"/><circle cx="175.7" cy="93.4" r="3.4"/><circle cx="158.0" cy="115.5" r="5"/><circle cx="152.0" cy="130.0" r="5"/><circle cx="142.4" cy="142.4" r="5"/><circle cx="130.0" cy="152.0" r="5"/><circle cx="115.5" cy="158.0" r="5"/><circle cx="100.0" cy="160.0" r="5"/><circle cx="84.5" cy="158.0" r="5"/><circle cx="70.0" cy="152.0" r="5"/><circle cx="57.6" cy="142.4" r="5"/><circle cx="48.0" cy="130.0" r="5"/><circle cx="42.0" cy="115.5" r="5"/><circle cx="40.0" cy="100.0" r="5"/><circle cx="42.0" cy="84.5" r="5"/><circle cx="48.0" cy="70.0" r="5"/><circle cx="57.6" cy="57.6" r="5"/><circle cx="70.0" cy="48.0" r="5"/><circle cx="84.5" cy="42.0" r="5"/><circle cx="100.0" cy="40.0" r="5"/><circle cx="115.5" cy="42.0" r="5"/><circle cx="130.0" cy="48.0" r="5"/><circle cx="142.4" cy="57.6" r="5"/><circle cx="152.0" cy="70.0" r="5"/><circle cx="158.0" cy="84.5" r="5"/><circle cx="160.0" cy="100.0" r="5"/><circle cx="138.1" cy="122.0" r="4"/><circle cx="128.3" cy="133.7" r="4"/><circle cx="115.0" cy="141.3" r="4"/><circle cx="100.0" cy="144.0" r="4"/><circle cx="85.0" cy="141.3" r="4"/><circle cx="71.7" cy="133.7" r="4"/><circle cx="61.9" cy="122.0" r="4"/><circle cx="56.7" cy="107.6" r="4"/><circle cx="56.7" cy="92.4" r="4"/><circle cx="61.9" cy="78.0" r="4"/><circle cx="71.7" cy="66.3" r="4"/><circle cx="85.0" cy="58.7" r="4"/><circle cx="100.0" cy="56.0" r="4"/><circle cx="115.0" cy="58.7" r="4"/><circle cx="128.3" cy="66.3" r="4"/><circle cx="138.1" cy="78.0" r="4"/><circle cx="143.3" cy="92.4" r="4"/><circle cx="143.3" cy="107.6" r="4"/><circle cx="108.0" cy="124.7" r="3.4"/><circle cx="92.0" cy="124.7" r="3.4"/><circle cx="79.0" cy="115.3" r="3.4"/><circle cx="74.0" cy="100.0" r="3.4"/><circle cx="79.0" cy="84.7" r="3.4"/><circle cx="92.0" cy="75.3" r="3.4"/><circle cx="108.0" cy="75.3" r="3.4"/><circle cx="121.0" cy="84.7" r="3.4"/><circle cx="126.0" cy="100.0" r="3.4"/><circle cx="121.0" cy="115.3" r="3.4"/></g></mask></defs><path d="M196 100 L199 102 L201 104 L202 106 L202 109 L202 111 L202 113 L201 115 L200 117 L198 119 L196 120 L195 122 L196 125 L197 127 L198 130 L198 132 L197 134 L196 136 L195 138 L193 139 L191 141 L188 142 L188 144 L189 146 L189 149 L189 151 L188 153 L187 155 L186 157 L184 158 L182 159 L179 160 L176 160 L176 163 L176 166 L176 168 L175 170 L174 172 L172 174 L170 175 L168 176 L166 176 L163 176 L160 176 L160 179 L159 182 L158 184 L157 186 L155 187 L153 188 L151 189 L149 189 L146 189 L144 188 L142 188 L141 191 L139 193 L138 195 L136 196 L134 197 L132 198 L130 198 L127 197 L125 196 L122 195 L120 196 L119 198 L117 200 L115 201 L113 202 L111 202 L109 202 L106 202 L104 201 L102 199 L100 196 L98 199 L96 201 L94 202 L91 202 L89 202 L87 202 L85 201 L83 200 L81 198 L80 196 L78 195 L75 196 L73 197 L70 198 L68 198 L66 197 L64 196 L62 195 L61 193 L59 191 L58 188 L56 188 L54 189 L51 189 L49 189 L47 188 L45 187 L43 186 L42 184 L41 182 L40 179 L40 176 L37 176 L34 176 L32 176 L30 175 L28 174 L26 172 L25 170 L24 168 L24 166 L24 163 L24 160 L21 160 L18 159 L16 158 L14 157 L13 155 L12 153 L11 151 L11 149 L11 146 L12 144 L12 142 L9 141 L7 139 L5 138 L4 136 L3 134 L2 132 L2 130 L3 127 L4 125 L5 122 L4 120 L2 119 L-0 117 L-1 115 L-2 113 L-2 111 L-2 109 L-2 106 L-1 104 L1 102 L4 100 L1 98 L-1 96 L-2 94 L-2 91 L-2 89 L-2 87 L-1 85 L-0 83 L2 81 L4 80 L5 78 L4 75 L3 73 L2 70 L2 68 L3 66 L4 64 L5 62 L7 61 L9 59 L12 58 L12 56 L11 54 L11 51 L11 49 L12 47 L13 45 L14 43 L16 42 L18 41 L21 40 L24 40 L24 37 L24 34 L24 32 L25 30 L26 28 L28 26 L30 25 L32 24 L34 24 L37 24 L40 24 L40 21 L41 18 L42 16 L43 14 L45 13 L47 12 L49 11 L51 11 L54 11 L56 12 L58 12 L59 9 L61 7 L62 5 L64 4 L66 3 L68 2 L70 2 L73 3 L75 4 L78 5 L80 4 L81 2 L83 -0 L85 -1 L87 -2 L89 -2 L91 -2 L94 -2 L96 -1 L98 1 L100 4 L102 1 L104 -1 L106 -2 L109 -2 L111 -2 L113 -2 L115 -1 L117 -0 L119 2 L120 4 L122 5 L125 4 L127 3 L130 2 L132 2 L134 3 L136 4 L138 5 L139 7 L141 9 L142 12 L144 12 L146 11 L149 11 L151 11 L153 12 L155 13 L157 14 L158 16 L159 18 L160 21 L160 24 L163 24 L166 24 L168 24 L170 25 L172 26 L174 28 L175 30 L176 32 L176 34 L176 37 L176 40 L179 40 L182 41 L184 42 L186 43 L187 45 L188 47 L189 49 L189 51 L189 54 L188 56 L188 58 L191 59 L193 61 L195 62 L196 64 L197 66 L198 68 L198 70 L197 73 L196 75 L195 78 L196 80 L198 81 L200 83 L201 85 L202 87 L202 89 L202 91 L202 94 L201 96 L199 98Z" fill="#fffefb" mask="url(#wl-dm)"/><g fill="none" stroke="#e4ddd0" stroke-width=".8"><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(0 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(30 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(60 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(90 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(120 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(150 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(180 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(210 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(240 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(270 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(300 100 100)"/><ellipse cx="100" cy="48" rx="6" ry="15" transform="rotate(330 100 100)"/><circle cx="100" cy="100" r="68"/><circle cx="100" cy="100" r="52" stroke-dasharray="2 2.5"/><circle cx="100" cy="100" r="94"/></g></svg>', 'pearl': '<svg class="wl-pearls" viewBox="0 0 400 380" aria-hidden="true"><defs><radialGradient id="wl-pg" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#f3eee6"/><stop offset=".85" stop-color="#cfc6b8"/><stop offset="1" stop-color="#a99e8e"/></radialGradient></defs><g fill="url(#wl-pg)" style="filter:drop-shadow(0 1.5px 1px rgb(0 0 0 / 30%))"><circle cx="386.0" cy="146.0" r="4.6"/><circle cx="385.9" cy="154.7" r="4.6"/><circle cx="385.7" cy="163.3" r="4.6"/><circle cx="385.3" cy="172.0" r="4.6"/><circle cx="384.7" cy="180.6" r="4.6"/><circle cx="384.0" cy="189.3" r="4.6"/><circle cx="383.0" cy="197.9" r="4.6"/><circle cx="381.9" cy="206.5" r="4.6"/><circle cx="380.5" cy="215.0" r="4.6"/><circle cx="379.0" cy="223.6" r="4.6"/><circle cx="377.1" cy="232.1" r="4.6"/><circle cx="375.1" cy="240.4" r="4.6"/><circle cx="372.7" cy="248.8" r="4.6"/><circle cx="370.0" cy="257.1" r="4.6"/><circle cx="367.1" cy="265.2" r="4.6"/><circle cx="363.8" cy="273.2" r="4.6"/><circle cx="360.2" cy="281.1" r="4.6"/><circle cx="356.2" cy="288.7" r="4.6"/><circle cx="351.9" cy="296.2" r="4.6"/><circle cx="347.1" cy="303.4" r="4.6"/><circle cx="341.9" cy="310.3" r="4.6"/><circle cx="336.3" cy="316.9" r="4.6"/><circle cx="330.3" cy="323.2" r="4.6"/><circle cx="323.9" cy="328.9" r="4.6"/><circle cx="320.0" cy="332.0" r="4.6"/><circle cx="313.5" cy="337.7" r="4.6"/><circle cx="308.4" cy="344.6" r="4.6"/><circle cx="306.6" cy="352.9" r="4.6"/><circle cx="310.2" cy="360.6" r="4.6"/><circle cx="317.2" cy="365.5" r="4.6"/><circle cx="325.4" cy="368.2" r="4.6"/><circle cx="333.9" cy="369.3" r="4.6"/><circle cx="342.6" cy="369.2" r="4.6"/><circle cx="351.1" cy="368.1" r="4.6"/><circle cx="359.6" cy="366.1" r="4.6"/><circle cx="360.0" cy="366.0" r="3.8"/><circle cx="367.0" cy="364.3" r="3.8"/><circle cx="374.2" cy="364.0" r="3.8"/><circle cx="381.2" cy="365.5" r="3.8"/><circle cx="387.6" cy="368.8" r="3.8"/><circle cx="392.9" cy="373.7" r="3.8"/></g></svg>', 'defs': '<svg class="wl-defs" width="0" height="0" aria-hidden="true"><defs><linearGradient id="wl-eb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--env)"/><stop offset="1" style="stop-color:var(--env-dark)"/></linearGradient><pattern id="wl-ep" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5 L5 0" stroke="#fff" stroke-opacity=".05"/></pattern><filter id="wl-fs" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-opacity=".35"/></filter></defs></svg>', 'flap': '<svg class="wl-flap" viewBox="0 0 300 127" aria-hidden="true"><g filter="url(#wl-fs)"><path d="M0 0 L-5 7 L-5 12 L-4 15 L-2 17 L1 19 L4 20 L7 21 L11 21 L12 25 L13 28 L15 30 L18 32 L21 33 L24 33 L27 34 L28 38 L30 41 L32 43 L35 44 L38 45 L41 46 L44 47 L45 50 L47 53 L49 55 L52 57 L55 58 L58 58 L61 60 L62 63 L64 66 L66 68 L69 70 L72 70 L75 71 L78 73 L79 76 L81 79 L83 81 L86 82 L89 83 L93 83 L94 86 L96 89 L98 91 L100 93 L103 95 L106 96 L110 95 L111 98 L113 102 L115 104 L117 106 L120 107 L123 108 L127 107 L128 111 L129 114 L131 117 L134 119 L137 120 L140 120 L145 119 L155 119 L160 120 L163 120 L166 119 L169 117 L171 114 L172 111 L173 107 L177 108 L180 107 L183 106 L185 104 L187 102 L189 98 L190 95 L194 96 L197 95 L200 93 L202 91 L204 89 L206 86 L207 83 L211 83 L214 82 L217 81 L219 79 L221 76 L222 73 L225 71 L228 70 L231 70 L234 68 L236 66 L238 63 L239 60 L242 58 L245 58 L248 57 L251 55 L253 53 L255 50 L256 47 L259 46 L262 45 L265 44 L268 43 L270 41 L272 38 L273 34 L276 33 L279 33 L282 32 L285 30 L287 28 L288 25 L289 21 L293 21 L296 20 L299 19 L302 17 L304 15 L305 12 L305 7 L300 0 L150 112Z" fill="#f1e6d1"/><g style="fill:var(--env)" opacity=".5"><circle cx="4.4" cy="11.4" r="1.3"/><circle cx="12.8" cy="17.7" r="1.3"/><circle cx="21.1" cy="23.9" r="1.3"/><circle cx="29.4" cy="30.1" r="1.3"/><circle cx="37.8" cy="36.3" r="1.3"/><circle cx="46.1" cy="42.5" r="1.3"/><circle cx="54.4" cy="48.8" r="1.3"/><circle cx="62.8" cy="55.0" r="1.3"/><circle cx="71.1" cy="61.2" r="1.3"/><circle cx="79.4" cy="67.4" r="1.3"/><circle cx="87.8" cy="73.7" r="1.3"/><circle cx="96.1" cy="79.9" r="1.3"/><circle cx="104.4" cy="86.1" r="1.3"/><circle cx="112.8" cy="92.3" r="1.3"/><circle cx="121.1" cy="98.5" r="1.3"/><circle cx="129.4" cy="104.8" r="1.3"/><circle cx="137.8" cy="111.0" r="1.3"/><circle cx="162.2" cy="111.0" r="1.3"/><circle cx="170.6" cy="104.8" r="1.3"/><circle cx="178.9" cy="98.5" r="1.3"/><circle cx="187.2" cy="92.3" r="1.3"/><circle cx="195.6" cy="86.1" r="1.3"/><circle cx="203.9" cy="79.9" r="1.3"/><circle cx="212.2" cy="73.7" r="1.3"/><circle cx="220.6" cy="67.4" r="1.3"/><circle cx="228.9" cy="61.2" r="1.3"/><circle cx="237.2" cy="55.0" r="1.3"/><circle cx="245.6" cy="48.8" r="1.3"/><circle cx="253.9" cy="42.5" r="1.3"/><circle cx="262.2" cy="36.3" r="1.3"/><circle cx="270.6" cy="30.1" r="1.3"/><circle cx="278.9" cy="23.9" r="1.3"/><circle cx="287.2" cy="17.7" r="1.3"/><circle cx="295.6" cy="11.4" r="1.3"/></g><path d="M0 0 L150 112 L300 0Z" style="fill:var(--env)"/><path d="M0 0 L150 112 L300 0Z" fill="url(#wl-ep)"/></g><path d="M5 2 L150 106 L295 2" fill="none" stroke="#e9d6a8" stroke-opacity=".5" stroke-width=".8"/></svg>', 'front': '<svg class="wl-front" viewBox="0 0 300 200" aria-hidden="true"><path d="M0 0 L150 96 L300 0 V200 H0Z" fill="url(#wl-eb)"/><path d="M0 0 L150 96 L300 0 V200 H0Z" fill="url(#wl-ep)"/><path d="M0 0 L150 96 L300 0" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1.4"/><path d="M2 3 L150 98.5 L298 3" fill="none" stroke="#e9d6a8" stroke-opacity=".55" stroke-width=".8"/><path d="M0 200 L112 132 M300 200 L188 132" fill="none" stroke="#000" stroke-opacity=".12"/><text x="150" y="162" text-anchor="middle" class="wl-t1">__FRONT__</text><text x="150" y="187" text-anchor="middle" class="wl-t2">__SUB__</text></svg>'};

  function buildLetter(root, data) {
    var front = root.getAttribute("data-front") || "With love";
    var ctaSel = root.getAttribute("data-cta") || "#rsvp";
    var sub = root.getAttribute("data-sub") || "Kindly read inside";
    root.innerHTML =
      '<div class="wl-scene" tabindex="0" aria-roledescription="lời chúc" aria-label="Lời chúc — vuốt hoặc bấm mũi tên để đọc tiếp">' +
      WL_SVG.defs + WL_SVG.tray + WL_SVG.doily +
      '<div class="wl-env is-shut">' +
      '<span class="wl-back" aria-hidden="true"></span>' + WL_SVG.flap +
      '<div class="wl-pocket"><div class="wl-letter is-in" aria-live="polite"><p class="wl-hi">Thân gửi hai bạn</p><p class="wl-msg"></p>' +
      '<p class="wl-from"><span class="wl-name"></span><span class="wl-time"></span></p></div></div>' +
      WL_SVG.front.replace("__FRONT__", esc(front)).replace("__SUB__", esc(sub)) +
      "</div>" + WL_SVG.pearl + "</div>" +
      '<div class="ww-nav"><button type="button" class="ww-arrow" data-dir="-1" aria-label="Lời chúc trước">‹</button>' +
      '<p class="ww-count" aria-live="polite">Đang tải lời chúc…</p>' +
      '<button type="button" class="ww-arrow" data-dir="1" aria-label="Lời chúc sau">›</button></div>' +
      '<div class="ww-dots" aria-hidden="true"></div>' +
      '<a class="ww-cta" href="' + esc(ctaSel.charAt(0) === "#" ? ctaSel : "#") + '">✦ Gửi lời chúc của bạn</a>';
    var scene = root.querySelector(".wl-scene");
    var envEl = root.querySelector(".wl-env");
    var letterEl = root.querySelector(".wl-letter");
    var msgEl = root.querySelector(".wl-msg");
    var nameEl = root.querySelector(".wl-name");
    var timeEl = root.querySelector(".wl-time");
    var countEl = root.querySelector(".ww-count");
    var dotsEl = root.querySelector(".ww-dots");
    var list = [], index = 0, busy = false;

    root.querySelector(".ww-cta").addEventListener("click", function (e) {
      var t = document.querySelector(ctaSel);
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });

    function paint() {
      var w = list[index];
      root.classList.toggle("is-empty", !w);
      if (!w) {
        msgEl.textContent = "Chưa có lời chúc nào. Hãy là người đầu tiên gửi đến chúng mình nhé!";
        nameEl.textContent = "";
        timeEl.textContent = "";
      } else {
        msgEl.textContent = w.message;
        nameEl.textContent = w.name;
        timeEl.textContent = w.fresh ? "vừa gửi" : ago(w.time) || (w.side || "");
      }
      letterEl.classList.toggle("is-new", !!(w && w.fresh));
      countEl.textContent = list.length ? String(index + 1).padStart(2, "0") + " / " + String(list.length).padStart(2, "0") : "Lời chúc";
      var N = Math.min(list.length, 7);
      var on = list.length ? Math.round((index / Math.max(1, list.length - 1)) * (N - 1)) : 0;
      var h = "";
      for (var i = 0; i < N; i++) h += i === on ? '<i class="on"></i>' : "<i></i>";
      dotsEl.innerHTML = h;
    }
    /* lần đầu nhìn thấy: nắp mở, thư nhô lên; sau đó đổi lời chúc chỉ đổi chữ trong thư (mờ đi -> hiện lại) */
    var opened = false;
    function open() {
      opened = true;
      envEl.classList.remove("is-shut");
      setTimeout(function () { letterEl.classList.remove("is-in"); }, 420);
    }
    function go(i) {
      if (!list.length || busy) return;
      var next = (i + list.length) % list.length;
      if (reduce || !opened) {
        index = next;
        return paint();
      }
      busy = true;
      letterEl.classList.add("is-swap");
      setTimeout(function () {
        index = next;
        paint();
        letterEl.classList.remove("is-swap");
        setTimeout(function () { busy = false; }, 420);
      }, 380);
    }
    Array.prototype.forEach.call(root.querySelectorAll(".ww-arrow"), function (b) {
      b.addEventListener("click", function () {
        pause();
        go(index + Number(b.getAttribute("data-dir")));
      });
    });
    // vuốt ngang trên phong bì
    var x0 = null;
    scene.addEventListener("pointerdown", function (e) { x0 = e.clientX; pause(); });
    scene.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 35) go(index + (dx < 0 ? 1 : -1));
    });
    scene.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { pause(); go(index + 1); }
      if (e.key === "ArrowLeft") { pause(); go(index - 1); }
    });
    // tự đổi lời chúc mỗi 6 giây khi section đang hiện; khách chạm thì nghỉ 10 giây
    var idle = 0, visible = false;
    var pause = function () { idle = Date.now() + 10000; };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting;
        if (visible && !opened) setTimeout(open, 350); // lần đầu nhìn thấy: nắp mở, thư nhô lên
      }, { threshold: 0.4 }).observe(scene);
    } else open();
    if (reduce) open();
    if (!reduce) setInterval(function () { if (visible && list.length > 1 && Date.now() > idle) go(index + 1); }, 6000);

    return {
      render: function (items) { list = items.slice(); index = 0; paint(); },
      add: function (w) {
        var n = norm(w);
        if (!n) return;
        n.fresh = true;
        list.unshift(n);
        pause();
        busy = false;
        if (!opened) { index = 0; paint(); open(); } else go(0);
      },
    };
  }

  function build(root, data) {
    return root.getAttribute("data-mode") === "letter" ? buildLetter(root, data) : buildCards(root, data);
  }

  function load(data) {
    var ep = data && data.rsvp && data.rsvp.endpoint;
    var sheet = ep
      ? getJson(ep + (ep.indexOf("?") >= 0 ? "&" : "?") + "action=wishes").then(asList).catch(function () { return []; })
      : Promise.resolve([]);
    var local = getJson(BASE + "assets/data/wish.json").then(asList).catch(function () { return []; });
    return Promise.all([sheet, local]).then(function (r) {
      var seen = {}, out = [];
      var push = function (raw) {
        var w = norm(raw);
        if (!w) return;
        var key = (w.name + "|" + w.message).toLowerCase();
        if (seen[key]) return;
        seen[key] = true;
        out.push(w);
      };
      r[0].map(norm).filter(Boolean).sort(function (a, b) {
        return (new Date(b.time) || 0) - (new Date(a.time) || 0);
      }).forEach(push);
      r[1].forEach(push);
      return out;
    });
  }

  var ui = null, queued = [];
  window.inviteWishWall = {
    add: function (w) {
      ui ? ui.add(w) : queued.push(w);
    },
  };

  // lời chúc khách vừa gửi trong form của thiệp -> lên đầu ngay
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || !f.querySelector) return;
    var ta = f.querySelector("textarea");
    if (!ta || !clean(ta.value)) return;
    var nameInput =
      f.querySelector('[name*="name" i], [name*="ten" i], [id*="name" i]') ||
      f.querySelector('input[type="text"], input:not([type])');
    window.inviteWishWall.add({ name: nameInput ? nameInput.value : "", message: ta.value });
  }, true);

  function init() {
    var root = document.querySelector("[data-wish-wall]");
    if (!root) return;
    var css = document.createElement("style");
    css.textContent = BASE_CSS;
    document.head.insertBefore(css, document.head.firstChild); // CSS của thiệp (đặt sau) được ưu tiên
    getJson(BASE + "assets/data/wedding.json")
      .catch(function () { return null; })
      .then(function (data) {
        ui = build(root, data);
        return load(data);
      })
      .then(function (list) {
        ui.render(list);
        queued.splice(0).forEach(ui.add);
      });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
