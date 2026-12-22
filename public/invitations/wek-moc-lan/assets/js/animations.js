// Section timelines adapted from wed-rose/assets/js/animations.js.
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  const words = (node) =>
    window.SplitText ? SplitText.create(node, { type: "words" }).words : [node];
  const timeline = (trigger, start = "top 85%") =>
    gsap.timeline({
      scrollTrigger: { trigger, start, once: true },
      defaults: { ease: "power3.out", duration: 0.86 },
    });
  const text = {
    opacity: 0,
    y: 20,
    duration: 0.85,
    stagger: 0.09,
    ease: "power2.out",
  };
  // tách chữ thành từng ký tự để cho nhô lên lần lượt (không cần SplitText)
  const chars = (node) => {
    const t = node.textContent;
    node.textContent = "";
    return [...t].map((c) => {
      const w = document.createElement("span"), i = document.createElement("span");
      w.className = "ch"; i.textContent = c === " " ? "\u00a0" : c;
      w.append(i); node.append(w);
      return i;
    });
  };
  const drawText = (svgText, tl, at, dur = 2.4) => {
    const len = 1600;
    gsap.set(svgText, { strokeDasharray: len, strokeDashoffset: len, fillOpacity: 0 });
    tl.to(svgText, { strokeDashoffset: 0, duration: dur, ease: "power1.inOut" }, at)
      .to(svgText, { fillOpacity: 1, duration: 0.9, ease: "power1.out" }, ">-0.6");
  };
  // HERO "Our lovely Moments": ảnh thu dần về khung, bong bóng tên bật ra, tim lơ lửng, chữ vàng tự viết
  function hero() {
    const tl = gsap.timeline({ delay: 0.25, defaults: { ease: "power3.out" } });
    tl.fromTo("#top .ll-photo img", { scale: 1.3 }, { scale: 1, duration: 2.6, ease: "power2.out" }, 0)
      .from("#top .ll-date", { opacity: 0, y: -12, duration: 0.7 }, 0.4)
      .from("#top .ll-bubble", { scale: 0, transformOrigin: "50% 100%", stagger: 0.25, duration: 0.9, ease: "back.out(2.2)" }, 0.8)
      .from("#top .ll-hearts i", { opacity: 0, scale: 0, stagger: { each: 0.05, from: "random" }, duration: 0.6, ease: "back.out(2)" }, 1);
    drawText(document.querySelector("#top .ll-title .l1"), tl, 1.1, 1.9);
    drawText(document.querySelector("#top .ll-title .l2"), tl, 2, 2);
    tl.from("#top .ll-info", { opacity: 0, y: 12, duration: 0.8 }, 3)
      .from("#top .ll-sign", { opacity: 0, letterSpacing: "1.1em", duration: 1.4, ease: "power2.out" }, 3.2)
      .from("#top .mg-down", { opacity: 0, y: -10, duration: 0.6 }, 3.6);
    gsap.utils.toArray("#top .ll-hearts i").forEach((h, k) =>
      gsap.to(h, { y: -10 - (k % 3) * 5, rotation: k % 2 ? 12 : -12, duration: 2.4 + (k % 4) * 0.5, ease: "sine.inOut", yoyo: true, repeat: -1, delay: k * 0.2 }),
    );
    gsap.utils.toArray("#top .ll-bubble").forEach((b, k) => gsap.to(b, { y: -6, rotation: k ? -3 : 3, duration: 2.2 + k * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    const sc = { trigger: "#top", start: "top top", end: "bottom top", scrub: 0.6 };
    gsap.to("#top .ll-photo img", { yPercent: 10, ease: "none", scrollTrigger: sc });
    gsap.to("#top .ll-body", { yPercent: -12, ease: "none", scrollTrigger: sc });
  }
  // tiêu đề: dòng 1 trượt từ trái, dòng 2 từ phải, mờ -> nét, rồi gạch mảnh mở ra (như bộ thiệp Bốn mùa)
  function titles() {
    document.querySelectorAll(".title h2").forEach((h) => {
      const lines = h.querySelectorAll(".t1, .t2");
      const tl = timeline(h, "top 88%");
      lines.forEach((ln, i) =>
        tl.fromTo(
          ln,
          { xPercent: i ? 18 : -18, opacity: 0, filter: "blur(6px)", clipPath: "inset(-40% 100% -40% -12%)" },
          { xPercent: 0, opacity: 1, filter: "blur(0px)", clipPath: "inset(-40% -12% -40% -12%)", duration: 1.1, clearProps: "filter,clipPath" },
          i * 0.35,
        ),
      );
      const rule = document.createElement("i");
      rule.className = "title-rule";
      h.after(rule);
      tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power2.out" }, 0.6);
    });
  }
  // LOVE LETTER kiểu trang tạp chí: 3 dải ảnh mở lần lượt (trái từ dưới lên, giữa từ trên xuống, phải từ dưới lên),
  // ảnh phóng nhẹ rồi lắng lại, chữ hiện từng dòng; cuộn trang thì dải giữa trôi ngược hai dải bên
  function loveLetter() {
    const tl = timeline(".mz-box", "top 72%");
    tl.from(".mz-issue small", { opacity: 0, x: -16, stagger: 0.12, duration: 0.7 }, 0)
      .fromTo(".mz-s--l", { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.3, ease: "power4.inOut" }, 0.1)
      .fromTo(".mz-s--c", { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.5, ease: "power4.inOut" }, 0.3)
      .fromTo(".mz-s--r", { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.3, ease: "power4.inOut" }, 0.5)
      .from(".mz-s img", { scale: 1.35, duration: 2.4, ease: "power2.out", stagger: 0.15 }, 0.1)
      .from(".mz-tx > *", { opacity: 0, y: 16, filter: "blur(5px)", stagger: 0.12, duration: 0.9, clearProps: "filter" }, 1.2);
    gsap.fromTo(".mz-s--c .mz-rot", { yPercent: 6 }, { yPercent: -6, ease: "none", scrollTrigger: { trigger: ".mz-box", start: "top bottom", end: "bottom top", scrub: 0.6 } });
    gsap.fromTo(".mz-s--l img, .mz-s--r img", { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: ".mz-box", start: "top bottom", end: "bottom top", scrub: 0.6 } });
  }




  // WEDDING DAY: poster ảnh mở từ giữa, vạch dọc mọc ra, ngày tháng năm nhô lên; chi tiết hiện lần lượt
  function invite() {
    timeline(".ed-poster", "top 75%")
      .fromTo(".ed-poster", { clipPath: "inset(0 50% 0 50%)" }, { clipPath: "inset(0 0% 0 0%)", duration: 1.4, ease: "power3.inOut", clearProps: "clipPath" }, 0)
      .from("#wd-photo", { scale: 1.25, duration: 2.4, ease: "power2.out" }, 0)
      .from(".ed-pc > small", { opacity: 0, y: -10, stagger: 0.12, duration: 0.7 }, 0.8)
      .from(".ed-vl", { scaleY: 0, stagger: 0.3, duration: 0.9, ease: "power2.inOut" }, 1)
      .from(".ed-big > *", { opacity: 0, yPercent: 50, stagger: 0.15, duration: 1 }, 1.2);
    gsap.fromTo("#wd-photo", { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".ed-poster", start: "top bottom", end: "bottom top", scrub: 0.6 } });
    timeline("#families")
      .from("#families>div:first-child", { x: -28, opacity: 0 }, 0)
      .from("#families>div:last-child", { x: 28, opacity: 0 }, 0)
      .from("#families p,#families address", { ...text, stagger: 0.08 }, 0.3);
    timeline(".ed-ann").from(".ed-ann, #pair > *", { ...text, stagger: 0.12 });
    timeline("#schedule", "top 92%")
      .from("#schedule p", { opacity: 0, x: -30, stagger: 0.15, duration: 0.8 })
      .from("#schedule p", { "--ln": 0, stagger: 0.15, duration: 0.8 }, 0)
      .from("#places > *", text, 0.4);
  }

  function build() {
    hero();
    titles();
    loveLetter();
    invite();
    // ALBUM lưới ảnh: các ô mở ra lần lượt theo nhiều hướng, chữ "Album" vàng tự viết vắt chéo,
    // chữ nhỏ hai bên và nhãn tròn hiện sau; cuộn trang thì các cột ảnh trôi lệch nhịp nhẹ
    const cells = gsap.utils.toArray(".yt-c");
    const at = timeline("#album", "top 70%");
    at.fromTo(cells, { clipPath: (k) => ["inset(0 0 100% 0)", "inset(0 100% 0 0)", "inset(100% 0 0 0)", "inset(0 0 0 100%)"][k % 4] },
      { clipPath: "inset(0 0 0 0)", duration: 1.2, stagger: 0.12, ease: "power4.inOut", clearProps: "clipPath" }, 0)
      .from(".yt-c img", { scale: 1.3, duration: 2, stagger: 0.12, ease: "power2.out" }, 0)
      .from(".yt-l, .yt-r > *", { opacity: 0, x: (k) => (k ? 16 : -16), stagger: 0.12, duration: 0.8 }, 1.2)
      .from(".yt-badge", { scale: 0, rotation: -140, duration: 1, ease: "back.out(1.8)" }, 1.5)
      .from(".yt-foot > *", { opacity: 0, y: 12, stagger: 0.15, duration: 0.7 }, 1.7);
    drawText(document.querySelector("#yt-script"), at, 1, 2.8);
    const asc = { trigger: "#album", start: "top bottom", end: "bottom top", scrub: 0.6 };
    gsap.fromTo(".yt-script", { yPercent: 6, rotation: -6 }, { yPercent: -6, rotation: -2, ease: "none", scrollTrigger: asc });
    gsap.fromTo(".yt-badge", { rotation: -20 }, { rotation: 40, ease: "none", scrollTrigger: asc });
    // SAVE THE DATE: ảnh mở ra, lịch kính trượt lên, số đếm nhảy vào lần lượt
    timeline(".ed-cdphoto", "top 80%")
      .fromTo(".ed-cdphoto", { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.3, ease: "power4.inOut", clearProps: "clipPath" }, 0)
      .from("#cover", { scale: 1.25, duration: 2.2, ease: "power2.out" }, 0)
      .from(".ed-cal", { y: 60, opacity: 0, duration: 1.1 }, 0.6)
      .from("#grid > *", { opacity: 0, scale: 0.6, stagger: { each: 0.012, from: "start" }, duration: 0.4 }, 0.9);
    timeline("#clock", "top 90%").from("#clock > div", { opacity: 0, yPercent: 60, stagger: 0.12, duration: 0.9, ease: "back.out(1.6)" })
      .from("#when, #note, #save", { ...text, stagger: 0.12 }, 0.4);
    gsap.fromTo("#cover", { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".ed-cdphoto", start: "top bottom", end: "bottom top", scrub: 0.6 } });
    // MỪNG CƯỚI: 2 thẻ ảnh bay vào chéo nhau rồi đung đưa nhẹ
    if (document.querySelector(".gc")) {
      timeline(".gc-list", "top 80%").from(".gc", { y: 80, rotation: (i) => (i ? 12 : -12), opacity: 0, stagger: 0.2, duration: 1.2, ease: "back.out(1.4)" });
      gsap.utils.toArray(".gc").forEach((c, k) => gsap.to(c, { y: -6, rotation: k ? 2 : -2, duration: 2.6 + k * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    }
    timeline(".ed-form").from(".ed-form label, .ed-form .row, .ed-form button", { ...text, stagger: 0.1 });
    // dải chữ chạy: chạy đều, cuộn nhanh thì chạy nhanh hơn
    document.querySelectorAll(".ed-marq-t").forEach((t, k) => {
      const tw = k % 2
        ? gsap.fromTo(t, { xPercent: -50 }, { xPercent: 0, duration: 26, ease: "none", repeat: -1 })
        : gsap.fromTo(t, { xPercent: 0 }, { xPercent: -50, duration: 26, ease: "none", repeat: -1 });
      ScrollTrigger.create({ trigger: t, start: "top bottom", end: "bottom top", onUpdate: (self) => {
        const v = Math.min(4, 1 + Math.abs(self.getVelocity()) / 600);
        gsap.to(tw, { timeScale: v, duration: 0.3, overwrite: true });
      } });
    });
    // Thank you: chữ tự viết từng nét như chữ ký rồi tô màu
    const sign = document.querySelector(".ty3-sign text");
    if (sign) {
      document.querySelector(".ty3-sign").classList.add("is-ready");
      gsap.from(".ty3-photo img", { scale: 1.12, duration: 2.2, ease: "power2.out", scrollTrigger: { trigger: ".ty3", start: "top 75%", once: true } });
      gsap.timeline({ scrollTrigger: { trigger: ".ty3", start: "top 55%", once: true } })
        .to(sign, { strokeDashoffset: 0, duration: 2.6, ease: "power1.inOut" })
        .to(sign, { fill: getComputedStyle(sign).stroke, duration: 0.9, ease: "power1.out" }, "-=0.5")
        .from(".ty3-meta > *", { y: 14, opacity: 0, stagger: 0.15, duration: 0.7, ease: "power2.out" }, "-=0.6");
    }
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }
  document.addEventListener(
    "invitation:open",
    async () => {
      if (document.fonts) await document.fonts.ready;
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", build);
    },
    { once: true },
  );
})();
