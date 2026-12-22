/* =========================================================
   MỞ THIỆP KIỂU SAO CHỔI
   Lá thư rời phong bì -> bay lên -> lượn một vòng 3D quanh phong bì
   (có đuôi sáng như sao chổi) -> lao xuống đập vào phong bì ->
   chớp sáng + sóng lan + tia lửa -> cổng thủng một lỗ tròn lan rộng rồi biến mất.

   Dùng: cometOpen({ gate, envelope, letter, color, onImpact, onDone })
     gate     : màn cổng (fixed, phủ toàn màn hình)
     envelope : phong bì (đã được thêm class "đang mở" để nắp lật, thư trồi lên)
     letter   : lá thư trong phong bì (sẽ được sao ra thành vật bay)
     color    : màu đuôi sao chổi, dạng "r,g,b"
     onImpact : gọi lúc thư đập vào phong bì (mở khoá nội dung, chạy hero…)
     onDone   : gọi khi cổng đã biến mất hẳn
   Cần GSAP. Không có GSAP hoặc người dùng giảm chuyển động -> mở ngay.
   ========================================================= */
(function () {
  "use strict";

  function cometOpen(o) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!window.gsap || reduce) {
      o.onImpact && o.onImpact();
      o.onDone && o.onDone();
      return;
    }
    const W = innerWidth, H = innerHeight;
    const col = o.color || "232,200,130";
    const delay = o.delay == null ? 1.05 : o.delay; // chờ nắp lật + thư trồi lên

    // ---- lớp vẽ đuôi sao chổi + tia lửa (nằm trên cả cổng để tia lửa bay qua được lỗ thủng)
    const cv = document.createElement("canvas");
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr;
    cv.height = H * dpr;
    Object.assign(cv.style, { position: "fixed", inset: "0", width: W + "px", height: H + "px", zIndex: 2147483000, pointerEvents: "none" });
    document.body.appendChild(cv);
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);

    // canvas đuôi sao chổi: nằm trong cổng, dưới lá thư bay (lá thư chính là đầu sao chổi)
    const tv = document.createElement("canvas");
    tv.width = W * dpr;
    tv.height = H * dpr;
    Object.assign(tv.style, { position: "fixed", inset: "0", width: W + "px", height: H + "px", zIndex: 55, pointerEvents: "none" });
    o.gate.appendChild(tv);
    const tctx = tv.getContext("2d");
    tctx.scale(dpr, dpr);

    gsap.delayedCall(delay, fly);

    function fly() {
      const lr = o.letter.getBoundingClientRect();
      const er = o.envelope.getBoundingClientRect();
      const cx = er.left + er.width / 2, cy = er.top + er.height / 2;
      const x0 = lr.left + lr.width / 2 - cx, y0 = lr.top + lr.height / 2 - cy;

      // ---- vật bay: bản sao lá thư, đặt đúng chỗ lá thư thật
      const fl = o.letter.cloneNode(true);
      const cs = getComputedStyle(o.letter);
      fl.removeAttribute("id");
      Object.assign(fl.style, {
        position: "fixed", inset: "auto", right: "auto", bottom: "auto", left: cx + "px", top: cy + "px",
        width: lr.width + "px", height: lr.height + "px", margin: "0", transition: "none", opacity: "1",
        background: cs.background, border: "0", boxShadow: "none", webkitMaskImage: "none", maskImage: "none",
        filter: `drop-shadow(0 10px 14px rgba(0,0,0,.28)) drop-shadow(0 0 8px rgba(${col},.45))`, // bóng đổ theo mép giấy xé
        zIndex: 60, willChange: "transform", backfaceVisibility: "visible",
        display: cs.display, alignItems: cs.alignItems, justifyContent: cs.justifyContent, padding: cs.padding,
      });
      o.gate.appendChild(fl);
      o.letter.style.visibility = "hidden";
      const envZ = getComputedStyle(o.envelope).zIndex;
      if (envZ === "auto") o.envelope.style.position = o.envelope.style.position || "relative";
      o.envelope.style.zIndex = 50;

      const lw = Math.min(lr.width, lr.height);
      // miệng túi trước phong bì hình chữ V: data-pocket="<độ cao 2 góc> <độ cao đáy V>" (tỉ lệ chiều cao phong bì)
      const pk = (o.envelope.dataset.pocket || "0.36 0.6").split(/\s+/).map(Number);
      const RISE = 0.45; // phần đầu chặng 1: rút thư khỏi túi
      const lift = Math.max(lr.height * 0.6, lr.bottom - (er.top + er.height * pk[0]) + 8); // đủ để đáy thư lên khỏi mép túi
      const R = Math.min(W * 0.42, Math.max(er.width * 0.62, 150)); // bán kính vòng lượn (rộng hơn phong bì)
      // tâm vòng lượn: phía trên phong bì, nhưng không để thư bay ra khỏi mép trên màn hình
      const ringY = Math.max(cy - Math.min(H * 0.3, 260), R * 0.45 + lr.height * 0.6 + 30);
      const top = ringY - cy;
      const P = 700;                          // phối cảnh
      const trail = [];
      const sparks = [];
      const tsparks = [];
      const s = { t: 0 };

      function place(x, y, z, ry, rz) {
        const k = P / (P - z);
        fl.style.transform = `translate(-50%,-50%) translate3d(${x * k}px,${y * k}px,0) perspective(800px) rotateY(${ry}deg) rotateX(${Math.sin(ry / 40) * 8}deg) rotateZ(${rz}deg) scale(${k})`;
        // lúc rút ra: phần thư còn nằm sau túi trước phong bì bị che theo đúng mép chữ V của túi
        if (s.t < RISE + 0.08) {
          const lx = cx + x * k - (lr.width * k) / 2, ly = cy + y * k - (lr.height * k) / 2; // góc trên-trái lá thư
          const A = [er.left - lx, er.top + er.height * pk[0] - ly];
          const B = [er.left + er.width / 2 - lx, er.top + er.height * pk[1] - ly];
          const C = [er.right - lx, er.top + er.height * pk[0] - ly];
          const pts = [[Math.min(A[0], -60), -400], [Math.max(C[0], lr.width + 60), -400], C, B, A].map((q) => `${(q[0] / k).toFixed(1)}px ${(q[1] / k).toFixed(1)}px`);
          fl.style.clipPath = `polygon(${pts.join(",")})`;
        } else if (fl.style.clipPath) fl.style.clipPath = "none";
        // giấy hơi cong khi bay; quay lưng lại thì chỉ thấy mặt sau giấy trơn
        const a = ((ry % 360) + 360) % 360;
        fl.classList.toggle("is-back", a > 90 && a < 270);
        fl.style.zIndex = z < -R * 0.25 ? 40 : 60; // ra sau phong bì khi vòng ra phía sau
        if (s.t < RISE) return; // còn đang rút khỏi phong bì: chưa có đuôi sao chổi
        trail.push({ x: cx + x * k, y: cy + y * k, k, z });
        if (trail.length > 34) trail.shift();
        // bụi sáng rơi ra từ khúc đuôi phía sau lá thư (vẽ dưới lá thư, không đè lên thư)
        const back = trail[Math.max(0, trail.length - 7)];
        for (let i = 0; i < 2; i++)
          tsparks.push({ x: back.x, y: back.y, vx: (Math.random() - 0.5) * 1.4, vy: (Math.random() - 0.5) * 1.4 + 0.4, life: 1, r: 0.6 + Math.random() * 1.5 });
      }

      // đường bay: [0..1] bay lên · [1..2] lượn 1¼ vòng · [2..3] lao xuống
      function pathAt(t) {
        if (t <= RISE) {
          // rút thẳng lên khỏi túi phong bì (chậm dần như tay kéo)
          const e = 1 - Math.pow(1 - t / RISE, 3);
          return [x0, y0 - lift * e, 0, 0, 0];
        }
        if (t <= 1) {
          // rời phong bì, bay vút lên điểm bắt đầu vòng lượn
          const u = (t - RISE) / (1 - RISE), e = u * u * (3 - 2 * u), ys = y0 - lift;
          return [x0 * (1 - e) + Math.sin(e * Math.PI) * 30, ys + (top + R * 0.45 - ys) * e, R * e, 0, -8 * Math.sin(e * Math.PI)];
        }
        if (t <= 2) {
          const th = (t - 1) * Math.PI * 2.5;
          return [R * Math.sin(th), top + R * 0.45 * Math.cos(th), R * Math.cos(th), (th * 180) / Math.PI, 12 * Math.sin(th)];
        }
        const e = Math.pow(t - 2, 2.4);
        const sx = R, sy = top;
        const bx = sx * 0.2, by = sy * 0.1; // điểm uốn của đường lao
        const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * bx;
        const y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * by;
        return [x, y, 0, 450 + 270 * e, -30 * (1 - e)];
      }

      place(...pathAt(0)); // đặt ngay đúng chỗ lá thư thật, tránh nháy 1 khung hình lệch
      gsap.ticker.add(draw);
      gsap.timeline({ onComplete: impact })
        .to(s, { t: 1, duration: 1.35, ease: "none", onUpdate: () => place(...pathAt(s.t)) })
        .to(s, { t: 2, duration: 1.5, ease: "sine.inOut", onUpdate: () => place(...pathAt(s.t)) })
        .to(s, { t: 3, duration: 0.5, ease: "none", onUpdate: () => place(...pathAt(s.t)) });

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = "lighter";
        // đuôi sáng sau lá thư: 1 dải liền thon dần (đầu rộng gần bằng lá thư, đuôi nhọn) + lõi sáng mảnh
        tctx.clearRect(0, 0, W, H);
        const n = trail.length;
        if (n > 2) {
          const L = [], Rt = [];
          for (let i = 0; i < n; i++) {
            const p = trail[i], q = trail[Math.min(n - 1, i + 1)], r0 = trail[Math.max(0, i - 1)];
            let dx = q.x - r0.x, dy = q.y - r0.y;
            const d = Math.hypot(dx, dy) || 1;
            dx /= d; dy /= d;
            const f = i / (n - 1);
            const w = lw * 0.42 * Math.pow(f, 1.6) * p.k;
            L.push([p.x - dy * w, p.y + dx * w]);
            Rt.push([p.x + dy * w, p.y - dx * w]);
          }
          const head = trail[n - 1], tail = trail[0];
          const dim = head.z < -R * 0.25 ? 0.45 : 1;
          const g = tctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
          g.addColorStop(0, `rgba(${col},0)`);
          g.addColorStop(0.6, `rgba(${col},${0.28 * dim})`);
          g.addColorStop(1, `rgba(255,248,230,${0.75 * dim})`);
          tctx.save();
          tctx.shadowColor = `rgba(${col},0.9)`;
          tctx.shadowBlur = 24;
          tctx.fillStyle = g;
          tctx.beginPath();
          tctx.moveTo(L[0][0], L[0][1]);
          for (let i = 1; i < n; i++) tctx.lineTo(L[i][0], L[i][1]);
          for (let i = n - 1; i >= 0; i--) tctx.lineTo(Rt[i][0], Rt[i][1]);
          tctx.closePath();
          tctx.fill();
          // lõi sáng mảnh ở giữa đuôi
          tctx.shadowBlur = 8;
          tctx.strokeStyle = g;
          tctx.lineWidth = 1.6;
          tctx.beginPath();
          tctx.moveTo(tail.x, tail.y);
          for (let i = 1; i < n; i++) tctx.lineTo(trail[i].x, trail[i].y);
          tctx.stroke();
          tctx.restore();
        }
        for (let i = tsparks.length - 1; i >= 0; i--) {
          const p = tsparks[i];
          p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.life -= 0.024;
          if (p.life <= 0) { tsparks.splice(i, 1); continue; }
          tctx.fillStyle = `rgba(${col},${p.life})`;
          tctx.beginPath();
          tctx.arc(p.x, p.y, p.r * (p.life + 0.3), 0, Math.PI * 2);
          tctx.fill();
        }
        ctx.shadowBlur = 0;
        // tia lửa (rơi ra từ đuôi)
        for (let i = sparks.length - 1; i >= 0; i--) {
          const p = sparks[i];
          p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.life -= p.big ? 0.012 : 0.022;
          if (p.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(${p.big ? "255,248,230" : col},${p.life})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (p.big ? 1 : p.life + 0.3), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
      }

      function impact() {
        o.onImpact && o.onImpact();
        trail.length = 0;
        tsparks.length = 0;
        tctx.clearRect(0, 0, W, H);
        gsap.to(fl, { scale: 1.6, opacity: 0, duration: 0.25, ease: "power2.out", onComplete: () => fl.remove() });
        // phong bì giật mạnh
        o.envelope.style.animation = "none";
        gsap.fromTo(o.envelope, { scale: 0.86 }, { scale: 1, duration: 0.6, ease: "elastic.out(1.2,0.4)" });
        // tia lửa toé ra
        for (let i = 0; i < 70; i++) {
          const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 9;
          sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, r: 1 + Math.random() * 2.6, big: i % 3 === 0 });
        }
        // chớp sáng + vòng sóng
        const fx = document.createElement("div");
        Object.assign(fx.style, { position: "fixed", inset: "0", zIndex: 2147482999, pointerEvents: "none", background: `radial-gradient(circle at ${cx}px ${cy}px, rgba(255,250,235,.95), rgba(${col},.35) 18%, transparent 45%)` });
        const ring = document.createElement("div");
        Object.assign(ring.style, { position: "fixed", left: cx + "px", top: cy + "px", width: "40px", height: "40px", margin: "-20px 0 0 -20px", borderRadius: "50%", border: `3px solid rgba(${col},.9)`, boxShadow: `0 0 24px rgba(${col},.8)`, zIndex: 2147482999, pointerEvents: "none" });
        document.body.append(fx, ring);
        gsap.to(fx, { opacity: 0, duration: 0.7, ease: "power2.out", onComplete: () => fx.remove() });
        gsap.to(ring, { scale: Math.hypot(W, H) / 20, opacity: 0, duration: 1.1, ease: "power2.out", onComplete: () => ring.remove() });
        // cổng thủng một lỗ tròn từ chỗ va chạm rồi lan rộng
        const hole = { r: 0 };
        const maxR = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 40;
        gsap.to(hole, {
          r: maxR, duration: 1.05, delay: 0.12, ease: "power2.in",
          onUpdate: () => {
            const m = `radial-gradient(circle at ${cx}px ${cy}px, transparent ${hole.r}px, #000 ${hole.r + 1.5}px)`;
            o.gate.style.webkitMaskImage = m;
            o.gate.style.maskImage = m;
          },
          onComplete: () => {
            gsap.delayedCall(0.6, () => {
              gsap.ticker.remove(draw);
              cv.remove();
              tv.remove();
            });
            o.onDone && o.onDone();
          },
        });
      }
    }
  }

  window.cometOpen = cometOpen;
})();
