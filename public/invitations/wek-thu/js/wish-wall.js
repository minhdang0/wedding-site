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
   * Chế độ "thư" (data-mode="letter"): MỘT phong bì vintage giấy cổ, dấu sáp + nhành hoa baby khô.
   * Cuộn tới: phong bì đứng yên một nhịp -> dấu sáp rời nắp -> nắp mở -> lá thư trượt lên; sau đó chỉ đổi chữ trong thư.
   * Ảnh từng lớp ở assets/img/letter/, vị trí các lớp do CSS của thiệp đặt qua các lớp .wl-*
   */
  function buildLetter(root, data) {
    var ctaSel = root.getAttribute("data-cta") || "#rsvp";
    var img = function (cls, file) {
      return '<img class="' + cls + '" src="' + BASE + "assets/img/letter/" + file + '.webp" alt="" draggable="false" />';
    };
    root.innerHTML =
      '<div class="wl-scene" tabindex="0" role="group" aria-roledescription="lời chúc" aria-label="Lời chúc — vuốt hoặc bấm mũi tên để đọc tiếp">' +
      '<div class="wl-float"><div class="wl-env">' +
      img("wl-back", "back") + img("wl-in", "flap-in") +
      '<div class="wl-clip"><div class="wl-letter"><div class="wl-text" aria-live="polite"><p class="wl-hi">Thân gửi hai bạn</p><p class="wl-msg"></p>' +
      '<p class="wl-from"><span class="wl-name"></span><span class="wl-time"></span></p></div></div></div>' +
      img("wl-pocket", "pocket") + img("wl-flap", "flap") +
      '<div class="wl-bloom" aria-hidden="true">' + img("wl-sprig", "sprig") + img("wl-seal", "seal") + "</div>" +
      "</div></div></div>" +
      '<div class="ww-nav"><button type="button" class="ww-arrow" data-dir="-1" aria-label="Lời chúc trước">‹</button>' +
      '<p class="ww-count" aria-live="polite">Đang tải lời chúc…</p>' +
      '<button type="button" class="ww-arrow" data-dir="1" aria-label="Lời chúc sau">›</button></div>' +
      '<div class="ww-dots" aria-hidden="true"></div>' +
      '<a class="ww-cta" href="' + esc(ctaSel.charAt(0) === "#" ? ctaSel : "#") + '">✦ Gửi lời chúc của bạn</a>';
    var scene = root.querySelector(".wl-scene");
    var textEl = root.querySelector(".wl-text");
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
        nameEl.classList.toggle("is-long", w.name.length > 14); // tên dài: thu nhỏ để nằm gọn một dòng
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
    /* mở phong bì một lần, lần đầu nhìn thấy (hoặc khi khách chạm vào) */
    var opened = false;
    var q = function (s) { return root.querySelector(s); };
    var g = window.gsap;
    var tilt = -11; // độ nghiêng khi phong bì còn đóng
    // lúc đóng: phong bì nằm giữa cảnh; lúc mở: hạ xuống chừa chỗ cho lá thư
    if (g) g.set(q(".wl-env"), { rotation: tilt, yPercent: -34 });
    function open() {
      if (opened) return;
      opened = true;
      var drop = q(".wl-env").offsetHeight * 0.19; // dấu sáp hạ xuống giữa túi trước
      if (!g || reduce) {
        q(".wl-env").style.transform = "rotate(-3deg)";
        q(".wl-flap").style.visibility = "hidden";
        q(".wl-in").style.visibility = "visible";
        q(".wl-letter").style.transform = "translateY(-45%)";
        q(".wl-bloom").style.transform = "translateY(" + drop + "px)";
        q(".wl-sprig").style.transform = "rotate(66deg)";
        return;
      }
      g.timeline({ defaults: { ease: "power2.inOut" } })
        // dấu sáp nhấn nhẹ, nhấc khỏi nắp rồi đáp xuống túi trước
        .to(q(".wl-seal"), { scale: 0.93, duration: 0.18, ease: "power2.out" })
        .to(q(".wl-bloom"), { scale: 1.1, y: -12, duration: 0.45, ease: "power2.out" }, 0.18)
        .to(q(".wl-seal"), { scale: 1, rotation: 0, duration: 0.4 }, 0.2)
        .to(q(".wl-bloom"), { y: drop, duration: 0.95 }, 0.62)
        .to(q(".wl-sprig"), { rotation: 66, duration: 1.05 }, 0.6)
        .to(q(".wl-bloom"), { scale: 1, duration: 0.4, ease: "power2.in" }, 1.2)
        // nắp lật lên: nửa đầu thấy mặt ngoài, nửa sau thấy mặt trong
        .to(q(".wl-env"), { rotation: -3, yPercent: 0, duration: 1.5 }, 0.55)
        .to(q(".wl-flap"), { rotationX: 90, transformPerspective: 1100, duration: 0.42, ease: "power2.in" }, 0.85)
        .set(q(".wl-flap"), { autoAlpha: 0 })
        .fromTo(q(".wl-in"), { rotationX: -90, transformPerspective: 1100, autoAlpha: 1 }, { rotationX: 0, duration: 0.6, ease: "power2.out" }, 1.27)
        // lá thư trượt lên, chữ hiện dần
        .to(q(".wl-letter"), { yPercent: -45, duration: 1.25, ease: "power3.out" }, 1.5)
        .from(textEl.children, { opacity: 0, y: 12, duration: 0.7, stagger: 0.14, ease: "power2.out", clearProps: "opacity,transform" }, 2);
    }
    function go(i) {
      if (!list.length || busy) return;
      var next = (i + list.length) % list.length;
      if (reduce || !opened) {
        index = next;
        return paint();
      }
      busy = true;
      textEl.classList.add("is-swap");
      setTimeout(function () {
        index = next;
        paint();
        textEl.classList.remove("is-swap");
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
      if (Math.abs(dx) > 35 && opened) go(index + (dx < 0 ? 1 : -1));
      else open();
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
        if (visible && !opened) setTimeout(function () { if (visible) open(); }, 1600); // để khách kịp ngắm phong bì trước khi mở
      }, { threshold: 0.6 }).observe(scene);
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
