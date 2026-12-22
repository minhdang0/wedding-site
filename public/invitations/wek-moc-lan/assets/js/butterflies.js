/*
 * butterflies.js — bướm bay tự do quanh thiệp, vỗ cánh 3D, rắc kim tuyến vàng phía sau.
 * - Mỗi con bướm: 2 nửa cánh (ảnh assets/img/buom.webp) gập mở quanh thân; bay lượn tới các điểm ngẫu nhiên,
 *   thân luôn quay theo hướng bay.
 * - Kim tuyến: hạt vàng lấp lánh (sao 4 cánh + chấm sáng) rơi chậm rồi tắt dần, vẽ trên 1 canvas.
 * - Tự dừng khi tab ẩn / đang mở hộp thoại / đang gõ form; không chạy khi người dùng tắt chuyển động.
 * Gọi: window.mlButterflies.start()
 */
(function () {
  "use strict";
  if (window.mlButterflies) return;
  const IMG = "assets/img/buom.webp";
  const GOLD = ["#f2cf6b", "#e3b24a", "#d39d33", "#f7dc8a"];
  const rand = (a, b) => a + Math.random() * (b - a);

  // sprite kim tuyến dựng sẵn (vẽ 1 lần, dùng lại): sao 4 cánh ánh kim + vảy kim tuyến hình thoi
  // màu vàng đậm, có viền tối để vẫn nổi trên nền giấy kem lẫn ảnh
  function sprite(color, kind) {
    const s = 40, c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d"), m = s / 2;
    const glow = g.createRadialGradient(m, m, 0, m, m, m);
    glow.addColorStop(0, "rgba(232,178,70,.55)");
    glow.addColorStop(1, "rgba(232,178,70,0)");
    g.fillStyle = glow;
    g.beginPath(); g.arc(m, m, m, 0, 7); g.fill();
    const metal = g.createLinearGradient(m - 10, m - 10, m + 10, m + 10);
    metal.addColorStop(0, "#fff6cf"); metal.addColorStop(0.35, color); metal.addColorStop(0.7, "#a8701c"); metal.addColorStop(1, "#f3d37a");
    g.fillStyle = metal;
    g.strokeStyle = "rgba(120,78,18,.85)";
    g.lineWidth = 1;
    g.beginPath();
    if (kind === "star") {
      const r = 15, k = 3.2;
      g.moveTo(m, m - r); g.quadraticCurveTo(m + k, m - k, m + r, m); g.quadraticCurveTo(m + k, m + k, m, m + r);
      g.quadraticCurveTo(m - k, m + k, m - r, m); g.quadraticCurveTo(m - k, m - k, m, m - r);
    } else {
      g.moveTo(m, m - 9); g.lineTo(m + 6, m); g.lineTo(m, m + 9); g.lineTo(m - 6, m); g.closePath();
    }
    g.fill(); g.stroke();
    g.fillStyle = "rgba(255,255,240,.95)";
    g.beginPath(); g.arc(m - 1.5, m - 2, kind === "star" ? 2.2 : 1.6, 0, 7); g.fill();
    return c;
  }

  function start() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.querySelector(".bf-layer")) return;
    const layer = document.createElement("div");
    layer.className = "bf-layer";
    layer.setAttribute("aria-hidden", "true");
    const cv = document.createElement("canvas");
    layer.append(cv);
    document.body.append(layer);
    const ctx = cv.getContext("2d");
    const sprites = GOLD.flatMap((c) => [sprite(c, "star"), sprite(c, "flake"), sprite(c, "flake")]);
    let W = 0, H = 0, dpr = 1;
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = layer.clientWidth; H = layer.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    addEventListener("resize", size);

    // bướm: [kích thước px, tốc độ px/s, nhịp vỗ cánh s]
    const flock = [[34, 60, 0.3], [30, 66, 0.28], [28, 70, 0.27], [26, 74, 0.26], [24, 78, 0.25], [22, 82, 0.24], [21, 86, 0.23], [20, 90, 0.22]].map(([sz, sp, beat], i) => {
      const n = document.createElement("div");
      n.className = "bf";
      n.style.setProperty("--sz", sz + "px");
      n.style.setProperty("--beat", beat + "s");
      n.innerHTML = '<i class="bf-w bf-l"></i><i class="bf-w bf-r"></i>';
      layer.append(n);
      // bay vào từ mép dưới
      const b = { n, sz, sp, x: i % 2 ? W + 30 + i * 12 : -30 - i * 12, y: H * rand(0.2, 0.95), vx: 0, vy: 0, a: 0, tx: 0, ty: 0, t: rand(0, 9), emit: 0 };
      pick(b);
      return b;
    });
    function pick(b) {
      // điểm đến kế tiếp: ưu tiên dải hai bên để không che chữ giữa màn hình quá lâu
      const side = Math.random() < 0.5 ? rand(0.04, 0.3) : rand(0.7, 0.96);
      b.tx = W * (Math.random() < 0.25 ? rand(0.3, 0.7) : side);
      b.ty = H * rand(0.08, 0.9);
    }

    const dust = [];
    function sprinkle(b, k) {
      const back = b.a + Math.PI / 2; // phía đuôi
      for (let j = 0; j < k; j++) {
        dust.push({
          x: b.x + Math.cos(back) * b.sz * 0.25 + rand(-6, 6),
          y: b.y + Math.sin(back) * b.sz * 0.25 + rand(-6, 6),
          vx: rand(-8, 8), vy: rand(6, 26),
          life: 0, max: rand(1, 2.3),
          r: Math.random() < 0.25 ? rand(4.5, 8) : rand(2.5, 4.5),
          s: sprites[(Math.random() * sprites.length) | 0],
          tw: rand(5, 11), ph: rand(0, 6),
        });
      }
    }

    let last = performance.now(), paused = false;
    const pauseCheck = () => {
      paused = document.hidden || !!document.querySelector("dialog[open], form:focus-within");
      layer.classList.toggle("is-resting", paused);
    };
    ["visibilitychange", "focusin", "focusout", "close"].forEach((e) => document.addEventListener(e, () => requestAnimationFrame(pauseCheck), true));

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!paused) {
        for (const b of flock) {
          b.t += dt;
          const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
          if (d < 30) pick(b);
          // lái mềm về đích + chao lượn
          const want = b.sp * (0.75 + 0.35 * Math.sin(b.t * 1.7));
          const ax = (dx / (d || 1)) * want - b.vx, ay = (dy / (d || 1)) * want - b.vy;
          b.vx += ax * dt * 1.6 + Math.sin(b.t * 3.1) * 18 * dt;
          b.vy += ay * dt * 1.6 + Math.cos(b.t * 2.3) * 22 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt + Math.sin(b.t * 9) * 0.35; // nhấp nhô theo nhịp cánh
          const head = Math.atan2(b.vy, b.vx) + Math.PI / 2;
          let da = head - b.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          b.a += da * Math.min(1, dt * 4);
          b.n.style.transform = `translate(${b.x - b.sz / 2}px,${b.y - b.sz * 0.33}px) rotate(${b.a}rad)`;
          b.emit += dt * 11;
          if (b.emit >= 1) { sprinkle(b, b.emit | 0); b.emit %= 1; }
        }
      }
      ctx.clearRect(0, 0, W, H);
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        if (!paused) {
          p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98;
        }
        const k = p.life / p.max;
        if (k >= 1) { dust.splice(i, 1); continue; }
        const tw = 0.55 + 0.45 * Math.sin(p.ph + p.life * p.tw); // lấp lánh
        ctx.globalAlpha = Math.max(0, (1 - k) * tw);
        const r = p.r * (1 - k * 0.4);
        ctx.drawImage(p.s, p.x - r, p.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
      if (dust.length > 600) dust.splice(0, dust.length - 600);
      requestAnimationFrame(frame);
    }
    pauseCheck();
    requestAnimationFrame(frame);

    // vừa mở thiệp: một vệt kim tuyến tung lên từ giữa
    for (let j = 0; j < 70; j++) {
      const ang = rand(-Math.PI, 0), v = rand(40, 160);
      dust.push({ x: W / 2 + rand(-20, 20), y: H * 0.55, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: 0, max: rand(1.4, 2.8), r: rand(2.5, 8), s: sprites[(Math.random() * sprites.length) | 0], tw: rand(5, 11), ph: rand(0, 6) });
    }
  }
  window.mlButterflies = { start };
})();
