"use strict";
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const pad = (n) => String(n).padStart(2, "0");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
async function start() {
  if (reduced && window.inviteAutoScroll) window.inviteAutoScroll.auto = false;
  const WEDDING_CONFIG =
    location.protocol === "file:"
      ? await localData()
      : await (
          await fetch("./assets/data/wedding.json", { cache: "no-store" })
        ).json();
  const {
    couple,
    event: ev,
    images,
    stories,
    gift,
    locations,
    rsvp,
    music,
  } = WEDDING_CONFIG;
  const names = couple.groom.name + " & " + couple.bride.name;
  const [year, month, day] = ev.date.split("-").map(Number),
    stamp = [pad(day), pad(month), year].join(" · ");
  const time = ev.countdownTime || ev.time,
    target = new Date(ev.date + "T" + time + ":00+07:00");
  const weekday = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(target);
  window.mocLanData = WEDDING_CONFIG;
  document.title = names + " | " + stamp;
  all(".names").forEach((n) => (n.textContent = names));
  all(".stamp").forEach((n) => (n.textContent = stamp));
  const params = new URLSearchParams(location.search);
  const guest = params.get("to") || params.get("guest");
  if (guest) $("#guest").textContent = guest.slice(0, 60);
  $("#city").textContent = [ev.venue, ev.city].filter(Boolean).join(" · ");
  let titleNo = 1; // 01 = hero
  // tiêu đề 2 dòng lệch trái/phải (cùng kiểu bộ thiệp Bốn mùa), không dòng phụ
  all("[data-title]").forEach((sec) => {
    const [a, b] = sec.dataset.title.split("|"),
      head = el("div", null, "title"),
      h = el("h2");
    h.append(el("span", a, "t1"), el("span", b, "t2"));
    head.append(el("small", "No. " + String(++titleNo).padStart(2, "0"), "ed-no"), h);
    sec.prepend(head);
  });
  const img = (src, alt = "", lazy = true) => {
    const p = el("img");
    p.alt = alt;
    if (lazy) p.loading = "lazy";
    p.src = src;
    return p;
  };
  if ($("#slides"))
    images.heroSlides.forEach((v) => $("#slides").append(img(v.src, v.alt, false)));
  const slides = all("#slides img");
  let index = 0;
  slides[0]?.classList.add("on");
  $("#last").src = images.thanks || images.heroSlides.at(-1).src;
  let ctx, loop, audio;
  const toggle = async () => {
    let playing = false;
    if (music?.audio) {
      audio ??= new Audio(music.audio);
      audio.loop = true;
      if (audio.paused) {
        await audio.play();
        playing = true;
      } else audio.pause();
    } else {
      ctx ??= new AudioContext();
      if (loop) {
        clearInterval(loop);
        loop = null;
        await ctx.suspend();
      } else {
        await ctx.resume();
        let k = 0;
        const melody = [
          0, 7, 14, 16, 19, 16, 14, 7, -3, 4, 9, 12, 16, 14, 12, 9, -5, 2, 7,
          11, 14, 16, 14, 7, -7, 0, 4, 9, 12, 9, 7, 4,
        ];
        const chime = () => {
          const o = ctx.createOscillator(),
            g = ctx.createGain(),
            t = ctx.currentTime;
          o.frequency.value = 261.63 * 2 ** (melody[k++ % melody.length] / 12);
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.045, t + 0.06);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
          o.connect(g).connect(ctx.destination);
          o.start();
          o.stop(t + 2.6);
        };
        chime();
        loop = setInterval(chime, 495);
        playing = true;
      }
    }
    $("#music").setAttribute("aria-pressed", playing);
    $("#music").ariaLabel = playing ? "Tắt nhạc" : "Bật nhạc";
  };
  $("#music").onclick = () => toggle().catch(() => {});

  let resumeMusic = false;
  function pauseMusic() {
    if (audio && !audio.paused) {
      resumeMusic = true;
      audio.pause();
    }
    if (ctx && loop) ctx.suspend();
  }
  function resume() {
    if (document.hidden) return;
    if (ctx && loop) ctx.resume();
    if (resumeMusic) {
      resumeMusic = false;
      audio
        .play()
        .catch(() => $("#music").setAttribute("aria-pressed", "false"));
    }
  }
  document.addEventListener("visibilitychange", () =>
    document.hidden ? pauseMusic() : resume(),
  );
  window.addEventListener("pagehide", pauseMusic);
  window.addEventListener("pageshow", resume);
  // chạm dấu sáp (hoặc phong bì): nắp mở -> lá thư rút ra bay như sao chổi -> cổng biến mất
  $("#gate-env").onclick = (e) => {
    if (e.target !== $("#gate-seal")) $("#gate-seal").click();
  };
  $("#gate-seal").onclick = () => {
    if ($("#gate-seal").disabled) return;
    $("#gate-seal").disabled = true;
    $("#gate-env").classList.add("open");
    $("#gate").classList.add("open");
    toggle().catch(() => {});

    const gate = $("#gate");
    function reveal() {
      if (document.body.classList.contains("opened")) return;
      document.body.classList.add("opened");
      document.dispatchEvent(new Event("invitation:open"));
    }
    function finish() {
      if (gate.hidden) return;
      reveal();
      gate.hidden = true;
      document.body.classList.remove("locked");
      $("main").inert = false;
      $("#music").hidden = false;
      if (!reduced) (window.mlButterflies ? window.mlButterflies.start() : startButterflies());
      window.ScrollTrigger?.refresh();

      if (!reduced) {
        setInterval(() => {
          if (document.hidden || scrollY > innerHeight) return;
          slides[index]?.classList.remove("on");
          index = (index + 1) % slides.length;
          slides[index]?.classList.add("on");
        }, 5300);
      }
    }
    if (reduced || !window.cometOpen || !window.gsap) {
      finish();
      return;
    }
    try {
      window.cometOpen({
        gate,
        envelope: $("#gate-env"),
        letter: $(".env-letter"),
        delay: 1.45,
        color: "235,194,135",
        onImpact: reveal,
        onDone: finish,
      });
    } catch (error) {
      console.warn(error);
      finish();
    }
  };
  for (const side of ["groom", "bride"]) {
    const s = stories[side],
      person = couple[side];
    // Love Letter: lời ngỏ của từng người (nội dung chính của phần này)
    // Love Letter: lời ngỏ nằm ngay trong khung ảnh của từng người
    const cap = $(".mz-tx--" + side);
    if (cap) cap.append(el("small", s.role), el("b", person.name), el("p", s.text));
    $(".ll-bubble--" + side + " span").textContent = person.name;
    const family = el("div");
    family.append(el("small", side === "groom" ? "Nhà trai" : "Nhà gái"));
    for (const name of [person.parents.father, person.parents.mother].filter(
      Boolean,
    ))
      family.append(el("p", name));
    const address = [person.address].flat().filter(Boolean).join(" ");
    if (address) family.append(el("address", address));
    $("#families").append(family);
    $("#pair").append(el("small", s.role), el("span", person.name, "person"));
  }
  buildAlbum(images.gallery);
  // dải chữ chạy nối các phần với nhau (kiểu tạp chí)
  const band = [names, stamp, ev.venue].filter(Boolean).join("  ✦  ") + "  ✦  ";
  for (const sel of ["#top", "#album", "#countdown"]) {
    const m = el("div", null, "ed-marq");
    m.setAttribute("aria-hidden", "true");
    const t = el("div", null, "ed-marq-t");
    t.append(el("span", band.repeat(3)), el("span", band.repeat(3)));
    m.append(t);
    $(sel)?.after(m);
  }
  // album: chữ trên lưới ảnh
  const al = WEDDING_CONFIG.album || {};
  $("#yt-script").textContent = al.script || "Album";
  $("#yt-label").textContent = al.label || "Love story";
  $("#yt-month").textContent = "Tháng " + pad(month);
  $("#yt-year").textContent = year;
  $("#yt-bride").textContent = couple.bride.name;
  $("#yt-groom").textContent = couple.groom.name;
  $("#yt-count").textContent = images.gallery.length + " khoảnh khắc · chạm vào ảnh để xem";
  // ---- hero (kiểu "Our lovely Moments"): ảnh tràn khung, bong bóng tên, chữ viết tay vàng ----
  const hero = WEDDING_CONFIG.hero || {};
  $("#hx-photo").src = hero.photo || images.heroSlides[0].src;
  const [t1, t2] = [].concat(hero.script || ["Our lovely", "Moments"]);
  $(".ll-title .l1").textContent = t1 || "";
  $(".ll-title .l2").textContent = t2 || "";
  $(".ll-title").ariaLabel = [t1, t2].filter(Boolean).join(" ");
  $("#hx-time").textContent = ev.countdownTime || ev.time || "";
  for (const side of ["groom", "bride"]) {
    const b = hero.bubbles?.[side];
    if (b) Object.assign($(".ll-bubble--" + side).style, { left: b.x + "%", top: b.y + "%" });
  }
  // ---- love letter (kiểu bìa tạp chí): 3 dải ảnh, chữ lớn, chữ ký vàng, lời ngỏ là nội dung chính ----
  const letter = WEDDING_CONFIG.letter || {};
  $("#lt-left").src = letter.left || stories.bride.image;
  $("#lt-right").src = letter.right || stories.groom.image;
  $("#lt-center").src = letter.center || images.gallery[11] || stories.bride.image;
  $("#lt-center2").src = letter.center2 || images.gallery[13] || stories.groom.image;
  $("#mz-no").textContent = "Thư gửi nhau";
  $("#mz-date").textContent = "Tháng " + String(month).padStart(2, "0") + " · " + year;
  const hearts = $(".ll-hearts");
  [[8, 12], [86, 9], [18, 44], [62, 38], [92, 47], [40, 18], [12, 66], [78, 62], [52, 8], [30, 56], [70, 74], [6, 30]].forEach(([x, y], k) => {
    const i = el("i");
    i.style.cssText = "left:" + x + "%;top:" + y + "%;--s:" + (0.6 + (k % 3) * 0.25);
    hearts.append(i);
  });
  $("#day").append(
    el("span", weekday),
    el("strong", pad(day)),
    el("span", "Tháng " + pad(month)),
    el("small", year),
  );
  $("#lunar").textContent = ev.lunarDate;
  const schedule = [...ev.schedule];
  if (ev.time && !schedule.some((e) => e.time === ev.time))
    schedule.push({ label: "Khai tiệc", time: ev.time });
  for (const v of schedule.sort((a, b) => a.time.localeCompare(b.time))) {
    const p = el("p");
    p.append(el("span", v.label), el("time", v.time));
    $("#schedule").append(p);
  }
  for (const loc of locations) {
    const link = el("a", "Xem bản đồ Google Maps", "btn");
    const fallback =
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(loc.address);
    link.href = /^https:\/\//i.test(loc.mapUrl) ? loc.mapUrl : fallback;
    link.target = "_blank";
    link.rel = "noopener";
    $("#places").append(
      el("strong", loc.label || ev.venue),
      el("p", loc.address),
      link,
    );
  }
  // Wedding Day: poster ngày cưới chữ mảnh xếp dọc trên ảnh
  $("#wd-photo").src = WEDDING_CONFIG.info?.photo || images.gallery[15] || images.countdownMain.src;
  $("#wd-d").textContent = pad(day);
  $("#wd-m").textContent = "Tháng " + pad(month);
  $("#wd-y").textContent = year;
  $("#wd-wk").textContent = [weekday, (ev.lunarDate || "").replace(/[()]/g, "").replace(/^Tức\s*/i, "Âm lịch: ").trim()].filter(Boolean).join(" · ");
  $("#cover").src = images.countdownMain.src;
  $("#month").textContent = "Tháng " + pad(month) + " · " + year;
  const grid = $("#grid");
  for (const s of ["T2", "T3", "T4", "T5", "T6", "T7", "CN"])
    grid.append(el("small", s));
  const lead = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  for (let i = 1 - lead; i <= new Date(year, month, 0).getDate(); i++)
    grid.append(el("span", i > 0 ? i : "", i === day ? "heart" : ""));
  $("#when").textContent = [stamp, time, ev.venue].join(" · ");
  $("#note").textContent = WEDDING_CONFIG.note;
  const nums = ["Ngày", "Giờ", "Phút", "Giây"].map((label) => {
    const box = el("div"),
      b = el("b");
    box.append(b, el("span", label));
    $("#clock").append(box);
    return b;
  });
  function tick() {
    const t = Math.max(0, Math.floor((target - Date.now()) / 1000));
    [t / 86400, (t / 3600) % 24, (t / 60) % 60, t % 60].forEach((v, i) => {
      const s = pad(Math.floor(v));
      if (nums[i].textContent !== s) {
        nums[i].textContent = s;
        if (!reduced)
          nums[i].animate(
            [
              { transform: "translateY(-10%)", opacity: 0.4 },
              { transform: "none", opacity: 1 },
            ],
            250,
          );
      }
    });
    if (t) setTimeout(tick, 1000);
    else
      $("#note").textContent =
        "Cảm ơn bạn đã cùng chúng mình đi qua ngày trọng đại.";
  }
  tick();
  const fmt = (d) =>
    new Date(d).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  $("#save").href =
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: "Đám cưới " + names,
      dates: fmt(target) + "/" + fmt(+target + 14400000),
      location: locations[0]?.address || ev.venue,
    });
    buildTickets(gift, couple, stamp, stories);
  const modal = $("dialog"),
    msg = $("#message");
  $("#close").onclick = () => modal.close();
  const form = $("form"),
    demo = !rsvp?.endpoint;
  if (demo) {
    $("#status").textContent =
      "Bản xem thử · Phản hồi chưa được gửi đến cô dâu chú rể.";
    form.querySelector("button").textContent = "Thử gửi lời chúc";
  }
  form.elements.attend.onchange = () => {
    const no = form.elements.attend.value === "no";
    $(".row").hidden = no;
    form.elements.guests.disabled = no;
    form.elements.side.disabled = no;
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (data.website || !data.name.trim()) return;
    data.attend = data.attend === "yes" ? "Tham dự" : "Không tham dự";
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      if (!demo) {
        const response = await fetch(rsvp.endpoint, {
          method: "POST",
          body: new URLSearchParams(data),
        });
        if (!response.ok) throw Error();
      }
      msg.replaceChildren(
        el("p", "Cảm ơn " + data.name.trim() + "!"),
        el(
          "p",
          demo
            ? "Đây là bản thử. Phản hồi chưa được gửi."
            : "Chúng mình đã nhận được lời nhắn của bạn.",
        ),
      );
      modal.showModal();
      if (data.message.trim())
        window.inviteWishWall?.add({ name: data.name, message: data.message });
      if (!demo) {
        form.reset();
        form.elements.attend.onchange();
        $("#status").textContent = "";
      }
    } catch {
      $("#status").textContent =
        "Chưa xác nhận được phản hồi. Vui lòng liên hệ cô dâu chú rể.";
    } finally {
      button.disabled = false;
    }
  };
}
function localData() {
  return new Promise((resolve, reject) => {
    const s = el("script");
    s.src = "assets/data/local.js";
    s.onload = () => resolve(window.localWedding);
    s.onerror = reject;
    document.head.append(s);
  });
}
window.invitationReady = start().catch((err) => {
  console.error(err);
  $(".guest").textContent =
    "Không đọc được dữ liệu thiệp. Vui lòng kiểm tra wedding.json.";
});

// The flight layer follows the invitation, independent of scroll position.
/* hoạ tiết kiểu bộ thiệp giấy: góc lụa đỏ / cành baby khô + bướm giấy bế dán trên các tấm thiệp */
function decorate() {
  const corner = (sel, kind) => {
    const host = $(sel);
    if (!host) return;
    host.classList.add("has-deco");
    host.append(el("i", null, "deco deco--" + kind));
  };
  corner("#info", "flower-bl");
  corner("#countdown", "flower-tr");
  corner("#rsvp", "drape-br");
  corner("#wishes", "flower-bl");
  const sticker = (sel, cls) => {
    const host = $(sel);
    if (host) host.append(el("i", null, "sticker " + cls));
  };
  sticker("#info .paper", "st-a");
  sticker("#countdown .calendar", "st-b");
  sticker("#rsvp form", "st-c");
  sticker("#gift .tk-list", "st-d");
}

function startButterflies() {
  const layer = el("div", null, "butterflies");
  layer.setAttribute("aria-hidden", "true");
  for (const [side, size, duration, offset, beat] of [
    ["left", 46, 14, -3, 0.48],
    ["right", 36, 17, -10, 0.39],
    ["left", 27, 19, -14, 0.34],
    ["right", 25, 13, -1, 0.42],
  ]) {
    const path = el("div", null, "flight " + side);
    const butterfly = el("i", null, "butterfly");
    path.style.setProperty("--span", size + "px");
    path.style.setProperty("--trip", duration + "s");
    path.style.setProperty("--phase", offset + "s");
    path.style.setProperty("--beat", beat + "s");
    butterfly.append(el("i", null, "wing"), el("i", null, "wing"));
    path.append(butterfly);
    layer.append(path);
  }
  document.body.append(layer);
  const pause = () =>
    layer.classList.toggle(
      "resting",
      document.hidden ||
        Boolean(document.querySelector("dialog[open], form:focus-within")),
    );
  for (const event of ["visibilitychange", "focusin", "focusout", "close"])
    document.addEventListener(event, () => requestAnimationFrame(pause), true);
  pause();
}

/* Mừng cưới: hai thẻ ảnh chân dung (chú rể / cô dâu) — chạm thì thẻ lật 3D, mặt sau là mã QR + số tài khoản */
function buildTickets(gift, couple, stamp, stories) {
  const list = $("#tk-list");
  if (!list) return;
  const sides = ["groom", "bride"].filter((s) => gift?.[s] && (gift[s].accountNumber || gift[s].qr));
  const word = { groom: "Chú rể", bride: "Cô dâu" };
  list.replaceChildren();
  for (const side of sides) {
    const x = gift[side], name = couple[side]?.name || "";
    const card = el("div", null, "gc gc--" + side);
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", "false");
    card.setAttribute("aria-label", "Mừng cưới " + word[side].toLowerCase() + " " + name + " — chạm để xem mã QR");
    const inner = el("div", null, "gc-in");
    const front = el("div", null, "gc-face gc-front");
    const ph = el("img");
    ph.src = stories?.[side]?.image || ""; ph.alt = ""; ph.loading = "lazy";
    front.append(ph, el("small", "Mừng cưới " + word[side].toLowerCase()), el("b", name), el("span", "Chạm để xem QR", "gc-tap"));
    const back = el("div", null, "gc-face gc-back");
    if (x.qr) {
      const q = el("img");
      q.src = x.qr; q.alt = "Mã QR mừng cưới " + word[side].toLowerCase(); q.loading = "lazy"; q.className = "gc-qr";
      back.append(q);
    }
    back.append(el("b", name));
    if (x.bank) back.append(el("small", x.bank));
    if (x.accountNumber) back.append(el("p", x.accountNumber, "gc-acc"));
    if (x.holder) back.append(el("small", x.holder, "gc-holder"));
    if (x.accountNumber) {
      const bt = el("button", "Sao chép STK", "gc-copy");
      bt.type = "button";
      bt.onclick = async (e) => {
        e.stopPropagation();
        try { await navigator.clipboard.writeText(x.accountNumber); bt.textContent = "Đã sao chép"; }
        catch { bt.textContent = "Hãy chọn số để chép"; }
      };
      back.append(bt);
    }
    inner.append(front, back);
    card.append(inner);
    const flip = () => {
      const on = !card.classList.contains("is-flip");
      card.classList.toggle("is-flip", on);
      card.setAttribute("aria-pressed", String(on));
      if (window.gsap && !reduced) gsap.to(inner, { rotationY: on ? 180 : 0, duration: 1.1, ease: "back.out(1.2)" });
      else inner.style.transform = on ? "rotateY(180deg)" : "";
    };
    card.onclick = flip;
    card.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
    list.append(card);
  }
  if (!sides.length) list.append(el("p", "Cảm ơn tấm lòng của bạn!", "ed-lead"));
}

/* Album (kiểu lưới ảnh cắt ghép "Youth"): 7 ô ảnh, mỗi lúc một ô đổi sang ảnh khác trong album
   (mở ra bằng vệt quét); chạm một ô -> xem ảnh lớn toàn màn hình, vuốt để xem tiếp */
function buildAlbum(list) {
  const grid = $("#yt-grid"), view = $("#al-view"), stage = $("#al-stage"), cur = $("#al-cur"), tot = $("#al-tot");
  if (!grid || !list?.length) return;
  document.body.append(view); // lớp xem ảnh lớn nằm trên mọi phần khác
  const N = list.length, gs = window.gsap && !reduced;
  const CELLS = Math.min(7, N);
  const shown = [];
  for (let c = 0; c < CELLS; c++) {
    const f = el("figure", null, "yt-c yt-c--" + "abcdefg"[c]);
    const im = el("img");
    im.alt = "Ảnh cưới " + (c + 1); im.decoding = "async"; im.loading = "lazy"; im.src = list[c];
    f.append(im);
    f.onclick = () => open(shown[c]);
    grid.append(f);
    shown.push(c);
  }
  // lần lượt thay ảnh trong các ô để khách thấy hết album
  let nextPhoto = CELLS % N, visible = false, last = -1;
  function swap() {
    if (N <= CELLS) return;
    let c;
    do c = Math.floor(Math.random() * CELLS); while (c === last);
    last = c;
    const fig = grid.children[c], old = fig.querySelector("img");
    const im = el("img");
    im.alt = old.alt; im.decoding = "async"; im.src = list[nextPhoto];
    shown[c] = nextPhoto;
    nextPhoto = (nextPhoto + 1) % N;
    while (shown.includes(nextPhoto) && N > CELLS) nextPhoto = (nextPhoto + 1) % N;
    const go = () => {
      fig.append(im);
      if (!gs) return old.remove();
      const dir = ["inset(0 0 100% 0)", "inset(0 100% 0 0)", "inset(100% 0 0 0)", "inset(0 0 0 100%)"][c % 4];
      gsap.fromTo(im, { clipPath: dir, scale: 1.18 }, { clipPath: "inset(0 0 0 0)", scale: 1, duration: 1.3, ease: "power3.inOut", onComplete: () => old.remove() });
    };
    im.decode ? im.decode().then(go, go) : go();
  }
  if ("IntersectionObserver" in window)
    new IntersectionObserver((en) => (visible = en[0].isIntersecting), { threshold: 0.3 }).observe(grid);
  if (!reduced) setInterval(() => { if (visible && !document.hidden && view.hidden) swap(); }, 3200);

  // ---- xem ảnh lớn ----
  tot.textContent = pad(N);
  const layers = [el("img"), el("img")];
  layers.forEach((im) => { im.alt = ""; im.decoding = "async"; stage.append(im); });
  let i = 0, front = 0, busy = false;
  function open(k) {
    i = k; front = 0;
    layers[0].src = list[k]; layers[0].classList.add("on"); layers[1].classList.remove("on");
    cur.textContent = pad(k + 1);
    view.hidden = false;
    document.body.classList.add("al-open");
    if (gs) gsap.fromTo(view, { clipPath: "inset(50% 0 50% 0)" }, { clipPath: "inset(0% 0 0% 0)", duration: 0.8, ease: "power3.inOut" });
    stage.focus({ preventScroll: true });
  }
  function close() {
    const end = () => { view.hidden = true; document.body.classList.remove("al-open"); };
    gs ? gsap.to(view, { clipPath: "inset(50% 0 50% 0)", duration: 0.6, ease: "power3.inOut", onComplete: end }) : end();
  }
  function go(dir) {
    if (busy) return;
    const k = (i + dir + N) % N, next = layers[1 - front], prev = layers[front];
    busy = true;
    next.src = list[k];
    const done = () => { front = 1 - front; i = k; busy = false; };
    if (!gs) { next.classList.add("on"); prev.classList.remove("on"); cur.textContent = pad(k + 1); return done(); }
    next.classList.add("on");
    gsap.set(next, { zIndex: 2 }); gsap.set(prev, { zIndex: 1 });
    gsap.timeline({ onComplete: () => { prev.classList.remove("on"); done(); } })
      .fromTo(next, { clipPath: "inset(0% 50% 0% 50%)", scale: 1.14 }, { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.1, ease: "power3.inOut" }, 0)
      .to(cur, { yPercent: -60 * dir, opacity: 0, duration: 0.35, ease: "power2.in" }, 0.1)
      .add(() => (cur.textContent = pad(k + 1)))
      .fromTo(cur, { yPercent: 60 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.55, ease: "power3.out" });
  }
  $(".al-nav--p").onclick = () => go(-1);
  $(".al-nav--n").onclick = () => go(1);
  $(".al-close").onclick = close;
  let x0 = null;
  stage.addEventListener("pointerdown", (e) => (x0 = e.clientX));
  stage.addEventListener("pointerup", (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 30) go(dx < 0 ? 1 : -1);
    else go(e.clientX < innerWidth / 2 ? -1 : 1);
  });
  view.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "Escape") close();
  });
}
