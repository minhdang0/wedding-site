/*!
 * invite-kit.js — dùng chung cho mọi thiệp. Nạp NGAY SAU các thư viện GSAP, TRƯỚC script của thiệp.
 *
 * 1. Giữ khung thiệp ổn định khi mở trong Messenger / Zalo / Safari trên iPhone:
 *    trình duyệt trong app co giãn chiều cao liên tục (thanh địa chỉ, thanh công cụ ẩn/hiện)
 *    -> chỉ tính lại --app-h khi CHIỀU RỘNG đổi (xoay máy), lấy chiều cao nhỏ nhất để không bị hụt;
 *    ScrollTrigger bỏ qua các lần co giãn đó nên hiệu ứng cuộn không giật/nhảy.
 * 2. Tự cuộn: mở cổng xong vài giây thiệp tự chạy chầm chậm từ trên xuống dưới.
 *    Khách chạm/cuộn tay là dừng; nút tròn góc dưới trái để chạy tiếp hoặc dừng.
 *    Tắt tự chạy: đặt window.inviteAutoScroll.auto = false (trang xem thử dùng cách này).
 */
(function () {
  "use strict";
  var root = document.documentElement;

  /* ---------- 1. chiều cao màn hình ổn định ---------- */
  var lastW = 0;
  function setAppHeight(force) {
    var w = window.innerWidth;
    if (!force && w === lastW) return; // chỉ đổi chiều cao (thanh công cụ) thì bỏ qua
    lastW = w;
    var h = Math.min(window.innerHeight, root.clientHeight || 9999);
    root.style.setProperty("--app-h", h + "px");
  }
  setAppHeight(true);
  window.addEventListener("resize", function () { setAppHeight(false); });
  window.addEventListener("orientationchange", function () {
    setTimeout(function () { setAppHeight(true); }, 300);
  });

  if (window.ScrollTrigger) {
    // ScrollTrigger chỉ config được khi đã đăng ký plugin VÀ trang đã có <body>
    // (thiệp đặt file này trong <head> -> chờ DOMContentLoaded). Lỗi ở đây không được làm hỏng phần tự cuộn.
    var configST = function () {
      try {
        if (window.gsap) window.gsap.registerPlugin(window.ScrollTrigger);
        window.ScrollTrigger.config({
          ignoreMobileResize: true,
          autoRefreshEvents: "visibilitychange,DOMContentLoaded,load",
        });
      } catch (e) {
        console.warn("[invite-kit] ScrollTrigger.config:", e);
      }
    };
    if (document.body) configST();
    else document.addEventListener("DOMContentLoaded", configST);
    var w0 = window.innerWidth, t0;
    window.addEventListener("resize", function () {
      if (window.innerWidth === w0) return;
      w0 = window.innerWidth;
      clearTimeout(t0);
      t0 = setTimeout(function () { window.ScrollTrigger.refresh(); }, 250);
    });
  }

  /* ---------- 2. tự cuộn ---------- */
  var SPEED = 60; // px mỗi giây
  var AUTO_DELAY = 2500; // ms sau khi mở cổng thì tự cuộn
  var touched = false; // khách đã tự cuộn thì không tự chạy nữa
  var running = false, raf = 0, last = 0, y = 0, btn;
  var api = { auto: true, start: function () { start(); }, stop: function () { stop(); } };

  function el() { return document.scrollingElement || root; }

  function step(now) {
    if (!running) return;
    var dt = Math.min(64, now - last);
    last = now;
    var s = el();
    var max = s.scrollHeight - window.innerHeight;
    y = Math.min(max, y + (SPEED * dt) / 1000);
    s.scrollTo({ top: y, behavior: "instant" });
    if (y >= max - 1) return stop();
    raf = requestAnimationFrame(step);
  }

  function start() {
    if (running) return;
    running = true;
    // thiệp đặt scroll-behavior: smooth thì phải tắt tạm, không trang sẽ đứng yên
    root.dataset.kitSb = root.style.scrollBehavior || "";
    root.style.scrollBehavior = "auto";
    y = el().scrollTop;
    if (y >= el().scrollHeight - window.innerHeight - 2) y = 0;
    last = performance.now();
    raf = requestAnimationFrame(step);
    paint();
  }

  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    root.style.scrollBehavior = root.dataset.kitSb || "";
    paint();
  }

  function paint() {
    if (!btn) return;
    btn.classList.toggle("is-on", running);
    btn.setAttribute("aria-pressed", String(running));
    btn.setAttribute("aria-label", running ? "Dừng tự cuộn" : "Tự cuộn thiệp");
    btn.title = running ? "Dừng tự cuộn" : "Tự cuộn thiệp";
  }

  // người xem tự chạm / lăn chuột / bấm phím -> trả quyền cuộn cho họ
  ["wheel", "touchstart", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      if (btn && btn.contains(e.target)) return;
      if (btn && btn.classList.contains("is-ready")) touched = true;
      if (running) stop();
    }, { passive: true });
  });

  // màn cổng / phong bì còn hiện trên màn hình?
  function gateShowing() {
    var list = document.querySelectorAll(".gate, #gate, #opening-screen, #opener");
    for (var i = 0; i < list.length; i++) {
      var cs = getComputedStyle(list[i]);
      if (cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0.05) return true;
    }
    return false;
  }

  function mount() {
    var css = document.createElement("style");
    css.textContent =
      ".kit-autoscroll{position:fixed;z-index:2147480000;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));" +
      "display:grid;place-items:center;width:38px;height:38px;padding:0;border:0;border-radius:50%;cursor:pointer;" +
      "background:rgba(255,255,255,.88);color:#5a4048;box-shadow:0 4px 14px rgba(0,0,0,.18);-webkit-tap-highlight-color:transparent;" +
      "opacity:0;pointer-events:none;transition:opacity .4s,transform .2s}" +
      ".kit-autoscroll.is-ready{opacity:1;pointer-events:auto}" +
      ".kit-autoscroll:active{transform:scale(.92)}" +
      ".kit-autoscroll svg{width:18px;height:18px}" +
      ".kit-autoscroll .kit-pause{display:none}.kit-autoscroll.is-on .kit-pause{display:block}.kit-autoscroll.is-on .kit-down{display:none}";
    document.head.appendChild(css);
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "kit-autoscroll";
    btn.innerHTML =
      '<svg class="kit-down" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 6l5 5 5-5M7 13l5 5 5-5"/></svg>' +
      '<svg class="kit-pause" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
    btn.addEventListener("click", function () { running ? stop() : start(); });
    document.body.appendChild(btn);
    paint();
    // chỉ hiện nút sau khi thiệp đã mở (trang cuộn được và không còn màn cổng)
    var timer = setInterval(function () {
      var s = el();
      var locked = getComputedStyle(document.body).overflowY === "hidden" || getComputedStyle(root).overflowY === "hidden";
      if (!locked && s.scrollHeight > window.innerHeight * 1.5 && !gateShowing()) {
        btn.classList.add("is-ready");
        clearInterval(timer);
        // mở cổng xong -> chờ hiệu ứng mở đầu một chút rồi tự cuộn
        setTimeout(function () {
          if (api.auto && !touched) start();
        }, AUTO_DELAY);
      }
    }, 500);
  }

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);

  window.inviteAutoScroll = api;
})();
