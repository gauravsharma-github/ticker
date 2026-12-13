(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // js/api/storage.js
  var memory, StorageFullError, storage;
  var init_storage = __esm({
    "js/api/storage.js"() {
      memory = /* @__PURE__ */ new Map();
      StorageFullError = class extends Error {
        constructor() {
          super("Local storage is full");
          this.name = "StorageFullError";
        }
      };
      storage = {
        get(key) {
          try {
            const raw = localStorage.getItem(key);
            if (raw != null) return JSON.parse(raw);
          } catch {
          }
          return memory.has(key) ? JSON.parse(memory.get(key)) : null;
        },
        set(key, value) {
          const raw = JSON.stringify(value);
          memory.set(key, raw);
          try {
            localStorage.setItem(key, raw);
          } catch (e) {
            if (e && (e.name === "QuotaExceededError" || e.code === 22)) throw new StorageFullError();
          }
        },
        remove(key) {
          memory.delete(key);
          try {
            localStorage.removeItem(key);
          } catch {
          }
        }
      };
    }
  });

  // js/core/dates.js
  function ordinal(n) {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function weekStartOf(k, weekStart2 = 1) {
    const diff = (dow(k) - weekStart2 + 7) % 7;
    return addDays(k, -diff);
  }
  function* eachDay(from, to) {
    for (let k = from; k <= to; k = addDays(k, 1)) yield k;
  }
  function headerParts(k, today2 = todayKey()) {
    const d = fromKey(k);
    const rest = `${ordinal(d.getDate())} ${MON[d.getMonth()]}`;
    if (k === today2) return { lead: "Today,", rest };
    if (k === addDays(today2, -1)) return { lead: "Yesterday,", rest };
    if (k === addDays(today2, 1)) return { lead: "Tomorrow,", rest };
    return { lead: `${DOW[d.getDay()]},`, rest };
  }
  function timeAgo(iso) {
    if (!iso) return "Never";
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1e3);
    if (s < 60) return "Just now";
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    return fmtMedium(toKey(new Date(iso)));
  }
  function fmtTime(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    const ap = h >= 12 ? "PM" : "AM";
    return `${(h + 11) % 12 + 1}:${pad(m)} ${ap}`;
  }
  var DOW, DOW_1, MON, MONTH, pad, toKey, fromKey, todayKey, addDays, addMonths, diffDays, dow, dayNum, monthKey, yearOf, weekdayOrder, fmtShort, fmtMedium, fmtLong, monthLabel;
  var init_dates = __esm({
    "js/core/dates.js"() {
      DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      DOW_1 = ["S", "M", "T", "W", "T", "F", "S"];
      MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      pad = (n) => String(n).padStart(2, "0");
      toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      fromKey = (k) => {
        const [y, m, d] = k.split("-").map(Number);
        return new Date(y, m - 1, d);
      };
      todayKey = () => toKey(/* @__PURE__ */ new Date());
      addDays = (k, n) => {
        const d = fromKey(k);
        d.setDate(d.getDate() + n);
        return toKey(d);
      };
      addMonths = (k, n) => {
        const d = fromKey(k);
        d.setDate(1);
        d.setMonth(d.getMonth() + n);
        return toKey(d);
      };
      diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 864e5);
      dow = (k) => fromKey(k).getDay();
      dayNum = (k) => Number(k.slice(8, 10));
      monthKey = (k) => k.slice(0, 7);
      yearOf = (k) => Number(k.slice(0, 4));
      weekdayOrder = (weekStart2 = 1) => Array.from({ length: 7 }, (_, i) => (weekStart2 + i) % 7);
      fmtShort = (k) => {
        const d = fromKey(k);
        return `${d.getDate()} ${MON[d.getMonth()]}`;
      };
      fmtMedium = (k) => {
        const d = fromKey(k);
        return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
      };
      fmtLong = (k) => {
        const d = fromKey(k);
        return `${DOW[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
      };
      monthLabel = (k) => {
        const d = fromKey(k);
        return `${MONTH[d.getMonth()]} ${d.getFullYear()}`;
      };
    }
  });

  // js/core/dom.js
  function fmtNum(n) {
    if (n == null || Number.isNaN(n)) return "0";
    const r = Math.round(n * 100) / 100;
    return r.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  function onColor(hex) {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    const lin = (c) => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    return L > 0.36 ? "#000000" : "#FFFFFF";
  }
  function bindLongPress(root, selector, cb, ms = 480) {
    let timer = null;
    let start = null;
    let target = null;
    const cancel = () => {
      clearTimeout(timer);
      timer = null;
      target = null;
    };
    root.addEventListener("pointerdown", (e) => {
      const el = e.target.closest(selector);
      if (!el || !root.contains(el)) return;
      target = el;
      start = { x: e.clientX, y: e.clientY };
      timer = setTimeout(() => {
        if (!target) return;
        target.dataset.longFired = "1";
        cb(target, e);
        cancel();
      }, ms);
    });
    root.addEventListener("pointermove", (e) => {
      if (timer && start && (Math.abs(e.clientX - start.x) > 8 || Math.abs(e.clientY - start.y) > 8)) cancel();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => root.addEventListener(t, cancel));
    root.addEventListener("contextmenu", (e) => {
      if (e.target.closest(selector)) e.preventDefault();
    });
  }
  function compressImage(file, max = 1080, quality = 0.8) {
    return new Promise((resolve2, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          resolve2(c.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function fileToDataURL(file) {
    return new Promise((resolve2, reject) => {
      const r = new FileReader();
      r.onload = () => resolve2(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }
  function rng(seed) {
    let a = typeof seed === "string" ? [...seed].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) : seed;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var ESC, esc, icon, uid, habitVars;
  var init_dom = __esm({
    "js/core/dom.js"() {
      ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
      icon = (name, cls = "") => `<span class="ic ${cls}" aria-hidden="true">${name}</span>`;
      uid = (prefix = "") => prefix + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
      habitVars = (color) => `--c:${color};--on-c:${onColor(color)}`;
    }
  });

  // js/api/sample-media.js
  function guitarVoiceNote(seconds = 3.2, rate = 8e3) {
    const n = Math.floor(seconds * rate);
    const out = new Float32Array(n);
    const notes = [82.41, 123.47, 164.81, 207.65, 246.94, 329.63];
    notes.forEach((f, i) => {
      const offset = Math.floor(i * 0.045 * rate);
      const len = Math.max(2, Math.round(rate / f));
      const buf = Array.from({ length: len }, () => Math.random() * 2 - 1);
      let p = 0;
      for (let t = offset; t < n; t++) {
        const v = buf[p];
        const nx = (p + 1) % len;
        buf[p] = 0.996 * 0.5 * (v + buf[nx]);
        out[t] += v * 0.22;
        p = nx;
      }
    });
    const bytes = new Uint8Array(44 + n);
    const dv = new DataView(bytes.buffer);
    const w = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF");
    dv.setUint32(4, 36 + n, true);
    w(8, "WAVE");
    w(12, "fmt ");
    dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true);
    dv.setUint16(22, 1, true);
    dv.setUint32(24, rate, true);
    dv.setUint32(28, rate, true);
    dv.setUint16(32, 1, true);
    dv.setUint16(34, 8, true);
    w(36, "data");
    dv.setUint32(40, n, true);
    for (let i = 0; i < n; i++) bytes[44 + i] = Math.max(0, Math.min(255, Math.round(128 + out[i] * 127)));
    let bin = "";
    for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return { src: `data:audio/wav;base64,${btoa(bin)}`, duration: seconds };
  }
  var svg, PHOTOS;
  var init_sample_media = __esm({
    "js/api/sample-media.js"() {
      svg = (body) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${body}</svg>`
      );
      PHOTOS = {
        sunset: svg(`
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d7aa3"/><stop offset=".45" stop-color="#e79f86"/><stop offset=".62" stop-color="#f6c391"/></linearGradient>
      <linearGradient id="wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a98c"/><stop offset=".5" stop-color="#7f7f9e"/><stop offset="1" stop-color="#3e5a6b"/></linearGradient>
      <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff8e0"/><stop offset=".35" stop-color="#ffe2a8"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="600" height="600" fill="url(#sky)"/>
    <circle cx="300" cy="190" r="90" fill="url(#sun)"/><circle cx="300" cy="190" r="16" fill="#fffaf0"/>
    <path d="M0 330 Q40 300 70 318 Q90 290 120 310 Q150 280 185 312 Q215 296 240 315 Q270 300 300 320 Q330 290 365 312 Q400 296 430 316 Q470 285 505 314 Q545 296 600 318 V360 H0Z" fill="#1d2a24"/>
    <rect y="350" width="600" height="250" fill="url(#wat)"/>
    <path d="M0 352 C120 372 220 346 330 372 C430 394 520 360 600 380 V600 H0Z" fill="#2f5a3b" opacity=".9"/>
    <path d="M70 420 C180 400 300 430 420 410 C480 400 540 420 600 412 V470 C500 480 380 455 260 478 C170 494 90 470 0 486 V440Z" fill="#c99a8a" opacity=".85"/>
    <rect x="292" y="420" width="16" height="44" rx="6" fill="#fff3d6" opacity=".9"/>
    <path d="M0 520 C150 500 260 540 400 520 C480 508 540 530 600 520 V600 H0Z" fill="#284c33"/>`),
        mountain: svg(`
    <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86b7e0"/><stop offset="1" stop-color="#dfeaf2"/></linearGradient></defs>
    <rect width="600" height="600" fill="url(#s)"/>
    <circle cx="470" cy="120" r="38" fill="#fff6d8"/>
    <path d="M0 360 L120 210 L200 290 L300 150 L410 300 L480 230 L600 340 V600 H0Z" fill="#7d8ea3"/>
    <path d="M300 150 L340 205 L318 200 L300 220 L282 198 L262 205Z" fill="#fff"/>
    <path d="M0 420 L90 330 L180 400 L290 300 L400 410 L500 340 L600 400 V600 H0Z" fill="#4f6b5a"/>
    <path d="M0 500 C120 450 240 520 360 470 C460 430 540 480 600 460 V600 H0Z" fill="#2e4a38"/>
    <path d="M60 600 L84 520 L108 600Z M140 600 L160 540 L180 600Z M480 600 L506 512 L532 600Z" fill="#1d3326"/>`),
        meadow: svg(`
    <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7d3f0"/><stop offset="1" stop-color="#f3f7e9"/></linearGradient></defs>
    <rect width="600" height="600" fill="url(#s)"/>
    <ellipse cx="160" cy="120" rx="80" ry="22" fill="#fff" opacity=".8"/><ellipse cx="420" cy="90" rx="60" ry="16" fill="#fff" opacity=".7"/>
    <path d="M0 300 C150 260 300 320 450 280 C520 262 570 270 600 278 V600 H0Z" fill="#8fbf5a"/>
    <path d="M0 380 C160 340 320 400 600 350 V600 H0Z" fill="#5f9e3f"/>
    ${Array.from({ length: 70 }, (_, i) => {
          const x = i * 97 % 600;
          const y = 390 + i * 53 % 200;
          const c = ["#f06292", "#ffd54f", "#fff", "#e57373"][i % 4];
          return `<circle cx="${x}" cy="${y}" r="${5 + i % 4}" fill="${c}"/>`;
        }).join("")}`),
        night: svg(`
    <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1026"/><stop offset=".7" stop-color="#2b2f5c"/><stop offset="1" stop-color="#e48a6a"/></linearGradient></defs>
    <rect width="600" height="600" fill="url(#s)"/>
    ${Array.from({ length: 60 }, (_, i) => `<circle cx="${i * 131 % 600}" cy="${i * 71 % 330}" r="${i % 5 === 0 ? 2.2 : 1.2}" fill="#fff" opacity="${0.4 + i % 3 * 0.2}"/>`).join("")}
    <circle cx="430" cy="130" r="34" fill="#f5f0dc"/><circle cx="446" cy="120" r="30" fill="#141a3a"/>
    <path d="M0 470 L80 420 L140 450 L230 380 L330 450 L420 400 L520 460 L600 430 V600 H0Z" fill="#111426"/>`),
        coffee: svg(`
    <rect width="600" height="600" fill="#c8a27c"/>
    <rect y="380" width="600" height="220" fill="#8a5a3b"/>
    <ellipse cx="300" cy="360" rx="190" ry="60" fill="#f2efe9"/>
    <path d="M160 250 H440 L420 380 Q300 420 180 380Z" fill="#fbfaf7"/>
    <ellipse cx="300" cy="250" rx="140" ry="34" fill="#6b3f22"/>
    <path d="M270 246 q30 -20 60 0 q-30 16 -60 0Z" fill="#e9d2b4"/>
    <path d="M440 280 q60 0 50 50 q-8 40 -62 40" fill="none" stroke="#fbfaf7" stroke-width="18"/>`)
      };
    }
  });

  // js/config.js
  var APP, FEATURES, PLANS, PALETTE, ACCENTS, LANGUAGES, HOME_VIEWS, HABIT_TYPES;
  var init_config = __esm({
    "js/config.js"() {
      APP = {
        name: "TickOff",
        tagline: "Habit Tracker & Journal",
        version: "1.3.0 (web UI)",
        // Fill these in once you have them; Settings > About links open them.
        links: { privacy: "", terms: "" }
      };
      FEATURES = {
        media: false
      };
      PLANS = [
        { id: "yearly", title: "1 Year", price: "$3.99", sub: "Billed yearly", badge: "Best value" },
        { id: "monthly", title: "1 Month", price: "$0.99", sub: "Billed monthly" },
        { id: "lifetime", title: "Lifetime", price: "$6.99", sub: "Pay once, keep forever" }
      ];
      PALETTE = [
        "#FFDB0D",
        "#FA4D56",
        "#00A878",
        "#F2A03D",
        "#4AB3D4",
        "#F07434",
        "#E0646F",
        "#B45CF0",
        "#3FB59B",
        "#4A8CC2",
        "#6CB86A",
        "#F06292",
        "#8D7CF0",
        "#C0CA33",
        "#FF8A65",
        "#90A4AE",
        "#26C6DA",
        "#FFB300"
      ];
      ACCENTS = ["#FFDB0D", "#00A878", "#4AB3D4", "#B45CF0", "#FA4D56", "#F2A03D", "#F06292", "#8D7CF0", "#6CB86A", "#FFFFFF"];
      LANGUAGES = [
        ["en", "English"],
        ["fr", "Fran\xE7ais"],
        ["de", "Deutsch"],
        ["hi", "\u0939\u093F\u0928\u094D\u0926\u0940"],
        ["id", "Bahasa Indonesia"],
        ["it", "Italiano"],
        ["ja", "\u65E5\u672C\u8A9E"],
        ["ko", "\uD55C\uAD6D\uC5B4"],
        ["pl", "Polski"],
        ["pt", "Portugu\xEAs"],
        ["ro", "Rom\xE2n\u0103"],
        ["ru", "\u0420\u0443\u0441\u0441\u043A\u0438\u0439"],
        ["zh", "\u7B80\u4F53\u4E2D\u6587"],
        ["es", "Espa\xF1ol"],
        ["tr", "T\xFCrk\xE7e"],
        ["uk", "\u0423\u043A\u0440\u0430\u0457\u043D\u0441\u044C\u043A\u0430"]
      ];
      HOME_VIEWS = [
        { id: "streak", label: "Streak view", icon: "view_agenda", sub: "Cards with a streak grid for every habit" },
        { id: "list", label: "List view", icon: "view_list", sub: "Compact grid of habits and days" },
        { id: "agenda", label: "Agenda view", icon: "checklist", sub: "What's due today, with filters" }
      ];
      HABIT_TYPES = [
        { id: "yesno", label: "Yes / No", icon: "check_circle", sub: "Mark it done each day" },
        { id: "count", label: "Count", icon: "add_circle", sub: "Tap to count up to a goal" },
        { id: "measure", label: "Measure", icon: "straighten", sub: "Log an amount, like steps" },
        { id: "quit", label: "Quit", icon: "block", sub: "Track days without it" }
      ];
    }
  });

  // js/api/seed.js
  function emptyDb() {
    return {
      schema: 1,
      habits: [],
      logs: {},
      checks: {},
      entries: [],
      categories: [],
      settings: { ...DEFAULT_SETTINGS },
      achievements: {}
    };
  }
  function buildSeed() {
    const db3 = emptyDb();
    const today2 = todayKey();
    const rand = rng(20261115);
    db3.categories = CATS.map((c) => ({ ...c }));
    HABITS.forEach((spec, order) => {
      const startDate = addDays(today2, -spec.start);
      const habit = {
        id: spec.id,
        name: spec.name,
        description: spec.description || "",
        icon: spec.icon,
        color: spec.color,
        type: spec.type,
        target: spec.target || 1,
        unit: spec.unit || "",
        frequency: spec.frequency,
        startDate,
        reminders: spec.reminders || [],
        categoryId: spec.categoryId || null,
        checklist: (spec.checklist || []).map((text, i) => ({ id: `${spec.id}-c${i}`, text })),
        archived: false,
        order,
        createdAt: new Date(Date.now() - spec.start * 864e5).toISOString()
      };
      db3.habits.push(habit);
      const logs = db3.logs[habit.id] = {};
      let prev = false;
      for (const k of eachDay(startDate, addDays(today2, -1))) {
        const ago2 = diffDays(k, today2);
        if (spec.type === "quit") {
          if (spec.slips.includes(ago2)) logs[k] = 1;
          continue;
        }
        if (spec.frequency.kind === "weekdays" && !spec.frequency.days.includes(dow(k))) continue;
        let p = spec.p + (prev ? 0.08 : -0.08);
        if (spec.forceRecent && ago2 <= spec.forceRecent) p = 1;
        const done2 = rand() < p;
        prev = done2;
        if (spec.type === "count") logs[k] = done2 ? spec.target : rand() < 0.6 ? 1 + Math.floor(rand() * (spec.target - 1)) : 0;
        else if (spec.type === "measure") logs[k] = done2 ? Math.round(spec.target * (1 + rand() * 0.3)) : rand() < 0.5 ? Math.round(spec.target * (0.2 + rand() * 0.7)) : 0;
        else if (done2) logs[k] = 1;
        if (!logs[k]) delete logs[k];
      }
      if (spec.today) logs[today2] = spec.today;
      if (habit.checklist.length) {
        db3.checks[habit.id] = {};
        Object.keys(logs).forEach((k) => {
          db3.checks[habit.id][k] = habit.checklist.map((c) => c.id);
        });
      }
    });
    const media2 = FEATURES.media;
    const voice = media2 ? guitarVoiceNote() : null;
    const E = (id3, habitId, ago2, data, plain = {}) => ({
      id: id3,
      habitId,
      date: addDays(today2, -ago2),
      title: "",
      text: "",
      photos: [],
      audio: null,
      createdAt: new Date(Date.now() - ago2 * 864e5).toISOString(),
      ...media2 ? data : { ...data, photos: [], audio: null, ...plain }
    });
    db3.entries = [
      E("e1", "h-rise", 1, { photos: [PHOTOS.sunset] }, { title: "Sunrise from the balcony", text: "Up at 5:50 without snoozing. Worth it for that sky." }),
      E("e2", "h-skin", 2, { title: "Morning routine updated", text: "1. Gentle cleanser\n2. Vitamin C serum\n3. SPF 50 before stepping out\n\nSkin feels calmer after two weeks of this." }),
      E("e3", "h-gym", 4, { title: "New best on squats", text: "Hit 80 kg for 5 clean reps. Taking rest days seriously is paying off." }),
      E("e4", "h-med", 6, { text: "Ten minutes before bed. Mind was racing at first, settled down after the body scan." }),
      E("e5", "h-walk", 9, { title: "Weekend trail", text: "14,200 steps along the ridge. Legs are done.", photos: [PHOTOS.mountain, PHOTOS.meadow] }),
      E("e6", "h-guitar", 12, { title: "F barre chord, finally", text: "Recorded the progression so I can compare in a month.", audio: voice }, { text: "Clean F barre chord three times in a row. Next: the switch to C without looking." }),
      E("e7", "h-smoke", 11, { title: "Starting over", text: "Slipped at the party. Threw the pack away the next morning. Counting from today." }),
      E("e8", "h-write", 20, { title: "Morning pages", text: "Three pages before coffee. Most of it is noise, but one idea for the short story came out of it.", photos: [PHOTOS.coffee] }),
      E("e9", "h-rise", 34, { title: "Before sunrise", photos: [PHOTOS.night] }, { text: "Stars still out when I left for the walk. The quiet hour is the best part of the day." }),
      E("e10", "h-skin", 41, { text: "Switched to a fragrance-free moisturizer. No more redness around the nose." })
    ];
    return db3;
  }
  var DEFAULT_SETTINGS, CATS, HABITS;
  var init_seed = __esm({
    "js/api/seed.js"() {
      init_dates();
      init_dom();
      init_sample_media();
      init_config();
      DEFAULT_SETTINGS = {
        theme: "dark",
        // 'system' | 'dark' | 'light'
        accent: "#FFDB0D",
        // app theme color
        homeView: "streak",
        // 'streak' | 'list' | 'agenda'
        weekStart: 1,
        // 0 Sun, 1 Mon, 6 Sat
        language: "en",
        hideStreaksInTimeline: false,
        confetti: true,
        achievementSound: true,
        reminders: true,
        lock: { enabled: false, pin: null },
        // kept on each device, never sent to a backend
        premium: false,
        plan: null
      };
      CATS = [
        { id: "cat-health", name: "Health", color: "#FFDB0D" },
        { id: "cat-social", name: "Social", color: "#6CB86A" },
        { id: "cat-mind", name: "Mind", color: "#FA4D56" },
        { id: "cat-growth", name: "Growth", color: "#E0646F" }
      ];
      HABITS = [
        { id: "h-gym", name: "Go To Gym", icon: "fitness_center", color: "#FFDB0D", type: "yesno", frequency: { kind: "perWeek", times: 4 }, start: 170, p: 0.52, categoryId: "cat-health", reminders: ["18:30"], description: "Strength training: push, pull, legs. Four sessions a week is the target.", today: 1 },
        { id: "h-skin", name: "Do Skincare", icon: "palette", color: "#FA4D56", type: "yesno", frequency: { kind: "daily" }, start: 160, p: 0.66, categoryId: "cat-health", checklist: ["Cleanser", "Vitamin C serum", "Moisturizer", "Sunscreen"], forceRecent: 15, today: 1 },
        { id: "h-rise", name: "Early Rise", icon: "light_mode", color: "#00A878", type: "yesno", frequency: { kind: "daily" }, start: 150, p: 0.48, categoryId: "cat-mind", reminders: ["06:00"], forceRecent: 2, today: 1, description: "Out of bed by 6:00, phone stays in the other room." },
        { id: "h-walk", name: "Walk 10k Steps Daily", icon: "directions_walk", color: "#3FB59B", type: "measure", target: 1e4, unit: "Steps", frequency: { kind: "daily" }, start: 130, p: 0.45, categoryId: "cat-health", today: 8e3 },
        { id: "h-smoke", name: "Quit Smoking", icon: "smoke_free", color: "#90A4AE", type: "quit", frequency: { kind: "daily" }, start: 95, slips: [94, 80, 61, 40, 11], categoryId: "cat-health", today: 0 },
        { id: "h-water", name: "Drink 8 Glasses Of Water", icon: "water_drop", color: "#E0646F", type: "count", target: 8, unit: "Glasses", frequency: { kind: "daily" }, start: 140, p: 0.5, categoryId: "cat-health", today: 4 },
        { id: "h-guitar", name: "Learn Guitar", icon: "music_note", color: "#F2A03D", type: "yesno", frequency: { kind: "weekdays", days: [1, 3, 5] }, start: 110, p: 0.72, categoryId: "cat-growth", today: 0 },
        { id: "h-write", name: "Write Daily", icon: "school", color: "#F07434", type: "measure", target: 500, unit: "Words", frequency: { kind: "daily" }, start: 85, p: 0.45, categoryId: "cat-growth", today: 0 },
        { id: "h-med", name: "Meditate", icon: "self_improvement", color: "#B45CF0", type: "yesno", frequency: { kind: "daily" }, start: 120, p: 0.5, categoryId: "cat-mind", reminders: ["21:30"], today: 0 },
        { id: "h-family", name: "Call Family", icon: "call", color: "#4AB3D4", type: "yesno", frequency: { kind: "perWeek", times: 2 }, start: 125, p: 0.3, categoryId: "cat-social", today: 0 }
      ];
    }
  });

  // js/api/ops.js
  function apply(db3, op) {
    var _a, _b, _c, _d;
    if (!op || typeof op !== "object") return db3;
    switch (op.op) {
      case "put": {
        const list2 = db3[op.coll];
        if (!list2 || !op.item || !op.item.id) break;
        const i = list2.findIndex((x) => x.id === op.item.id);
        if (i >= 0) list2[i] = clone(op.item);
        else list2.push(clone(op.item));
        break;
      }
      case "patch": {
        const x = db3[op.coll] && db3[op.coll].find((y) => y.id === op.id);
        if (x && isObj(op.patch)) Object.assign(x, clone(op.patch), { id: op.id });
        break;
      }
      case "patchMany": {
        const list2 = db3[op.coll];
        if (!list2 || !Array.isArray(op.patches)) break;
        op.patches.forEach((p) => {
          const x = p && list2.find((y) => y.id === p.id);
          if (x) Object.assign(x, clone(p));
        });
        break;
      }
      case "remove": {
        if (!db3[op.coll] || !Array.isArray(op.ids)) break;
        const ids = new Set(op.ids);
        db3[op.coll] = db3[op.coll].filter((x) => !ids.has(x.id));
        if (op.coll === "habits") {
          ids.forEach((id3) => {
            delete db3.logs[id3];
            delete db3.checks[id3];
          });
          db3.entries = db3.entries.filter((e) => !ids.has(e.habitId));
        }
        if (op.coll === "categories") db3.habits.forEach((h) => {
          if (ids.has(h.categoryId)) h.categoryId = null;
        });
        break;
      }
      case "log": {
        if (!op.habitId || !op.date) break;
        const v = Number(op.value) || 0;
        const logs = (_a = db3.logs)[_b = op.habitId] || (_a[_b] = {});
        if (v) logs[op.date] = v;
        else delete logs[op.date];
        if (!Object.keys(logs).length) delete db3.logs[op.habitId];
        break;
      }
      case "check": {
        if (!op.habitId || !op.date) break;
        const items = Array.isArray(op.items) ? op.items.map(String) : [];
        const c = (_c = db3.checks)[_d = op.habitId] || (_c[_d] = {});
        if (items.length) c[op.date] = items;
        else delete c[op.date];
        if (!Object.keys(c).length) delete db3.checks[op.habitId];
        break;
      }
      case "settings":
        if (isObj(op.patch)) db3.settings = { ...db3.settings, ...clone(op.patch) };
        break;
      case "achievements":
        if (isObj(op.map)) db3.achievements = { ...db3.achievements, ...op.map };
        break;
      default:
        break;
    }
    return db3;
  }
  function normHabit(h, i) {
    return {
      description: "",
      icon: "check_circle",
      color: "#FFDB0D",
      type: "yesno",
      target: 1,
      unit: "",
      frequency: { kind: "daily" },
      startDate: todayKey(),
      reminders: [],
      categoryId: null,
      checklist: [],
      archived: false,
      order: i,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      ...h,
      name: String(h.name || "Habit")
    };
  }
  function normEntry(e) {
    const out = { habitId: null, date: todayKey(), title: "", text: "", photos: [], audio: null, createdAt: (/* @__PURE__ */ new Date()).toISOString(), ...e };
    if (!FEATURES.media) {
      out.photos = [];
      out.audio = null;
    }
    if (!Array.isArray(out.photos)) out.photos = [];
    return out;
  }
  function nested(o, fix) {
    const out = {};
    if (!isObj(o)) return out;
    Object.keys(o).forEach((id3) => {
      if (!isObj(o[id3])) return;
      const days = {};
      Object.keys(o[id3]).forEach((k) => {
        const v = fix(o[id3][k]);
        if (v !== null) days[k] = v;
      });
      if (Object.keys(days).length) out[id3] = days;
    });
    return out;
  }
  function normalize(d) {
    const src = isObj(d) ? d : {};
    const settings = isObj(src.settings) ? { ...src.settings } : {};
    return {
      schema: 1,
      habits: (Array.isArray(src.habits) ? src.habits : []).filter((h) => h && h.id).map(normHabit),
      logs: nested(src.logs, (v) => Number(v) ? Number(v) : null),
      checks: nested(src.checks, (v) => Array.isArray(v) && v.length ? v.map(String) : null),
      entries: (Array.isArray(src.entries) ? src.entries : []).filter((e) => e && e.id).map(normEntry),
      categories: (Array.isArray(src.categories) ? src.categories : []).filter((c) => c && c.id).map((c) => ({ name: "", color: "#FFDB0D", ...c })),
      settings,
      achievements: isObj(src.achievements) ? { ...src.achievements } : {}
    };
  }
  var clone, isObj, withDefaults;
  var init_ops = __esm({
    "js/api/ops.js"() {
      init_seed();
      init_config();
      init_dates();
      clone = (o) => o === void 0 ? void 0 : JSON.parse(JSON.stringify(o));
      isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
      withDefaults = (settings) => ({ ...DEFAULT_SETTINGS, ...settings });
    }
  });

  // js/api/local-backend.js
  var local_backend_exports = {};
  __export(local_backend_exports, {
    id: () => id,
    loadAll: () => loadAll,
    replaceAll: () => replaceAll,
    snapshot: () => snapshot,
    write: () => write
  });
  function ensure() {
    if (db) return db;
    const saved = storage.get(DB_KEY);
    db = saved ? normalize(saved) : normalize(buildSeed());
    save();
    return db;
  }
  function save() {
    storage.set(DB_KEY, db);
  }
  async function loadAll() {
    return clone(ensure());
  }
  function write(op) {
    apply(ensure(), op);
    save();
  }
  function snapshot() {
    return clone(ensure());
  }
  async function replaceAll(data) {
    db = normalize(data);
    save();
    return clone(db);
  }
  var DB_KEY, db, id;
  var init_local_backend = __esm({
    "js/api/local-backend.js"() {
      init_storage();
      init_seed();
      init_ops();
      DB_KEY = "tickoff.db.v1";
      db = null;
      id = "local";
    }
  });

  // js/api/sheets-backend.js
  var sheets_backend_exports = {};
  __export(sheets_backend_exports, {
    SyncError: () => SyncError,
    conn: () => conn,
    flush: () => flush,
    getStatus: () => getStatus,
    id: () => id2,
    loadAll: () => loadAll2,
    onRemote: () => onRemote,
    onStatus: () => onStatus,
    pending: () => pending,
    ping: () => ping,
    refresh: () => refresh,
    replaceAll: () => replaceAll2,
    reset: () => reset,
    sendReplaceAll: () => sendReplaceAll,
    setConn: () => setConn,
    sheetUrl: () => sheetUrl,
    snapshot: () => snapshot2,
    write: () => write2
  });
  function setConn(c) {
    if (c) storage.set(K.conn, c);
    else storage.remove(K.conn);
  }
  function setStatus(patch) {
    status = { ...status, ...patch, pending: queue.length };
    statusFns.forEach((fn) => {
      try {
        fn({ ...status });
      } catch (e) {
        console.error(e);
      }
    });
  }
  async function call(body, c = conn(), timeout = 3e4) {
    if (!c || !c.url || !c.token) throw new SyncError("Not connected to a Google Sheet", "auth");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    let res;
    try {
      res = await fetch(c.url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...body, token: c.token }),
        redirect: "follow",
        cache: "no-store",
        signal: ctrl.signal
      });
    } catch (e) {
      const msg = navigator.onLine === false ? "You're offline" : e.name === "AbortError" ? "Your Google Sheet took too long to answer" : "Couldn't reach your Google Sheet. Check the web app URL and that it is deployed with access set to \u201CAnyone\u201D.";
      throw new SyncError(msg, "network");
    } finally {
      clearTimeout(timer);
    }
    let j;
    try {
      j = JSON.parse(await res.text());
    } catch {
      throw new SyncError("That URL didn't answer like the TickOff backend. Use the /exec URL from Deploy \u203A Manage deployments.", "format");
    }
    if (!j || !j.ok) throw new SyncError(j && j.error || "Your Google Sheet returned an error", j && j.code === "auth" ? "auth" : "server");
    return j;
  }
  function scheduleFlush() {
    clearTimeout(flushTimer);
    flushTimer = setTimeout(() => flush().catch(() => {
    }), FLUSH_DELAY);
  }
  function scheduleRetry(kind) {
    clearTimeout(retryTimer);
    const wait2 = kind === "auth" || kind === "format" ? RETRY[RETRY.length - 1] : RETRY[Math.min(retryN, RETRY.length - 1)];
    retryN++;
    retryTimer = setTimeout(() => {
      if (conn()) flush().catch(() => {
      });
    }, wait2);
  }
  function flush() {
    if (flushing) return flushing;
    clearTimeout(flushTimer);
    if (!queue.length || !conn()) return Promise.resolve();
    flushing = (async () => {
      try {
        while (queue.length) {
          setStatus({ state: "syncing" });
          const batch = queue.slice(0, BATCH);
          const j = await call({ op: "apply", ops: batch });
          queue.splice(0, batch.length);
          saveQueue();
          if (pullLog) pullLog.push(...batch);
          if (j.skipped && j.skipped.length) console.warn("[TickOff] The sheet skipped some changes:", j.skipped);
        }
        retryN = 0;
        clearTimeout(retryTimer);
        meta.lastSync = Date.now();
        saveMeta();
        setStatus({ state: "synced", error: null, lastSync: meta.lastSync });
      } catch (e) {
        setStatus({ state: e.kind === "network" ? "offline" : "error", error: e.message });
        scheduleRetry(e.kind);
        throw e;
      } finally {
        flushing = null;
      }
    })();
    return flushing;
  }
  function refresh({ initial = false } = {}) {
    if (refreshing) return refreshing;
    refreshing = (async () => {
      setStatus({ state: "syncing", error: null });
      try {
        await flush();
        pullLog = [];
        const j = await call({ op: "bootstrap" });
        const fresh = normalize(j.data);
        [...pullLog, ...queue].forEach((op) => apply(fresh, op));
        const changed = !db2 || JSON.stringify(fresh) !== JSON.stringify(db2);
        db2 = fresh;
        saveCache();
        meta.lastSync = Date.now();
        meta.lastPull = meta.lastSync;
        if (j.sheetUrl) meta.sheetUrl = j.sheetUrl;
        saveMeta();
        setStatus({ state: queue.length ? "pending" : "synced", error: null, lastSync: meta.lastSync });
        if (queue.length) scheduleFlush();
        if (!initial && changed && remoteFn) remoteFn(clone(db2));
        return clone(db2);
      } catch (e) {
        setStatus({ state: e.kind === "network" ? "offline" : "error", error: e.message });
        if (queue.length) scheduleRetry(e.kind);
        throw e;
      } finally {
        pullLog = null;
        refreshing = null;
      }
    })();
    return refreshing;
  }
  async function loadAll2() {
    const cached = storage.get(K.cache);
    if (cached) {
      db2 = normalize(cached);
      setStatus({ state: queue.length ? "pending" : "synced", lastSync: meta.lastSync || null });
      setTimeout(() => refresh().catch(() => {
      }), 250);
      return clone(db2);
    }
    try {
      return await refresh({ initial: true });
    } catch (e) {
      db2 = normalize({});
      setTimeout(() => refresh().catch(() => {
      }), 5e3);
      return clone(db2);
    }
  }
  function write2(op) {
    if (!db2) db2 = normalize(storage.get(K.cache) || {});
    apply(db2, op);
    saveCache();
    queue.push(op);
    saveQueue();
    setStatus({ state: status.state === "syncing" ? "syncing" : "pending" });
    scheduleFlush();
  }
  function snapshot2() {
    return clone(db2 || normalize(storage.get(K.cache) || {}));
  }
  async function replaceAll2(data) {
    const d = normalize(data);
    await call({ op: "replaceAll", data: d }, conn(), 12e4);
    db2 = d;
    queue = [];
    saveQueue();
    saveCache();
    meta.lastSync = Date.now();
    meta.lastPull = meta.lastSync;
    saveMeta();
    setStatus({ state: "synced", error: null, lastSync: meta.lastSync });
    return clone(db2);
  }
  function onStatus(fn) {
    statusFns.add(fn);
    return () => statusFns.delete(fn);
  }
  function onRemote(fn) {
    remoteFn = fn;
  }
  function reset() {
    clearTimeout(flushTimer);
    clearTimeout(retryTimer);
    retryN = 0;
    db2 = null;
    queue = [];
    saveQueue();
    storage.remove(K.cache);
    meta = {};
    saveMeta();
    setStatus({ state: "idle", error: null, lastSync: null });
  }
  var K, BATCH, FLUSH_DELAY, POLL_EVERY, RETRY, db2, queue, meta, status, statusFns, remoteFn, flushTimer, retryTimer, retryN, flushing, refreshing, pullLog, id2, SyncError, conn, saveQueue, saveMeta, saveCache, stale, ping, sendReplaceAll, getStatus, sheetUrl, pending;
  var init_sheets_backend = __esm({
    "js/api/sheets-backend.js"() {
      init_storage();
      init_ops();
      K = { conn: "tickoff.sheets.conn", cache: "tickoff.sheets.cache", queue: "tickoff.sheets.queue", meta: "tickoff.sheets.meta" };
      BATCH = 200;
      FLUSH_DELAY = 700;
      POLL_EVERY = 5 * 6e4;
      RETRY = [2e3, 5e3, 15e3, 3e4, 6e4];
      db2 = null;
      queue = storage.get(K.queue) || [];
      meta = storage.get(K.meta) || {};
      status = { state: "idle", error: null, lastSync: meta.lastSync || null, pending: queue.length };
      statusFns = /* @__PURE__ */ new Set();
      remoteFn = null;
      flushTimer = 0;
      retryTimer = 0;
      retryN = 0;
      flushing = null;
      refreshing = null;
      pullLog = null;
      id2 = "sheets";
      SyncError = class extends Error {
        constructor(message, kind) {
          super(message);
          this.name = "SyncError";
          this.kind = kind;
        }
        // network | auth | server | format
      };
      conn = () => storage.get(K.conn);
      saveQueue = () => storage.set(K.queue, queue);
      saveMeta = () => storage.set(K.meta, meta);
      saveCache = () => storage.set(K.cache, db2);
      stale = (ms) => Date.now() - (meta.lastPull || 0) > ms;
      if (typeof window !== "undefined") {
        window.addEventListener("online", () => {
          if (conn()) refresh().catch(() => {
          });
        });
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible" && conn() && db2 && stale(3e4)) refresh().catch(() => {
          });
        });
        setInterval(() => {
          if (document.visibilityState === "visible" && conn() && db2 && stale(POLL_EVERY - 1e3)) refresh().catch(() => {
          });
        }, 3e4);
      }
      ping = (c) => call({ op: "ping" }, c, 3e4);
      sendReplaceAll = (c, data) => call({ op: "replaceAll", data: normalize(data) }, c, 12e4);
      getStatus = () => ({ ...status, pending: queue.length });
      sheetUrl = () => meta.sheetUrl || conn() && conn().sheetUrl || null;
      pending = () => queue.length;
    }
  });

  // js/api/api.js
  function device() {
    return storage.get(DEVICE_KEY) || {};
  }
  function stripDevice(settings = {}) {
    const out = { ...settings };
    DEVICE_SETTINGS.forEach((k) => delete out[k]);
    return out;
  }
  function present(d) {
    const dev = device();
    if (!("lock" in dev) && d.settings && d.settings.lock) {
      dev.lock = d.settings.lock;
      storage.set(DEVICE_KEY, dev);
    }
    const settings = withDefaults({ ...stripDevice(d.settings), ...dev });
    if (mode() === "sheets") settings.premium = true;
    return { ...d, settings };
  }
  async function fetchAll() {
    return present(await backend().loadAll());
  }
  async function createHabit(habit) {
    await write3({ op: "put", coll: "habits", item: habit });
    return clone(habit);
  }
  async function updateHabit(id3, patch) {
    await write3({ op: "patch", coll: "habits", id: id3, patch });
  }
  async function deleteHabit(id3) {
    await write3({ op: "remove", coll: "habits", ids: [id3] });
  }
  async function reorderHabits(ids) {
    await write3({ op: "patchMany", coll: "habits", patches: ids.map((id3, order) => ({ id: id3, order })) });
  }
  async function setLog(habitId, date, value) {
    await write3({ op: "log", habitId, date, value: Number(value) || 0 });
  }
  async function setChecklist(habitId, date, itemIds) {
    await write3({ op: "check", habitId, date, items: [...itemIds] });
  }
  async function createEntry(entry) {
    await write3({ op: "put", coll: "entries", item: entry });
    return clone(entry);
  }
  async function updateEntry(id3, patch) {
    await write3({ op: "patch", coll: "entries", id: id3, patch });
  }
  async function deleteEntry(id3) {
    await write3({ op: "remove", coll: "entries", ids: [id3] });
  }
  async function saveCategory(cat) {
    await write3({ op: "put", coll: "categories", item: cat });
    return clone(cat);
  }
  async function deleteCategory(id3) {
    await write3({ op: "remove", coll: "categories", ids: [id3] });
  }
  async function updateSettings(patch) {
    const dev = {};
    const rest = {};
    Object.keys(patch).forEach((k) => {
      (DEVICE_SETTINGS.includes(k) ? dev : rest)[k] = patch[k];
    });
    if (Object.keys(dev).length) storage.set(DEVICE_KEY, { ...device(), ...clone(dev) });
    if (Object.keys(rest).length) await write3({ op: "settings", patch: rest });
  }
  async function unlockAchievements(map) {
    await write3({ op: "achievements", map });
  }
  async function purchase(planId) {
    await wait(1100);
    await write3({ op: "settings", patch: { premium: true, plan: planId } });
    return { premium: true, plan: planId };
  }
  async function restorePurchases() {
    await wait(800);
    const s = present(backend().snapshot()).settings;
    return { premium: !!s.premium, plan: s.plan };
  }
  async function exportData() {
    const d = backend().snapshot();
    return { app: "TickOff", exportedAt: (/* @__PURE__ */ new Date()).toISOString(), ...d, settings: stripDevice(d.settings) };
  }
  async function importData(data) {
    if (!data || !Array.isArray(data.habits) || typeof data.logs !== "object") throw new Error("This file is not a TickOff export");
    const d = normalize(data);
    d.settings = stripDevice(d.settings);
    return present(await backend().replaceAll(d));
  }
  async function resetData(kind = "empty") {
    const cur = backend().snapshot().settings || {};
    const keep = { theme: cur.theme, accent: cur.accent, premium: cur.premium, plan: cur.plan };
    Object.keys(keep).forEach((k) => keep[k] === void 0 && delete keep[k]);
    const d = kind === "sample" ? buildSeed() : emptyDb();
    d.settings = stripDevice({ ...d.settings, ...keep });
    return present(await backend().replaceAll(d));
  }
  function validUrl(url) {
    try {
      const u = new URL(String(url).trim());
      if (!/\/exec$/.test(u.pathname)) return false;
      if (u.protocol === "https:" && u.hostname === "script.google.com" && /^\/(a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/.test(u.pathname)) return true;
      return (u.hostname === "localhost" || u.hostname === "127.0.0.1") && /^https?:$/.test(u.protocol);
    } catch {
      return false;
    }
  }
  function encodeCode(url, token) {
    return CODE_PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify({ u: url, t: token }))));
  }
  function decodeCode(code) {
    const c = String(code || "").trim();
    if (!c.startsWith(CODE_PREFIX)) return null;
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(c.slice(CODE_PREFIX.length)))));
      return o && o.u && o.t ? { url: o.u, token: o.t } : null;
    } catch {
      return null;
    }
  }
  function connection() {
    const c = conn();
    return c ? { url: c.url, name: c.name || "", connectedAt: c.connectedAt, sheetUrl: sheetUrl() } : null;
  }
  function connectionCode() {
    const c = conn();
    return c ? encodeCode(c.url, c.token) : "";
  }
  async function testConnection(url, token) {
    url = String(url || "").trim();
    token = String(token || "").trim();
    if (!validUrl(url)) throw new Error("That does not look like an Apps Script web app URL. It should start with https://script.google.com/macros/s/ and end in /exec.");
    if (!token) throw new Error("Enter the secret key shown in your sheet (TickOff \u203A Connection details).");
    return ping({ url, token });
  }
  async function connect({ url, token, initial = "remote", name = "", sheetUrl: sheetUrl2 = "" }) {
    const c = { url: String(url).trim(), token: String(token).trim(), connectedAt: Date.now(), name, sheetUrl: sheetUrl2 };
    if (initial === "upload" || initial === "empty") {
      const d = initial === "upload" ? snapshot() : emptyDb();
      const cur = snapshot().settings || {};
      const settings = stripDevice({ ...d.settings, theme: cur.theme, accent: cur.accent });
      delete settings.premium;
      delete settings.plan;
      await sendReplaceAll(c, { ...d, settings });
    }
    reset();
    setConn(c);
    const data = await fetchAll();
    notify();
    return data;
  }
  async function disconnect({ keepCopy = true } = {}) {
    try {
      await flush();
    } catch {
    }
    if (keepCopy) {
      const d = snapshot2();
      const prev = snapshot().settings || {};
      await replaceAll({ ...d, settings: { ...d.settings, premium: prev.premium || false, plan: prev.plan || null } });
    }
    setConn(null);
    reset();
    notify();
    return fetchAll();
  }
  function syncStatus() {
    return mode() === "sheets" ? { mode: "sheets", ...getStatus() } : { mode: "local", state: "local", pending: 0 };
  }
  function onSyncStatus(fn) {
    syncFns.add(fn);
    return () => syncFns.delete(fn);
  }
  function onRemote2(fn) {
    onRemote((d) => fn(present(d)));
  }
  var DEVICE_KEY, DEVICE_SETTINGS, wait, mode, backend, write3, CODE_PREFIX, syncFns, notify, syncNow;
  var init_api = __esm({
    "js/api/api.js"() {
      init_storage();
      init_seed();
      init_ops();
      init_local_backend();
      init_sheets_backend();
      DEVICE_KEY = "tickoff.device";
      DEVICE_SETTINGS = ["lock"];
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
      mode = () => conn() ? "sheets" : "local";
      backend = () => mode() === "sheets" ? sheets_backend_exports : local_backend_exports;
      write3 = (op) => Promise.resolve(backend().write(op));
      CODE_PREFIX = "TICKOFF1:";
      syncFns = /* @__PURE__ */ new Set();
      notify = () => {
        const s = syncStatus();
        syncFns.forEach((fn) => {
          try {
            fn(s);
          } catch (e) {
            console.error(e);
          }
        });
      };
      onStatus(() => notify());
      syncNow = () => mode() === "sheets" ? refresh() : Promise.resolve(null);
    }
  });

  // js/core/stats.js
  function syncCache(version) {
    if (version !== cacheVersion) {
      cache.clear();
      cacheVersion = version;
    }
  }
  function memo(key, fn) {
    if (cache.has(key)) return cache.get(key);
    const v = fn();
    cache.set(key, v);
    return v;
  }
  function isScheduled(h, k) {
    if (k < h.startDate) return false;
    const f = h.frequency || { kind: "daily" };
    switch (kindOf(h)) {
      case "weekdays":
        return (f.days || []).includes(dow(k));
      case "interval":
        return diffDays(h.startDate, k) % Math.max(1, f.every || 1) === 0;
      default:
        return true;
    }
  }
  function progressOf(h, v) {
    if (h.type === "quit") return v > 0 ? 0 : 1;
    if (h.type === "count" || h.type === "measure") return Math.min(1, (v || 0) / (h.target || 1));
    return v >= 1 ? 1 : 0;
  }
  function weekCount(h, logs, from, upto) {
    let n = 0;
    for (let i = 0; i < 7; i++) {
      const k = addDays(from, i);
      if (k > upto) break;
      if (k >= h.startDate && isDone(h, getVal(logs, h.id, k))) n++;
    }
    return n;
  }
  function isDueOn(h, logs, k, ws) {
    if (k < h.startDate || h.type === "quit") return false;
    const v = getVal(logs, h.id, k);
    if (kindOf(h) === "perWeek") {
      if (isDone(h, v)) return false;
      return weekCount(h, logs, weekStartOf(k, ws), addDays(k, -1)) < (h.frequency.times || 1);
    }
    return isScheduled(h, k) && !isDone(h, v);
  }
  function countsOn(h, logs, k, ws) {
    if (k < h.startDate || h.type === "quit") return false;
    if (kindOf(h) === "perWeek") return isDone(h, getVal(logs, h.id, k)) || isDueOn(h, logs, k, ws);
    return isScheduled(h, k);
  }
  function dayProgress(habits, logs, k, ws) {
    let n = 0;
    let sum = 0;
    for (const h of habits) {
      if (!countsOn(h, logs, k, ws)) continue;
      n++;
      sum += progressOf(h, getVal(logs, h.id, k));
    }
    return { n, value: n ? sum / n : 0, perfect: n > 0 && sum >= n - 1e-9 };
  }
  function dayRuns(h, logs, today2) {
    const runs = [];
    let cur = null;
    for (const k of eachDay(h.startDate, today2)) {
      if (!isScheduled(h, k)) continue;
      if (isDone(h, getVal(logs, h.id, k))) {
        if (!cur) cur = { start: k, end: k, len: 0 };
        cur.end = k;
        cur.len++;
      } else if (k !== today2 && cur) {
        runs.push(cur);
        cur = null;
      }
    }
    if (cur) runs.push(cur);
    return { runs, current: cur ? cur.len : 0, unit: "day" };
  }
  function quitRuns(h, logs, today2) {
    const runs = [];
    let cur = null;
    for (const k of eachDay(h.startDate, today2)) {
      if (getVal(logs, h.id, k) > 0) {
        if (cur) {
          runs.push(cur);
          cur = null;
        }
      } else {
        if (!cur) cur = { start: k, end: k, len: 0 };
        cur.end = k;
        cur.len++;
      }
    }
    if (cur) runs.push(cur);
    return { runs, current: cur ? cur.len : 0, unit: "day" };
  }
  function weekRuns(h, logs, today2, ws) {
    const runs = [];
    const times = h.frequency.times || 1;
    let cur = null;
    for (let k = weekStartOf(h.startDate, ws); k <= today2; k = addDays(k, 7)) {
      const end = addDays(k, 6);
      const upto = end < today2 ? end : today2;
      const met = weekCount(h, logs, k, upto) >= times;
      if (met) {
        if (!cur) cur = { start: k, end: upto, len: 0 };
        cur.end = upto;
        cur.len++;
      } else if (today2 > end && cur) {
        runs.push(cur);
        cur = null;
      }
    }
    if (cur) runs.push(cur);
    return { runs, current: cur ? cur.len : 0, unit: "week" };
  }
  function streakInfo(h, logs, today2, ws = 1) {
    return memo(`s:${h.id}:${today2}:${ws}`, () => {
      let r;
      if (h.type === "quit") r = quitRuns(h, logs, today2);
      else if (kindOf(h) === "perWeek") r = weekRuns(h, logs, today2, ws);
      else r = dayRuns(h, logs, today2);
      r.best = r.runs.reduce((m, x) => Math.max(m, x.len), 0);
      return r;
    });
  }
  function efficiency(h, logs, today2, ws = 1) {
    return memo(`e:${h.id}:${today2}:${ws}`, () => {
      let n = 0;
      let d = 0;
      if (kindOf(h) === "perWeek") {
        const times = h.frequency.times || 1;
        for (let k = weekStartOf(h.startDate, ws); k <= today2; k = addDays(k, 7)) {
          const end = addDays(k, 6);
          const met = weekCount(h, logs, k, end < today2 ? end : today2) >= times;
          if (end >= today2 && !met) continue;
          d++;
          if (met) n++;
        }
      } else {
        for (const k of eachDay(h.startDate, today2)) {
          if (!isScheduled(h, k)) continue;
          const done2 = isDone(h, getVal(logs, h.id, k));
          if (k === today2 && !done2) continue;
          d++;
          if (done2) n++;
        }
      }
      return d ? n / d : 0;
    });
  }
  function habitScore(h, logs, today2) {
    return memo(`sc:${h.id}:${today2}`, () => {
      const kind = kindOf(h);
      let s = 0;
      if (kind === "weekdays" || kind === "interval") {
        const m2 = 0.5 ** (1 / 13);
        for (const k of eachDay(h.startDate, today2)) {
          if (!isScheduled(h, k)) continue;
          const p = progressOf(h, getVal(logs, h.id, k));
          if (k === today2 && p < 1) continue;
          s = s * m2 + p * (1 - m2);
        }
        return s;
      }
      const times = kind === "perWeek" ? h.frequency.times || 1 : 1;
      const f = kind === "perWeek" ? times / 7 : 1;
      const m = 0.5 ** (Math.sqrt(f) / 13);
      const window2 = [];
      let wsum = 0;
      for (const k of eachDay(h.startDate, today2)) {
        const v = getVal(logs, h.id, k);
        let p;
        if (kind === "perWeek") {
          const d = isDone(h, v) ? 1 : 0;
          window2.push(d);
          wsum += d;
          if (window2.length > 7) wsum -= window2.shift();
          p = Math.min(1, wsum / times);
        } else {
          p = progressOf(h, v);
        }
        if (k === today2 && p < 1) continue;
        s = s * m + p * (1 - m);
      }
      return s;
    });
  }
  function overallScore(habits, logs, today2) {
    let w = 0;
    let sum = 0;
    for (const h of habits) {
      if (h.startDate > today2) continue;
      const weight = Math.min(365, Math.max(7, diffDays(h.startDate, today2) + 1));
      w += weight;
      sum += habitScore(h, logs, today2) * weight;
    }
    return w ? sum / w * 100 : 0;
  }
  function subtitle(h, logs, k, ws) {
    const v = getVal(logs, h.id, k);
    if (h.type === "count") return `${fmtNum(v)}/${fmtNum(h.target)} ${h.unit || ""}`.trim();
    if (h.type === "measure") return (v > 0 ? `${fmtNum(v)}/${fmtNum(h.target)} ${h.unit || ""}` : `${fmtNum(h.target)} ${h.unit || ""}`).trim();
    return streakText(streakInfo(h, logs, k, ws));
  }
  function statusText(h, logs, k, ws) {
    const v = getVal(logs, h.id, k);
    if (k < h.startDate) return "Not started yet";
    if (h.type === "quit") return v > 0 ? "Slipped today" : "Clean today";
    if (isDone(h, v)) return "Completed";
    if (h.type === "count" || h.type === "measure") return v > 0 ? `${fmtNum(v)}/${fmtNum(h.target)} ${h.unit || ""}`.trim() : "Not completed";
    if (kindOf(h) === "perWeek") return `${weekCount(h, logs, weekStartOf(k, ws), k)}/${h.frequency.times} this week`;
    if (!isScheduled(h, k)) return "Not scheduled today";
    return "Not completed";
  }
  function frequencyText(h) {
    if (h.type === "quit") return "Every day";
    const f = h.frequency || { kind: "daily" };
    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    switch (f.kind) {
      case "weekdays":
        return f.days.length === 7 ? "Every day" : [...f.days].sort().map((d) => names[d]).join(", ");
      case "perWeek":
        return `${f.times} times a week`;
      case "interval":
        return f.every === 1 ? "Every day" : `Every ${f.every} days`;
      default:
        return "Every day";
    }
  }
  function totals(h, logs, today2) {
    let done2 = 0;
    let sum = 0;
    for (const k of eachDay(h.startDate, today2)) {
      const v = getVal(logs, h.id, k);
      if (isDone(h, v)) done2++;
      sum += h.type === "quit" ? 0 : v;
    }
    return { done: done2, sum, days: Math.max(0, diffDays(h.startDate, today2) + 1) };
  }
  var cacheVersion, cache, getVal, kindOf, isDone, plural, streakText;
  var init_stats = __esm({
    "js/core/stats.js"() {
      init_dates();
      init_dom();
      cacheVersion = -1;
      cache = /* @__PURE__ */ new Map();
      getVal = (logs, id3, k) => logs[id3] && logs[id3][k] || 0;
      kindOf = (h) => h.type === "quit" ? "daily" : h.frequency && h.frequency.kind || "daily";
      isDone = (h, v) => progressOf(h, v) >= 1;
      plural = (n, unit) => `${n} ${unit}${n === 1 ? "" : "s"}`;
      streakText = (info) => `Streak: ${plural(info.current, info.unit)}`;
    }
  });

  // js/core/achievements.js
  function summarize(state2, today2, ws) {
    const habits = state2.habits;
    let checks = 0;
    let bestDays = 0;
    let first = today2;
    for (const h of habits) {
      if (h.startDate < first) first = h.startDate;
      const logs = state2.logs[h.id] || {};
      if (h.type !== "quit") {
        for (const k in logs) if (k <= today2 && isDone(h, logs[k])) checks++;
      }
      const info = streakInfo(h, state2.logs, today2, ws);
      bestDays = Math.max(bestDays, info.unit === "week" ? info.best * 7 : info.best);
    }
    const active = habits.filter((h) => !h.archived);
    let perfectDays = 0;
    let run = 0;
    let perfectRun = 0;
    for (const k of eachDay(first, today2)) {
      const d = dayProgress(active, state2.logs, k, ws);
      if (d.perfect) {
        perfectDays++;
        run++;
        perfectRun = Math.max(perfectRun, run);
      } else if (k !== today2) run = 0;
    }
    return {
      habits: habits.length,
      checks,
      bestDays,
      perfectDays,
      perfectRun,
      notes: state2.entries.length,
      photos: state2.entries.filter((e) => e.photos && e.photos.length).length,
      voice: state2.entries.filter((e) => e.audio).length
    };
  }
  function evaluate(state2, today2, ws) {
    const s = summarize(state2, today2, ws);
    return ACHIEVEMENTS.filter((a) => a.test(s)).map((a) => a.id);
  }
  var ALL, ACHIEVEMENTS;
  var init_achievements = __esm({
    "js/core/achievements.js"() {
      init_config();
      init_stats();
      init_dates();
      ALL = [
        { id: "first-habit", icon: "flag", title: "First step", desc: "Create your first habit", test: (s) => s.habits >= 1 },
        { id: "first-check", icon: "check_circle", title: "Ticked off", desc: "Complete a habit once", test: (s) => s.checks >= 1 },
        { id: "streak-3", icon: "bolt", num: 3, title: "Warming up", desc: "Reach a 3-day streak", test: (s) => s.bestDays >= 3 },
        { id: "streak-7", icon: "local_fire_department", num: 7, title: "One week strong", desc: "Reach a 7-day streak", test: (s) => s.bestDays >= 7 },
        { id: "streak-14", icon: "local_fire_department", num: 14, title: "Fortnight", desc: "Reach a 14-day streak", test: (s) => s.bestDays >= 14 },
        { id: "streak-21", icon: "whatshot", num: 21, title: "Habit forming", desc: "Reach a 21-day streak", test: (s) => s.bestDays >= 21 },
        { id: "streak-30", icon: "military_tech", num: 30, title: "Monthly master", desc: "Reach a 30-day streak", test: (s) => s.bestDays >= 30 },
        { id: "streak-66", icon: "psychology", num: 66, title: "On autopilot", desc: "Reach a 66-day streak", test: (s) => s.bestDays >= 66 },
        { id: "streak-100", icon: "workspace_premium", num: 100, title: "Centurion", desc: "Reach a 100-day streak", test: (s) => s.bestDays >= 100 },
        { id: "streak-200", icon: "diamond", num: 200, title: "Unstoppable", desc: "Reach a 200-day streak", test: (s) => s.bestDays >= 200 },
        { id: "streak-365", icon: "trophy", num: 365, title: "Year of you", desc: "Reach a 365-day streak", test: (s) => s.bestDays >= 365 },
        { id: "perfect-day", icon: "star", title: "Perfect day", desc: "Finish every due habit in one day", test: (s) => s.perfectDays >= 1 },
        { id: "perfect-week", icon: "stars", title: "Perfect week", desc: "Seven perfect days in a row", test: (s) => s.perfectRun >= 7 },
        { id: "checks-50", icon: "done_all", num: 50, title: "Fifty", desc: "50 check-ins", test: (s) => s.checks >= 50 },
        { id: "checks-250", icon: "done_all", num: 250, title: "Committed", desc: "250 check-ins", test: (s) => s.checks >= 250 },
        { id: "checks-1000", icon: "done_all", num: 1e3, title: "Thousandaire", desc: "1,000 check-ins", test: (s) => s.checks >= 1e3 },
        { id: "first-note", icon: "edit_note", title: "Dear diary", desc: "Write your first journal note", test: (s) => s.notes >= 1 },
        { id: "notes-25", icon: "menu_book", num: 25, title: "Storyteller", desc: "Write 25 journal notes", test: (s) => s.notes >= 25 },
        { id: "first-photo", icon: "photo_camera", title: "Picture this", desc: "Add a photo to your journal", test: (s) => s.photos >= 1, media: true },
        { id: "first-voice", icon: "mic", title: "Say it out loud", desc: "Record a voice note", test: (s) => s.voice >= 1, media: true }
      ];
      ACHIEVEMENTS = ALL.filter((a) => FEATURES.media || !a.media);
    }
  });

  // js/core/store.js
  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
  function emit() {
    state.version++;
    syncCache(state.version);
    listeners.forEach((fn) => fn());
  }
  function hydrate(d) {
    state.habits = d.habits || [];
    state.logs = d.logs || {};
    state.checks = d.checks || {};
    state.entries = d.entries || [];
    state.categories = d.categories || [];
    state.settings = d.settings || {};
    state.achievements = d.achievements || {};
  }
  async function init() {
    hydrate(await fetchAll());
    state.ready = true;
    syncCache(++state.version);
    syncAchievements(true);
    onRemote2((d) => {
      hydrate(d);
      syncAchievements(true);
      emit();
    });
  }
  async function call2(promise) {
    try {
      return await promise;
    } catch (e) {
      errorHandler(e);
      throw e;
    }
  }
  function syncAchievements(silent) {
    const got = evaluate(state, todayKey(), weekStart());
    const fresh = got.filter((id3) => !state.achievements[id3]);
    if (!fresh.length) return;
    const map = Object.fromEntries(fresh.map((id3) => [id3, todayKey()]));
    Object.assign(state.achievements, map);
    unlockAchievements(map).catch(() => {
    });
    if (!silent) achievementHandler(fresh);
  }
  var listeners, state, today, weekStart, activeHabits, archivedHabits, habitById, categoryById, valueOf, checksOf, errorHandler, achievementHandler, onError, onAchievements, actions;
  var init_store = __esm({
    "js/core/store.js"() {
      init_api();
      init_dates();
      init_stats();
      init_achievements();
      listeners = /* @__PURE__ */ new Set();
      state = {
        ready: false,
        version: 0,
        habits: [],
        logs: {},
        checks: {},
        entries: [],
        categories: [],
        settings: {},
        achievements: {},
        ui: {
          selectedDate: todayKey(),
          agendaFilter: "all",
          // 'all' | 'due'
          categoryFilter: null,
          // category id
          journalHabit: null
          // habit id filter for the journal
        }
      };
      today = () => todayKey();
      weekStart = () => state.settings.weekStart ?? 1;
      activeHabits = () => state.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order);
      archivedHabits = () => state.habits.filter((h) => h.archived).sort((a, b) => a.order - b.order);
      habitById = (id3) => state.habits.find((h) => h.id === id3);
      categoryById = (id3) => state.categories.find((c) => c.id === id3);
      valueOf = (id3, k) => getVal(state.logs, id3, k);
      checksOf = (id3, k) => state.checks[id3] && state.checks[id3][k] || [];
      errorHandler = (e) => console.error(e);
      achievementHandler = () => {
      };
      onError = (fn) => {
        errorHandler = fn;
      };
      onAchievements = (fn) => {
        achievementHandler = fn;
      };
      actions = {
        setUI(patch) {
          Object.assign(state.ui, patch);
          emit();
        },
        async setLog(habitId, date, value) {
          var _a;
          const logs = (_a = state.logs)[habitId] || (_a[habitId] = {});
          if (!value) delete logs[date];
          else logs[date] = value;
          emit();
          await call2(setLog(habitId, date, value));
          syncAchievements(false);
        },
        async setChecklist(habitId, date, itemIds) {
          var _a, _b;
          const h = habitById(habitId);
          const c = (_a = state.checks)[habitId] || (_a[habitId] = {});
          if (itemIds.length) c[date] = [...itemIds];
          else delete c[date];
          const all = h.checklist.length > 0 && h.checklist.every((i) => itemIds.includes(i.id));
          const logs = (_b = state.logs)[habitId] || (_b[habitId] = {});
          if (all) logs[date] = 1;
          else delete logs[date];
          emit();
          await call2(setChecklist(habitId, date, itemIds));
          await call2(setLog(habitId, date, all ? 1 : 0));
          syncAchievements(false);
        },
        async saveHabit(habit) {
          const existing = habitById(habit.id);
          if (existing) {
            Object.assign(existing, habit);
            emit();
            await call2(updateHabit(habit.id, habit));
          } else {
            habit.order = state.habits.reduce((m, h) => Math.max(m, h.order), -1) + 1;
            state.habits.push(habit);
            emit();
            await call2(createHabit(habit));
            syncAchievements(false);
          }
        },
        async deleteHabit(id3) {
          state.habits = state.habits.filter((h) => h.id !== id3);
          delete state.logs[id3];
          delete state.checks[id3];
          state.entries = state.entries.filter((e) => e.habitId !== id3);
          emit();
          await call2(deleteHabit(id3));
        },
        async archiveHabit(id3, archived = true) {
          const h = habitById(id3);
          h.archived = archived;
          emit();
          await call2(updateHabit(id3, { archived }));
        },
        async reorder(ids) {
          ids.forEach((id3, i) => {
            const h = habitById(id3);
            if (h) h.order = i;
          });
          emit();
          await call2(reorderHabits(ids));
        },
        async saveEntry(entry) {
          const i = state.entries.findIndex((e) => e.id === entry.id);
          if (i >= 0) {
            state.entries[i] = entry;
            emit();
            await call2(updateEntry(entry.id, entry));
          } else {
            state.entries.push(entry);
            emit();
            await call2(createEntry(entry));
          }
          syncAchievements(false);
        },
        async deleteEntry(id3) {
          state.entries = state.entries.filter((e) => e.id !== id3);
          emit();
          await call2(deleteEntry(id3));
        },
        async saveCategory(cat) {
          const i = state.categories.findIndex((c) => c.id === cat.id);
          if (i >= 0) state.categories[i] = cat;
          else state.categories.push(cat);
          emit();
          await call2(saveCategory(cat));
        },
        async deleteCategory(id3) {
          state.categories = state.categories.filter((c) => c.id !== id3);
          state.habits.forEach((h) => {
            if (h.categoryId === id3) h.categoryId = null;
          });
          if (state.ui.categoryFilter === id3) state.ui.categoryFilter = null;
          emit();
          await call2(deleteCategory(id3));
        },
        async updateSettings(patch) {
          state.settings = { ...state.settings, ...patch };
          emit();
          await call2(updateSettings(patch));
        },
        // Google Sheet sync (see js/api/sheets-backend.js)
        async connectSheet(opts) {
          hydrate(await connect(opts));
          state.ui.selectedDate = todayKey();
          syncAchievements(true);
          emit();
        },
        async disconnectSheet(opts) {
          hydrate(await disconnect(opts));
          emit();
        },
        syncNow() {
          return syncNow();
        },
        async purchase(planId) {
          const r = await call2(purchase(planId));
          Object.assign(state.settings, r);
          emit();
        },
        async restorePurchases() {
          const r = await call2(restorePurchases());
          Object.assign(state.settings, r);
          emit();
          return r;
        },
        async exportData() {
          return exportData();
        },
        async importData(data) {
          hydrate(await call2(importData(data)));
          state.ui.selectedDate = todayKey();
          emit();
        },
        async resetData(mode3) {
          hydrate(await call2(resetData(mode3)));
          state.ui.selectedDate = todayKey();
          syncAchievements(true);
          emit();
        }
      };
    }
  });

  // js/components/overlays.js
  function openSheet({ html, className = "", onMount, onClose, dismissible = true, style: style2 = "" }) {
    const wrap = document.createElement("div");
    wrap.className = "sheet-wrap";
    wrap.innerHTML = `<div class="scrim"></div><section class="sheet ${className}" role="dialog" aria-modal="true" style="${style2}"><div class="grab"></div><div class="sheet-body"></div></section>`;
    host().appendChild(wrap);
    const el = wrap.querySelector(".sheet");
    const body = wrap.querySelector(".sheet-body");
    let closed = false;
    const api = {
      el,
      body,
      close() {
        if (closed) return;
        closed = true;
        stack.splice(stack.indexOf(entry), 1);
        wrap.classList.remove("open");
        setTimeout(() => wrap.remove(), 260);
        onClose && onClose();
      },
      set(newHtml) {
        body.innerHTML = newHtml;
        onMount && onMount(api);
      }
    };
    const entry = { dismiss: () => dismissible && api.close() };
    stack.push(entry);
    wrap.querySelector(".scrim").addEventListener("click", entry.dismiss);
    body.innerHTML = html;
    onMount && onMount(api);
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add("open")));
    return api;
  }
  function openDialog({ title, message = "", actions: actions2 = [{ label: "OK", value: true, kind: "primary" }] }) {
    return new Promise((resolve2) => {
      const wrap = document.createElement("div");
      wrap.className = "dialog-wrap";
      wrap.innerHTML = `<div class="scrim"></div><div class="dialog" role="alertdialog" aria-modal="true">
      <h3>${esc(title)}</h3>${message ? `<p>${message}</p>` : ""}
      <div class="actions">${actions2.map((a, i) => `<button class="btn block ${a.kind || ""}" data-i="${i}">${esc(a.label)}</button>`).join("")}</div></div>`;
      host().appendChild(wrap);
      const entry = { dismiss: () => done2(null) };
      stack.push(entry);
      function done2(v) {
        stack.splice(stack.indexOf(entry), 1);
        wrap.classList.remove("open");
        setTimeout(() => wrap.remove(), 200);
        resolve2(v);
      }
      wrap.querySelector(".scrim").addEventListener("click", () => done2(null));
      wrap.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", () => done2(actions2[Number(b.dataset.i)].value)));
      requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add("open")));
    });
  }
  function optionSheet({ title, options, value }) {
    return new Promise((resolve2) => {
      let chosen = null;
      const s = openSheet({
        html: `<div class="sheet-title">${esc(title)}</div>${options.map((o, i) => `
        <button class="opt ${o.danger ? "danger" : ""}" data-i="${i}">
          ${o.icon ? icon(o.icon) : ""}${o.color ? `<span class="color-dot" style="--c:${o.color}"></span>` : ""}
          <span class="grow">${esc(o.label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</span>
          ${o.value === value ? icon("check", "tick") : ""}
        </button>`).join("")}`,
        onMount: (api) => api.body.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", () => {
          chosen = options[Number(b.dataset.i)].value;
          api.close();
        })),
        onClose: () => resolve2(chosen)
      });
      return s;
    });
  }
  function promptSheet({ title, value = "", type = "text", placeholder = "", unit = "", confirm = "Save", hint = "", inputmode }) {
    return new Promise((resolve2) => {
      let result = null;
      openSheet({
        html: `<div class="sheet-title">${esc(title)}</div>
        <form class="prompt-form">
          <div class="row"><input class="input big grow" name="v" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${inputmode ? `inputmode="${inputmode}"` : ""} ${type === "number" ? 'step="any" min="0"' : ""} autocomplete="off">
          ${unit ? `<span class="muted" style="font-size:16px">${esc(unit)}</span>` : ""}</div>
          ${hint ? `<p class="hint">${esc(hint)}</p>` : ""}
          <button class="btn primary block" style="margin-top:18px">${esc(confirm)}</button>
        </form>`,
        onMount: (api) => {
          const f = api.body.querySelector("form");
          const inp = f.querySelector("input");
          setTimeout(() => {
            inp.focus();
            inp.select && inp.select();
          }, 280);
          f.addEventListener("submit", (e) => {
            e.preventDefault();
            result = inp.value;
            api.close();
          });
        },
        onClose: () => resolve2(result)
      });
    });
  }
  function popover(anchor, items) {
    return new Promise((resolve2) => {
      const r = anchor.getBoundingClientRect();
      const wrap = document.createElement("div");
      wrap.className = "popover-wrap";
      const right = Math.max(8, window.innerWidth - r.right);
      wrap.innerHTML = `<div class="popover" style="top:${r.bottom + 6}px;right:${right}px">${items.map((it, i) => `
      <button data-i="${i}" class="${it.on ? "on" : ""}">${icon(it.icon)}<span class="grow">${esc(it.label)}</span>${it.on ? icon("check") : ""}</button>`).join("")}</div>`;
      host().appendChild(wrap);
      const entry = { dismiss: () => done2(null) };
      stack.push(entry);
      function done2(v) {
        stack.splice(stack.indexOf(entry), 1);
        wrap.remove();
        resolve2(v);
      }
      wrap.addEventListener("click", (e) => {
        const b = e.target.closest("[data-i]");
        done2(b ? items[Number(b.dataset.i)].value : null);
      });
    });
  }
  function toast(message, { icon: ic2 = "", action, onAction, timeout = 2800 } = {}) {
    if (!toastHost) {
      toastHost = document.createElement("div");
      toastHost.className = "toast-host";
      document.body.appendChild(toastHost);
    }
    const t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    t.innerHTML = `${ic2 ? icon(ic2) : ""}<span class="grow">${esc(message)}</span>${action ? `<button>${esc(action)}</button>` : ""}`;
    toastHost.appendChild(t);
    const kill = () => {
      t.classList.add("out");
      setTimeout(() => t.remove(), 220);
    };
    if (action) t.querySelector("button").addEventListener("click", () => {
      onAction && onAction();
      kill();
    });
    setTimeout(kill, timeout);
    while (toastHost.children.length > 3) toastHost.firstChild.remove();
  }
  function lightbox(src) {
    const wrap = document.createElement("div");
    wrap.className = "lightbox";
    wrap.innerHTML = `<img src="${src}" alt=""><button class="icon-btn" aria-label="Close">${icon("close")}</button>`;
    host().appendChild(wrap);
    const entry = { dismiss: () => close() };
    stack.push(entry);
    function close() {
      stack.splice(stack.indexOf(entry), 1);
      wrap.remove();
    }
    wrap.addEventListener("click", close);
  }
  var host, stack, confirmDialog, toastHost;
  var init_overlays = __esm({
    "js/components/overlays.js"() {
      init_dom();
      host = () => document.getElementById("overlays");
      stack = [];
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && stack.length) stack[stack.length - 1].dismiss();
      });
      confirmDialog = (title, message, label = "Delete", kind = "danger") => openDialog({ title, message, actions: [{ label, value: true, kind }, { label: "Cancel", value: false, kind: "ghost" }] });
      toastHost = null;
    }
  });

  // js/components/calendar.js
  function calendarHTML({ month: month2, ws = 1, today: today2 = todayKey(), isOn = () => false, isSel = () => false, isOff = () => false }) {
    const first = month2.slice(0, 7) + "-01";
    const d0 = fromKey(first);
    const lead = (d0.getDay() - ws + 7) % 7;
    const days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
    let cells = weekdayOrder(ws).map((d) => `<div class="cal-dow">${DOW_1[d]}</div>`).join("");
    for (let i = 0; i < lead; i++) cells += "<div></div>";
    for (let i = 0; i < days; i++) {
      const k = addDays(first, i);
      const cls = [isOff(k) ? "off" : "", isSel(k) ? "sel" : isOn(k) ? "on" : "", k === today2 ? "today" : ""].join(" ");
      cells += `<button class="cal-day ${cls}" data-day="${k}" ${isOff(k) ? "disabled" : ""}>${i + 1}</button>`;
    }
    return `<div class="cal-head">
      <button data-cal="-1" aria-label="Previous month">${icon("chevron_left")}</button>
      <div class="title">${esc(monthLabel(first))}</div>
      <button data-cal="1" aria-label="Next month">${icon("chevron_right")}</button>
    </div>
    <div class="cal-grid">${cells}</div>`;
  }
  function openCalendarSheet({ title = "", color, ws, isOn, isOff, onDay, legend = "", startMonth = todayKey() }) {
    let month2 = startMonth.slice(0, 7) + "-01";
    let api;
    const draw = () => {
      api.body.querySelector(".cal-wrap").innerHTML = calendarHTML({ month: month2, ws, isOn, isOff });
    };
    api = openSheet({
      style: color ? habitVars(color) : "",
      html: `${title ? `<div class="sheet-title">${esc(title)}</div>` : ""}<div class="cal-wrap"></div>
      ${legend ? `<div class="cal-legend"><span><i></i>${esc(legend)}</span></div>` : ""}`,
      onMount: (a) => {
        a.body.addEventListener("click", (e) => {
          const nav = e.target.closest("[data-cal]");
          if (nav) {
            month2 = addMonths(month2, Number(nav.dataset.cal));
            draw();
            return;
          }
          const day = e.target.closest("[data-day]");
          if (day && !day.disabled) onDay(day.dataset.day, () => draw());
        });
      }
    });
    draw();
    return { ...api, refresh: draw };
  }
  function pickDate({ value = todayKey(), min = null, max = null, ws = 1, title = "Pick a date" }) {
    return new Promise((resolve2) => {
      let result = null;
      let month2 = value.slice(0, 7) + "-01";
      const isOff = (k) => min && k < min || max && k > max;
      const s = openSheet({
        html: `<div class="sheet-title">${esc(title)}</div><div class="cal-wrap"></div>
        <div class="row" style="margin-top:18px"><button class="btn block" data-quick="today">Today</button><button class="btn block" data-quick="yday">Yesterday</button></div>`,
        onMount: (api) => {
          api.body.addEventListener("click", (e) => {
            const nav = e.target.closest("[data-cal]");
            if (nav) {
              month2 = addMonths(month2, Number(nav.dataset.cal));
              draw();
              return;
            }
            const q = e.target.closest("[data-quick]");
            if (q) {
              const k = q.dataset.quick === "today" ? todayKey() : addDays(todayKey(), -1);
              if (!isOff(k)) {
                result = k;
                api.close();
              }
              return;
            }
            const d = e.target.closest("[data-day]");
            if (d && !d.disabled) {
              result = d.dataset.day;
              api.close();
            }
          });
        },
        onClose: () => resolve2(result)
      });
      function draw() {
        s.body.querySelector(".cal-wrap").innerHTML = calendarHTML({ month: month2, ws, isSel: (k) => k === value, isOff });
      }
      draw();
    });
  }
  var init_calendar = __esm({
    "js/components/calendar.js"() {
      init_dates();
      init_dom();
      init_overlays();
    }
  });

  // js/components/timeline.js
  function timelineItems({ habitId = null } = {}) {
    const today2 = todayKey();
    const ws = weekStart();
    const items = state.entries.filter((e) => !habitId || e.habitId === habitId).map((e) => ({ kind: "entry", date: e.date, sort: `${e.date}T${e.createdAt || ""}`, entry: e, habit: habitById(e.habitId) })).filter((i) => i.habit);
    if (!state.settings.hideStreaksInTimeline) {
      const habits = habitId ? [habitById(habitId)].filter(Boolean) : state.habits.filter((h) => !h.archived);
      for (const h of habits) {
        const info = streakInfo(h, state.logs, today2, ws);
        const last = info.runs[info.runs.length - 1];
        for (const run of info.runs) {
          const ongoing = run === last && info.current === run.len && info.current > 0;
          const min = habitId ? info.unit === "week" ? 2 : ongoing ? 2 : 5 : info.unit === "week" ? ongoing ? 2 : 4 : 7;
          if (run.len < min) continue;
          const date = ongoing ? today2 : run.end;
          items.push({ kind: "streak", date, sort: `${date}T`, habit: h, len: run.len, unit: info.unit, ongoing });
        }
      }
    }
    return items.sort((a, b) => a.sort < b.sort ? 1 : -1);
  }
  function waveBars(id3, n = 34) {
    const r = rng(id3);
    return Array.from({ length: n }, () => `<i style="height:${Math.round(18 + r() * 82)}%"></i>`).join("");
  }
  function voiceHTML(id3, audio2) {
    return `<div class="voice" data-voice="${esc(id3)}">
    <button class="play" data-act="voice-play" data-entry="${esc(id3)}" aria-label="Play voice note">${icon("play_arrow")}</button>
    <div class="wave">${waveBars(id3)}</div><span class="dur">${fmtDur(audio2.duration || 0)}</span></div>`;
  }
  function entryBody(e) {
    const n = FEATURES.media && e.photos ? e.photos.length : 0;
    const photos = n ? `<div class="tl-photos n${Math.min(n, 3)}">${e.photos.map((src, i) => `<img src="${src}" alt="Journal photo ${i + 1}" loading="lazy" data-act="photo" data-entry="${esc(e.id)}" data-i="${i}">`).join("")}</div>` : "";
    return `${photos}${e.title ? `<div class="tl-title">${esc(e.title)}</div>` : ""}${e.text ? `<div class="tl-text">${esc(e.text)}</div>` : ""}${FEATURES.media && e.audio ? voiceHTML(e.id, e.audio) : ""}`;
  }
  function streakLine(it) {
    if (it.habit.type === "quit") return it.ongoing ? `${plural(it.len, it.unit)} clean and counting` : `${plural(it.len, it.unit)} clean`;
    return it.ongoing ? `${plural(it.len, it.unit)} streak ongoing` : `${plural(it.len, it.unit)} streak`;
  }
  function timelineHTML(items) {
    let month2 = "";
    let out = "";
    for (const it of items) {
      const mk = monthKey(it.date);
      if (mk !== month2) {
        month2 = mk;
        out += `<div class="tl-month">${esc(monthLabel(it.date))}</div>`;
      }
      const h = it.habit;
      const dot = `<div class="tl-dot">${icon(h.icon)}</div>`;
      if (it.kind === "streak") {
        out += `<div class="tl-item" style="${habitVars(h.color)}">${dot}<div class="tl-streak">${icon("bolt")}<span class="grow">${esc(streakLine(it))}</span><span class="dt">${esc(fmtShort(it.date))}</span></div></div>`;
      } else {
        out += `<div class="tl-item" style="${habitVars(h.color)}">${dot}<div class="tl-card">
        <div class="tl-head"><span class="nm">${esc(h.name)}</span><span class="dt">${esc(fmtShort(it.date))}</span>
          <button class="tl-more" data-act="entry-menu" data-entry="${esc(it.entry.id)}" aria-label="Note options">${icon("more_horiz")}</button></div>
        <div class="tl-body">${entryBody(it.entry)}</div></div></div>`;
      }
    }
    return `<div class="tl">${out}</div>`;
  }
  function paint2() {
    const el = document.querySelector(`[data-voice="${CSS.escape(playingId || "")}"]`);
    if (el && player) {
      const bars = el.querySelectorAll(".wave i");
      const p = player.duration ? player.currentTime / player.duration : 0;
      bars.forEach((b, i) => b.classList.toggle("on", i / bars.length < p));
      el.querySelector(".play .ic").textContent = player.paused ? "play_arrow" : "pause";
      el.querySelector(".dur").textContent = fmtDur(player.paused && p === 0 ? player.duration || 0 : player.currentTime);
    }
    if (player && !player.paused) raf2 = requestAnimationFrame(paint2);
  }
  function toggleVoice(id3, audio2) {
    if (playingId === id3 && player) {
      if (player.paused) player.play().catch(() => toast("Playback blocked by the browser"));
      else player.pause();
      paint2();
      return;
    }
    if (player) {
      player.pause();
      const prev = playingId;
      playingId = null;
      resetVoice(prev);
    }
    player = new Audio(audio2.src);
    playingId = id3;
    player.addEventListener("ended", () => {
      paint2();
      resetVoice(id3);
    });
    player.play().then(paint2).catch(() => toast("Playback blocked by the browser"));
  }
  function resetVoice(id3) {
    cancelAnimationFrame(raf2);
    const el = document.querySelector(`[data-voice="${CSS.escape(id3 || "")}"]`);
    if (!el) return;
    el.querySelectorAll(".wave i").forEach((b) => b.classList.remove("on"));
    el.querySelector(".play .ic").textContent = "play_arrow";
  }
  var fmtDur, player, playingId, raf2, timelineActions;
  var init_timeline = __esm({
    "js/components/timeline.js"() {
      init_config();
      init_store();
      init_stats();
      init_dates();
      init_dom();
      init_overlays();
      fmtDur = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
      player = null;
      playingId = null;
      raf2 = 0;
      timelineActions = {
        "voice-play"(el) {
          const e = state.entries.find((x) => x.id === el.dataset.entry);
          if (e && e.audio) toggleVoice(e.id, e.audio);
        },
        photo(el) {
          const e = state.entries.find((x) => x.id === el.dataset.entry);
          if (e) lightbox(e.photos[Number(el.dataset.i)]);
        },
        async "entry-menu"(el) {
          const e = state.entries.find((x) => x.id === el.dataset.entry);
          if (!e) return;
          const c = await optionSheet({ title: e.title || "Journal note", options: [
            { value: "edit", label: "Edit note", icon: "edit" },
            { value: "delete", label: "Delete note", icon: "delete", danger: true }
          ] });
          if (c === "edit") {
            const { openEntryEditor: openEntryEditor2 } = await Promise.resolve().then(() => (init_entry_editor(), entry_editor_exports));
            openEntryEditor2({ entry: e });
          }
          if (c === "delete" && await confirmDialog("Delete this note?", FEATURES.media ? "Its text, photos and voice note will be removed." : "This note will be removed.")) {
            await actions.deleteEntry(e.id);
            toast("Note deleted", { icon: "delete", action: "Undo", onAction: () => actions.saveEntry(e) });
          }
        }
      };
    }
  });

  // js/components/entry-editor.js
  var entry_editor_exports = {};
  __export(entry_editor_exports, {
    openEntryEditor: () => openEntryEditor
  });
  function openEntryEditor({ habitId = null, entry = null, date = null, autoPhoto = false }) {
    const h = habitById(entry ? entry.habitId : habitId);
    if (!h) return;
    const draft2 = entry ? JSON.parse(JSON.stringify(entry)) : {
      id: uid("e-"),
      habitId: h.id,
      date: date || (state.ui.selectedDate <= todayKey() ? state.ui.selectedDate : todayKey()),
      title: "",
      text: "",
      photos: [],
      audio: null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    let rec = null;
    const photosHTML = () => `${draft2.photos.map((src, i) => `<div class="ed-photo"><img src="${src}" alt=""><button data-x="rm-photo" data-i="${i}" aria-label="Remove photo">${icon("close")}</button></div>`).join("")}
    ${draft2.photos.length < MAX_PHOTOS ? `<label class="ed-add">${icon("add_a_photo")}<input type="file" accept="image/*" multiple data-x="photos" aria-label="Add photos"></label>` : ""}`;
    const audioHTML = () => {
      if (rec) return `<div class="rec-row"><button class="rec-btn on" data-x="rec-stop" aria-label="Stop recording">${icon("stop")}</button><span class="grow">Recording\u2026</span><span class="rec-time">0:00</span></div>`;
      if (draft2.audio) return `<div class="row">${voiceHTML(`draft-${draft2.id}`, draft2.audio).replace('class="voice"', 'class="voice grow"').replace('data-act="voice-play"', 'data-x="play"')}<button class="icon-btn sm" data-x="rm-audio" aria-label="Remove voice note">${icon("delete")}</button></div>`;
      return `<div class="ed-tools"><button class="btn sm" data-x="rec">${icon("mic")}Record</button>
      <label class="btn sm" style="position:relative">${icon("audio_file")}Attach audio<input type="file" accept="audio/*" data-x="audio" style="position:absolute;inset:0;opacity:0" aria-label="Attach audio"></label></div>`;
    };
    const sheet = openSheet({
      className: "full",
      style: habitVars(h.color),
      dismissible: false,
      html: `<div class="sheet-head" style="margin:0 -12px 8px">
        <button class="icon-btn sm" data-x="close" aria-label="Close">${icon("close")}</button>
        <h2>${entry ? "Edit note" : "New note"}</h2>
        <button class="pill-btn" data-x="save">Save</button></div>
      <div class="ed-meta"><span class="chip habit">${icon(h.icon)}${esc(h.name)}</span>
        <button class="chip" data-x="date">${icon("calendar_month")}<span class="d">${esc(fmtMedium(draft2.date))}</span></button></div>
      <input class="ed-title" placeholder="Title" value="${esc(draft2.title)}" maxlength="120">
      <textarea class="ed-text" placeholder="How did it go? Write about your progress\u2026">${esc(draft2.text)}</textarea>
      ${FEATURES.media ? `<div class="ed-section"><div class="field-label">Photos</div><div class="ed-photos">${photosHTML()}</div></div>
      <div class="ed-section"><div class="field-label">Voice note</div><div class="ed-audio">${audioHTML()}</div></div>` : ""}
      ${entry ? `<button class="btn danger block" style="margin-top:28px" data-x="delete">${icon("delete")}Delete note</button>` : ""}`,
      onMount: (api) => {
        const b = api.body;
        const sync = () => {
          draft2.title = b.querySelector(".ed-title").value.trim();
          draft2.text = b.querySelector(".ed-text").value.trim();
        };
        const drawPhotos = () => {
          b.querySelector(".ed-photos").innerHTML = photosHTML();
        };
        const drawAudio = () => {
          b.querySelector(".ed-audio").innerHTML = audioHTML();
        };
        const dirty = () => {
          sync();
          return entry ? JSON.stringify(draft2) !== JSON.stringify(entry) : !!(draft2.title || draft2.text || draft2.photos.length || draft2.audio);
        };
        b.addEventListener("click", async (e) => {
          const t = e.target.closest("[data-x]");
          if (!t) return;
          const x = t.dataset.x;
          if (x === "close") {
            if (rec || dirty() && !await confirmDialog("Discard this note?", "Your changes will be lost.", "Discard")) return;
            api.close();
          } else if (x === "save") {
            sync();
            if (rec) return toast("Stop the recording first", { icon: "mic" });
            if (!draft2.title && !draft2.text && !draft2.photos.length && !draft2.audio) return toast(FEATURES.media ? "Add some text, a photo or a voice note" : "Write something first", { icon: "edit_note" });
            api.close();
            await actions.saveEntry(draft2);
            toast(entry ? "Note updated" : "Note added to your journal", { icon: "check_circle" });
          } else if (x === "date") {
            const k = await pickDate({ value: draft2.date, max: todayKey(), ws: weekStart(), title: "Note date" });
            if (k) {
              draft2.date = k;
              t.querySelector(".d").textContent = fmtMedium(k);
            }
          } else if (x === "rm-photo") {
            draft2.photos.splice(Number(t.dataset.i), 1);
            drawPhotos();
          } else if (x === "rm-audio") {
            draft2.audio = null;
            drawAudio();
          } else if (x === "play") {
            toggleVoice(`draft-${draft2.id}`, draft2.audio);
          } else if (x === "rec") {
            startRecording(drawAudio, b);
          } else if (x === "rec-stop") {
            rec && rec.stop();
          } else if (x === "delete") {
            if (await confirmDialog("Delete this note?", FEATURES.media ? "Its text, photos and voice note will be removed." : "This note will be removed.")) {
              api.close();
              await actions.deleteEntry(entry.id);
              toast("Note deleted", { icon: "delete" });
            }
          }
        });
        b.addEventListener("change", async (e) => {
          const t = e.target.closest("[data-x]");
          if (!t || !t.files || !t.files.length) return;
          if (t.dataset.x === "photos") {
            const files = [...t.files].slice(0, MAX_PHOTOS - draft2.photos.length);
            for (const f of files) {
              try {
                draft2.photos.push(await compressImage(f));
              } catch {
                toast(`Couldn't read ${f.name}`, { icon: "error" });
              }
            }
            drawPhotos();
          } else if (t.dataset.x === "audio") {
            const f = t.files[0];
            const src = await fileToDataURL(f);
            const a = new Audio(src);
            a.addEventListener("loadedmetadata", () => {
              draft2.audio = { src, duration: Number.isFinite(a.duration) ? a.duration : 0 };
              drawAudio();
            });
            a.addEventListener("error", () => toast("That audio file can't be played", { icon: "error" }));
          }
        });
        if (autoPhoto && FEATURES.media) setTimeout(() => {
          const inp = b.querySelector('[data-x="photos"]');
          inp && inp.click();
        }, 50);
        else if (!entry) setTimeout(() => b.querySelector(".ed-title").focus(), 300);
      },
      onClose: () => {
        if (rec) rec.cancel();
      }
    });
    async function startRecording(draw, body) {
      if (!navigator.mediaDevices || !window.MediaRecorder) return toast("Recording isn't supported here. Attach an audio file instead.", { icon: "mic_off" });
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        return toast("Microphone unavailable. Attach an audio file instead.", { icon: "mic_off", timeout: 3600 });
      }
      const mr = new MediaRecorder(stream);
      const chunks = [];
      const started2 = Date.now();
      let cancelled = false;
      mr.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
      mr.onstop = async () => {
        clearInterval(timer);
        stream.getTracks().forEach((tr) => tr.stop());
        rec = null;
        if (!cancelled && chunks.length) {
          const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
          draft2.audio = { src: await fileToDataURL(blob), duration: (Date.now() - started2) / 1e3 };
        }
        if (!cancelled) draw();
      };
      rec = { stop: () => mr.stop(), cancel: () => {
        cancelled = true;
        mr.state !== "inactive" && mr.stop();
      } };
      mr.start();
      draw();
      const timer = setInterval(() => {
        const el = body.querySelector(".rec-time");
        if (el) el.textContent = fmtDur((Date.now() - started2) / 1e3);
        if (Date.now() - started2 > 5 * 60 * 1e3) mr.stop();
      }, 250);
    }
    return sheet;
  }
  var MAX_PHOTOS;
  var init_entry_editor = __esm({
    "js/components/entry-editor.js"() {
      init_store();
      init_dates();
      init_dom();
      init_overlays();
      init_calendar();
      init_timeline();
      init_config();
      MAX_PHOTOS = 9;
    }
  });

  // js/components/sync.js
  init_api();
  init_store();
  init_dom();
  init_dates();
  init_stats();
  init_overlays();
  var ago = (ms) => {
    const t = timeAgo(ms ? new Date(ms).toISOString() : null);
    return t === "Never" ? "not yet" : t.charAt(0).toLowerCase() + t.slice(1);
  };
  function syncView(st = syncStatus()) {
    if (st.mode === "local") return { icon: "cloud_off", label: "This browser only", sub: "Connect a Google Sheet to sync", tone: "off" };
    const waiting = st.pending ? `${st.pending} change${st.pending === 1 ? "" : "s"} waiting` : "";
    switch (st.state) {
      case "syncing":
        return { icon: "sync", label: "Syncing\u2026", sub: "Google Sheet", tone: "busy" };
      case "pending":
        return { icon: "cloud_upload", label: waiting || "Saving\u2026", sub: "Google Sheet", tone: "busy" };
      case "offline":
        return { icon: "cloud_off", label: "Offline", sub: waiting || "Changes sync when you are back online", tone: "warn" };
      case "error":
        return { icon: "sync_problem", label: "Sync problem", sub: st.error || "Tap to see details", tone: "err" };
      case "synced":
        return { icon: "cloud_done", label: "Synced", sub: ago(st.lastSync), tone: "ok" };
      default:
        return { icon: "cloud", label: "Google Sheet", sub: st.lastSync ? `Synced ${ago(st.lastSync)}` : "Connecting\u2026", tone: "ok" };
    }
  }
  var ic = (v) => icon(v.icon, v.spin ? "spin" : "");
  var sbInner = (v) => `${ic(v)}<span class="sb-sync-txt"><b>${esc(v.label)}</b><small>${esc(v.sub)}</small></span>`;
  function sidebarSyncHTML() {
    const v = syncView();
    return `<button class="sb-sync tone-${v.tone}" data-act="sync-open" data-sync="sb" title="Google Sheet sync">${sbInner(v)}</button>`;
  }
  function headSyncHTML() {
    if (mode() !== "sheets") return "";
    const v = syncView();
    return `<button class="icon-btn sync-ic tone-${v.tone}" data-act="sync-open" data-sync="ic" aria-label="Sync: ${esc(v.label)}">${ic(v)}</button>`;
  }
  function paint() {
    const v = syncView();
    document.querySelectorAll("[data-sync]").forEach((el) => {
      el.className = el.className.replace(/\btone-\w+/, `tone-${v.tone}`);
      if (el.dataset.sync === "sb") el.innerHTML = sbInner(v);
      else {
        el.innerHTML = ic(v);
        el.setAttribute("aria-label", `Sync: ${v.label}`);
      }
    });
  }
  var started = false;
  function startSyncIndicator() {
    if (started) return;
    started = true;
    onSyncStatus(paint);
    setInterval(paint, 3e4);
  }
  function openSyncPanel() {
    return mode() === "sheets" ? managePanel() : connectPanel();
  }
  var STEPS = `<ol class="sync-steps">
  <li>Create a new Google Sheet, open <b>Extensions \u203A Apps Script</b>, paste the file <code>backend/Code.gs</code> and run <b>setup</b> once.</li>
  <li><b>Deploy \u203A New deployment \u203A Web app</b>: execute as <b>Me</b>, access <b>Anyone</b>. Copy the URL ending in <code>/exec</code>.</li>
  <li>In the sheet, open <b>TickOff \u203A Connection details</b> and copy the connection code.</li>
</ol>`;
  function connectPanel() {
    let step = "form";
    let found = null;
    let creds = null;
    let busy2 = "";
    let error = "";
    let codeOrUrl = "";
    let key = "";
    const counts = (c) => {
      const parts2 = [plural(c.habits || 0, "habit"), `${(c.logs || 0).toLocaleString()} days logged`, plural(c.journal || 0, "note")];
      return parts2.join(" \xB7 ");
    };
    const isEmpty = (c) => !c.habits && !c.logs && !c.journal && !c.categories;
    const draw = () => {
      if (step === "choose") {
        const c = found.counts || {};
        const opts = isEmpty(c) ? `<p class="muted sync-p">The sheet is empty. What should it start with?</p>
           <button class="btn primary block" data-x="upload" ${busy2 ? "disabled" : ""}>${icon("cloud_upload")}${busy2 === "upload" ? "Uploading\u2026" : "Upload this browser\u2019s data"}</button>
           <button class="btn block" style="margin-top:10px" data-x="empty" ${busy2 ? "disabled" : ""}>${icon("note_add")}${busy2 === "empty" ? "Setting up\u2026" : "Start empty"}</button>` : `<p class="muted sync-p">The sheet already has data. Which copy do you want to keep?</p>
           <button class="btn primary block" data-x="remote" ${busy2 ? "disabled" : ""}>${icon("cloud_download")}${busy2 === "remote" ? "Loading\u2026" : "Use the sheet\u2019s data"}</button>
           <p class="hint sync-hint">Replaces what is in this browser. Use this on your second device.</p>
           <button class="btn block" style="margin-top:10px" data-x="upload" ${busy2 ? "disabled" : ""}>${icon("cloud_upload")}${busy2 === "upload" ? "Uploading\u2026" : "Replace the sheet with this browser\u2019s data"}</button>`;
        return `<div class="sheet-title">${icon("table_view")}Google Sheet found</div>
        <div class="sync-found">${icon("check_circle")}<div><b>${esc(found.name || "Your sheet")}</b><span>${esc(counts(c))}</span></div></div>
        ${opts}
        ${error ? `<p class="sync-err">${icon("error")}${esc(error)}</p>` : ""}
        <button class="btn ghost block" style="margin-top:10px" data-x="back" ${busy2 ? "disabled" : ""}>Back</button>`;
      }
      const code = decodeCode(codeOrUrl);
      return `<div class="sheet-title">${icon("table_view")}Google Sheet sync</div>
      <p class="muted sync-p">Keep your habits in a Google Sheet you own. Your laptop and phone share the same data, it works offline, and you can open the sheet any time.</p>
      <details class="sync-how"><summary>How to set it up (5 minutes)</summary>${STEPS}<p class="hint">Full guide: <code>backend/SETUP.md</code> in the project.</p></details>
      <form class="sync-form" autocomplete="off">
        <label class="field-label" for="sync-code">Connection code or web app URL</label>
        <input id="sync-code" class="input" name="code" placeholder="TICKOFF1:\u2026 or https://script.google.com/macros/s/\u2026/exec" value="${esc(codeOrUrl)}" spellcheck="false">
        <div class="sync-key" ${code ? "hidden" : ""}>
          <label class="field-label" for="sync-key">Secret key</label>
          <input id="sync-key" class="input" name="key" placeholder="From TickOff \u203A Connection details" value="${esc(key)}" spellcheck="false">
        </div>
        ${code ? `<p class="hint sync-hint">${icon("check")}Connection code recognised</p>` : ""}
        ${error ? `<p class="sync-err">${icon("error")}${esc(error)}</p>` : ""}
        <button class="btn primary block" style="margin-top:14px" ${busy2 ? "disabled" : ""}>${icon("link")}${busy2 ? "Checking\u2026" : "Check connection"}</button>
      </form>`;
    };
    openSheet({
      html: draw(),
      className: "sync-sheet",
      onMount: (ui) => {
        const b = ui.body;
        const redraw = () => {
          b.innerHTML = draw();
        };
        b.addEventListener("input", (e) => {
          if (e.target.name === "code") {
            const had = !!decodeCode(codeOrUrl);
            codeOrUrl = e.target.value;
            if (had !== !!decodeCode(codeOrUrl)) {
              const pos = e.target.selectionStart;
              redraw();
              const inp = b.querySelector("#sync-code");
              inp.focus();
              inp.setSelectionRange(pos, pos);
            }
          }
          if (e.target.name === "key") key = e.target.value;
        });
        b.addEventListener("submit", async (e) => {
          e.preventDefault();
          const code = decodeCode(codeOrUrl);
          const c = code || { url: codeOrUrl.trim(), token: key.trim() };
          busy2 = "check";
          error = "";
          redraw();
          try {
            found = await testConnection(c.url, c.token);
            creds = c;
            step = "choose";
          } catch (err) {
            error = err.message;
          }
          busy2 = "";
          redraw();
        });
        b.addEventListener("click", async (e) => {
          const x = e.target.closest("[data-x]");
          if (!x) return;
          const a = x.dataset.x;
          if (a === "back") {
            step = "form";
            error = "";
            redraw();
            return;
          }
          if (a === "upload" && found && !isEmpty(found.counts || {})) {
            const ok = await openDialog({ title: "Replace the sheet?", message: "Everything in the Google Sheet will be replaced by the data in this browser.", actions: [{ label: "Replace the sheet", value: true, kind: "danger" }, { label: "Cancel", value: false, kind: "ghost" }] });
            if (!ok) return;
          }
          busy2 = a;
          error = "";
          redraw();
          try {
            await actions.connectSheet({ ...creds, initial: a, name: found.name, sheetUrl: found.sheetUrl });
            ui.close();
            toast("Connected to your Google Sheet", { icon: "cloud_done" });
          } catch (err) {
            busy2 = "";
            error = err.message;
            redraw();
          }
        });
      }
    });
  }
  function managePanel() {
    let busy2 = "";
    const draw = () => {
      const st = syncStatus();
      const v = syncView(st);
      const c = connection() || {};
      return `<div class="sheet-title">${icon("table_view")}Google Sheet sync</div>
      <div class="sync-state tone-${v.tone}">${ic(v)}<div><b>${esc(v.label)}</b><span>${esc(v.sub)}</span></div></div>
      ${st.state === "error" && st.error ? `<p class="sync-err">${icon("error")}${esc(st.error)}</p>` : ""}
      <div class="group" style="margin:14px 0">
        <div class="item"><span class="lead">${icon("table_view")}</span><div class="txt"><div class="ttl">${esc(c.name || "Your Google Sheet")}</div><div class="sub">Connected ${esc(ago(c.connectedAt))}</div></div>
          ${c.sheetUrl ? `<a class="icon-btn sm" href="${esc(c.sheetUrl)}" target="_blank" rel="noopener" aria-label="Open the sheet">${icon("open_in_new")}</a>` : ""}</div>
        <div class="item"><span class="lead">${icon("history")}</span><div class="txt"><div class="ttl">Last synced</div><div class="sub">${esc(st.lastSync ? ago(st.lastSync) : "not yet")}</div></div></div>
        <div class="item"><span class="lead">${icon("cloud_upload")}</span><div class="txt"><div class="ttl">Waiting to send</div><div class="sub">${st.pending ? plural(st.pending, "change") : "Nothing, all saved"}</div></div></div>
      </div>
      <button class="btn primary block" data-x="sync" ${busy2 ? "disabled" : ""}>${icon("sync")}${busy2 === "sync" ? "Syncing\u2026" : "Sync now"}</button>
      <div class="row" style="margin-top:10px">
        <button class="btn block" data-x="code">${icon("devices")}Connect another device</button>
        ${c.sheetUrl ? `<a class="btn block" href="${esc(c.sheetUrl)}" target="_blank" rel="noopener">${icon("open_in_new")}Open sheet</a>` : ""}
      </div>
      <div class="sync-codebox" hidden>
        <p class="hint">Paste this code on your other device in Settings \u203A Google Sheet sync. It contains your secret key, so share it only with yourself.</p>
        <textarea class="input" readonly rows="3">${esc(connectionCode())}</textarea>
        <button class="btn block" data-x="copy">${icon("content_copy")}Copy code</button>
      </div>
      <button class="btn ghost block danger-txt" style="margin-top:10px" data-x="disconnect" ${busy2 ? "disabled" : ""}>${icon("link_off")}Disconnect</button>`;
    };
    let off = null;
    openSheet({
      html: draw(),
      className: "sync-sheet",
      onClose: () => off && off(),
      onMount: (ui) => {
        const b = ui.body;
        const redraw = () => {
          const open = !b.querySelector(".sync-codebox")?.hidden;
          b.innerHTML = draw();
          if (open) b.querySelector(".sync-codebox").hidden = false;
        };
        off = onSyncStatus(() => {
          if (mode() === "sheets") redraw();
        });
        b.addEventListener("click", async (e) => {
          const x = e.target.closest("[data-x]");
          if (!x) return;
          const a = x.dataset.x;
          if (a === "sync") {
            busy2 = "sync";
            redraw();
            try {
              await actions.syncNow();
              toast("Up to date", { icon: "cloud_done" });
            } catch (err) {
              toast(err.message, { icon: "sync_problem", timeout: 4200 });
            }
            busy2 = "";
            redraw();
          }
          if (a === "code") {
            const box = b.querySelector(".sync-codebox");
            box.hidden = !box.hidden;
            if (!box.hidden) box.querySelector("textarea").select();
          }
          if (a === "copy") {
            try {
              await navigator.clipboard.writeText(connectionCode());
              toast("Code copied", { icon: "content_copy" });
            } catch {
              b.querySelector(".sync-codebox textarea").select();
              toast("Press Ctrl+C to copy", { icon: "content_copy" });
            }
          }
          if (a === "disconnect") {
            const v = await openDialog({
              title: "Disconnect the Google Sheet?",
              message: "The sheet keeps all your data. This browser stops syncing with it.",
              actions: [
                { label: "Disconnect, keep a copy here", value: "keep", kind: "primary" },
                { label: "Disconnect and clear this browser", value: "clear", kind: "danger" },
                { label: "Cancel", value: null, kind: "ghost" }
              ]
            });
            if (!v) return;
            off && off();
            await actions.disconnectSheet({ keepCopy: v === "keep" });
            if (v === "clear") await actions.resetData("empty");
            ui.close();
            toast("Disconnected. Data now stays in this browser.", { icon: "link_off" });
          }
        });
      }
    });
  }

  // js/main.js
  init_store();

  // js/core/router.js
  var listeners2 = [];
  var stack2 = [];
  var parse = (hash) => (hash || "").replace(/^#/, "") || "home";
  var current = () => parse(location.hash);
  function onRoute(fn) {
    listeners2.push(fn);
  }
  function handle(replace = false) {
    const name = current();
    let dir = "forward";
    if (replace) {
      stack2[stack2.length ? stack2.length - 1 : 0] = name;
      dir = "none";
    } else if (stack2[stack2.length - 2] === name) {
      stack2.pop();
      dir = "back";
    } else if (stack2[stack2.length - 1] !== name) {
      stack2.push(name);
    } else {
      dir = "none";
    }
    listeners2.forEach((fn) => fn(name, dir));
  }
  function go(name, { replace = false } = {}) {
    if (current() === name) return;
    if (replace) {
      history.replaceState(null, "", `#${name}`);
      handle(true);
    } else {
      location.hash = name;
    }
  }
  function back(fallback = "home") {
    if (stack2.length > 1) history.back();
    else go(fallback, { replace: true });
  }
  function startRouter() {
    stack2 = [current()];
    addEventListener("hashchange", () => handle(false));
    listeners2.forEach((fn) => fn(current(), "none"));
  }

  // js/core/theme.js
  init_dom();
  var media = matchMedia("(prefers-color-scheme: light)");
  function applyTheme(settings) {
    const root = document.documentElement;
    const mode3 = settings.theme === "system" ? media.matches ? "light" : "dark" : settings.theme || "dark";
    let accent = settings.accent || "#FFDB0D";
    if (mode3 === "light" && accent.toUpperCase() === "#FFFFFF") accent = "#121212";
    root.dataset.theme = mode3;
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--on-accent", onColor(accent));
    const meta2 = document.querySelector('meta[name="theme-color"]');
    if (meta2) meta2.content = mode3 === "light" ? "#F5F5F3" : "#000000";
  }
  function watchSystemTheme(getSettings) {
    media.addEventListener("change", () => applyTheme(getSettings()));
  }

  // js/core/reminders.js
  init_store();
  init_stats();
  init_dates();
  var fired = /* @__PURE__ */ new Set();
  var pad2 = (n) => String(n).padStart(2, "0");
  function startReminders(onRemind) {
    const tick2 = () => {
      if (!state.ready || !state.settings.reminders) return;
      const now = /* @__PURE__ */ new Date();
      const hhmm = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
      const k = todayKey();
      for (const h of activeHabits()) {
        for (const r of h.reminders || []) {
          const key = `${h.id}|${k}|${r}`;
          if (r !== hhmm || fired.has(key)) continue;
          fired.add(key);
          if (!isDueOn(h, state.logs, k, weekStart())) continue;
          onRemind(h);
          try {
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification(h.name, { body: "Time to tick it off.", tag: key });
            }
          } catch {
          }
        }
      }
    };
    setInterval(tick2, 15e3);
    tick2();
  }

  // js/main.js
  init_dom();
  init_overlays();

  // js/components/habit-ui.js
  init_store();
  init_stats();
  init_dates();
  init_dom();

  // js/components/charts.js
  init_dates();
  init_stats();
  function ring(p, { size = 46, stroke = 3.6, color = null } = {}) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const v = Math.max(0, Math.min(1, p || 0));
    const style2 = color ? ` style="stroke:${color}"` : "";
    return `<svg class="ring-svg" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle class="trk" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
    ${v > 1e-3 ? `<circle class="bar" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - v)).toFixed(2)}"${style2}/>` : ""}
  </svg>`;
  }
  var pt = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy - r * Math.sin(deg * Math.PI / 180)];
  function arc(cx, cy, r, a0, a1) {
    const [x0, y0] = pt(cx, cy, r, a0);
    const [x1, y1] = pt(cx, cy, r, a1);
    const large = Math.abs(a0 - a1) > 180 ? 1 : 0;
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }
  function needle(cx, cy, len, deg, base = 8) {
    const [tx, ty] = pt(cx, cy, len, deg);
    const [ax, ay] = pt(cx, cy, base, deg + 90);
    const [bx, by] = pt(cx, cy, base, deg - 90);
    return `<path d="M${ax.toFixed(2)} ${ay.toFixed(2)} L${tx.toFixed(2)} ${ty.toFixed(2)} L${bx.toFixed(2)} ${by.toFixed(2)} Z" fill="var(--text-3)"/>
    <circle cx="${cx}" cy="${cy}" r="${base + 1}" fill="var(--text-3)"/>`;
  }
  var SCORE_BANDS = [
    { max: 33.34, color: "#E5534B", a0: 196, a1: 140 },
    { max: 66.67, color: "#E2B24C", a0: 128, a1: 52 },
    { max: 101, color: "#3FA266", a0: 40, a1: -16 }
  ];
  var bandColor = (score) => SCORE_BANDS.find((b) => score < b.max).color;
  function bigGauge(score) {
    const cx = 170;
    const cy = 158;
    const r = 118;
    const sw = 30;
    const active = SCORE_BANDS.find((b) => score < b.max);
    const segs = SCORE_BANDS.map((b) => `<path d="${arc(cx, cy, r, b.a0, b.a1)}" fill="none" stroke-width="${sw}" stroke-linecap="round"
    stroke="${b === active ? b.color : `color-mix(in srgb, ${b.color} 42%, var(--surface))`}"/>`).join("");
    const deg = 196 - Math.max(0, Math.min(100, score)) / 100 * 212;
    return `<svg class="gauge-big" viewBox="0 0 340 214" role="img" aria-label="Score ${score.toFixed(1)} out of 100">${segs}${needle(cx, cy, r * 0.8, deg, 9)}</svg>`;
  }
  function smallGauge(p, color) {
    const cx = 66;
    const cy = 68;
    const r = 50;
    const sw = 14;
    const a0 = 150;
    const a1 = 30;
    const v = Math.max(0, Math.min(1, p));
    const end = a0 - (a0 - a1) * v;
    return `<svg viewBox="0 0 132 80" aria-hidden="true">
    <path d="${arc(cx, cy, r, a0, a1)}" fill="none" stroke="color-mix(in srgb, ${color} 18%, var(--surface))" stroke-width="${sw}" stroke-linecap="butt"/>
    ${v > 5e-3 ? `<path d="${arc(cx, cy, r, a0, end)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="butt"/>` : ""}
    ${needle(cx, cy, r + 2, end, 5)}
  </svg>`;
  }
  function heatmap(h, logs, today2, ws, cols) {
    const lastWeek = weekStartOf(today2, ws);
    const first = addDays(lastWeek, -7 * (cols - 1));
    let out = "";
    for (let c = 0; c < cols; c++) {
      const wk = addDays(first, c * 7);
      for (let r = 0; r < 7; r++) {
        const k = addDays(wk, r);
        if (k > today2) {
          out += '<i class="x"></i>';
          continue;
        }
        if (k < h.startDate) {
          out += '<i class="pre"></i>';
          continue;
        }
        const p = progressOf(h, getVal(logs, h.id, k));
        if (p >= 1) out += '<i class="on"></i>';
        else if (p > 0 && h.type !== "quit") out += `<i style="background:color-mix(in srgb, var(--c) ${Math.round(18 + p * 60)}%, var(--surface))"></i>`;
        else out += `<i${isScheduled(h, k) ? "" : ' class="pre"'}></i>`;
      }
    }
    return out;
  }

  // js/components/habit-ui.js
  init_overlays();
  init_calendar();

  // js/components/feedback.js
  var canvas = null;
  var ctx = null;
  var parts = [];
  var raf = 0;
  function ensureCanvas() {
    if (canvas) return;
    canvas = document.getElementById("confetti");
    ctx = canvas.getContext("2d");
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    addEventListener("resize", fit);
  }
  function tick() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.vy += 0.32;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 1;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 30);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!parts.length) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  var reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function confetti(x = innerWidth / 2, y = innerHeight / 2, colors = ["#FFDB0D", "#FA4D56", "#00A878", "#4AB3D4", "#B45CF0", "#FFFFFF"], count = 70) {
    if (reduced()) return;
    ensureCanvas();
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 4 + Math.random() * 8;
      parts.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 6,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        color: colors[i % colors.length],
        round: Math.random() < 0.25,
        life: 70 + Math.random() * 40
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function confettiRain(colors) {
    if (reduced()) return;
    for (let i = 0; i < 5; i++) setTimeout(() => confetti(Math.random() * innerWidth, -10, colors, 26), i * 120);
  }
  var audio = null;
  function chime() {
    try {
      audio || (audio = new (window.AudioContext || window.webkitAudioContext)());
      const now = audio.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = audio.createOscillator();
        const g = audio.createGain();
        o.type = "triangle";
        o.frequency.value = f;
        g.gain.setValueAtTime(0, now + i * 0.09);
        g.gain.linearRampToValueAtTime(0.18, now + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-4, now + i * 0.09 + 0.6);
        o.connect(g).connect(audio.destination);
        o.start(now + i * 0.09);
        o.stop(now + i * 0.09 + 0.65);
      });
    } catch {
    }
  }
  function vibrate(ms = 12) {
    try {
      navigator.vibrate && navigator.vibrate(ms);
    } catch {
    }
  }

  // js/components/habit-ui.js
  var popKey = null;
  function checkButton(h, k, act = "tap") {
    const v = valueOf(h.id, k);
    const p = progressOf(h, v);
    const locked = k > todayKey() || k < h.startDate ? " locked" : "";
    const pop = popKey === `${h.id}|${k}` ? " pop" : "";
    const attrs = `data-act="${act}" data-id="${h.id}" data-date="${k}"`;
    let cls = "";
    let inner = icon("check");
    let label = `Mark ${h.name} done`;
    if (h.type === "quit") {
      cls = v > 0 ? "quit done" : "quit";
      inner = icon("close");
      label = v > 0 ? "Remove slip" : "Log a slip";
    } else if (p >= 1) {
      cls = "done";
      label = `Undo ${h.name}`;
    } else if (h.type === "count" || h.type === "measure" && p > 0) {
      cls = "ringed";
      inner = ring(p, { size: 42, stroke: 3.2 }) + icon("add");
      label = h.type === "count" ? `Add one ${h.unit || ""}` : "Log amount";
    } else if (h.type === "measure") {
      cls = "plus";
      inner = icon("add");
      label = "Log amount";
    } else if (h.checklist && h.checklist.length) {
      const n = checksOf(h.id, k).length;
      if (n) {
        cls = "ringed";
        inner = ring(n / h.checklist.length, { size: 42, stroke: 3.2 }) + icon("check");
      }
      label = "Open checklist";
    }
    return `<button class="chk ${cls}${locked}${pop}" ${attrs} aria-label="${esc(label)}">${inner}</button>`;
  }
  function markDone(h, k, el) {
    popKey = `${h.id}|${k}`;
    setTimeout(() => {
      popKey = null;
    }, 600);
    vibrate(15);
    return el && el.isConnected ? el.getBoundingClientRect() : null;
  }
  function celebrate(h, k, rect, wasPerfect) {
    if (state.settings.confetti && rect) {
      confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, [h.color, "#FFFFFF", h.color, "#FFDB0D"], 46);
    }
    const now = dayProgress(activeHabits(), state.logs, k, weekStart());
    if (!wasPerfect && now.perfect && k === todayKey()) {
      if (state.settings.confetti) confettiRain();
      toast("Perfect day! Every habit ticked off", { icon: "star" });
    }
  }
  async function tapHabit(id3, k, el) {
    const h = habitById(id3);
    if (!h) return;
    if (k > todayKey()) return toast("You can't log a future day", { icon: "schedule" });
    if (k < h.startDate) return toast(`${h.name} starts on ${fmtMedium(h.startDate)}`, { icon: "event" });
    const v = valueOf(h.id, k);
    const wasDone = isDone(h, v);
    const wasPerfect = dayProgress(activeHabits(), state.logs, k, weekStart()).perfect;
    if (h.type === "quit") {
      if (v > 0) {
        await actions.setLog(h.id, k, 0);
        toast("Slip removed", { icon: "undo" });
        return;
      }
      const ok = await confirmDialog("Log a slip?", `This resets your <b>${esc(h.name)}</b> streak. Tomorrow is a fresh start.`, "Log slip");
      if (ok) {
        await actions.setLog(h.id, k, 1);
        toast("Slip logged", { icon: "close", action: "Undo", onAction: () => actions.setLog(h.id, k, 0) });
      }
      return;
    }
    if (h.type === "measure") return valueSheet(h, k, el);
    if (h.type === "yesno" && h.checklist && h.checklist.length) return checklistSheet(h, k, el);
    let next;
    if (h.type === "count") next = wasDone ? 0 : v + 1;
    else next = wasDone ? 0 : 1;
    const finishing = !wasDone && isDone(h, next);
    const rect = finishing ? markDone(h, k, el) : null;
    await actions.setLog(h.id, k, next);
    if (finishing) celebrate(h, k, rect, wasPerfect);
    if (h.type === "count" && wasDone) toast(`${h.name} reset to 0`, { icon: "restart_alt", action: "Undo", onAction: () => actions.setLog(h.id, k, v) });
  }
  function valueSheet(h, k, el) {
    const v = getVal(state.logs, h.id, k);
    const wasPerfect = dayProgress(activeHabits(), state.logs, k, weekStart()).perfect;
    const quick = h.type === "count" ? [1, 2, 5] : [Math.round(h.target * 0.1), Math.round(h.target * 0.25), Math.round(h.target * 0.5)].filter((x) => x > 0);
    openSheet({
      style: habitVars(h.color),
      html: `<div class="sheet-title">${icon(h.icon)}<span class="grow">${esc(h.name)}</span></div>
      <p class="muted" style="margin:-8px 0 16px">${esc(fmtLong(k))} \xB7 Goal ${fmtNum(h.target)} ${esc(h.unit)}</p>
      <form>
        <div class="row"><input class="input big grow" name="v" type="number" inputmode="decimal" step="any" min="0" value="${v || ""}" placeholder="0">
        <span class="muted" style="font-size:16px">${esc(h.unit)}</span></div>
        <div class="chips" style="margin-top:12px">
          ${quick.map((q) => `<button type="button" class="chip" data-add="${q}">+${fmtNum(q)}</button>`).join("")}
          <button type="button" class="chip" data-set="${h.target}">${icon("flag")}Goal</button>
          <button type="button" class="chip" data-set="0">Clear</button>
        </div>
        <button class="btn primary block" style="margin-top:20px">Save</button>
      </form>`,
      onMount: (api) => {
        const f = api.body.querySelector("form");
        const inp = f.querySelector("input");
        setTimeout(() => inp.focus(), 280);
        f.addEventListener("click", (e) => {
          const a = e.target.closest("[data-add]");
          const s = e.target.closest("[data-set]");
          if (a) inp.value = (Number(inp.value) || 0) + Number(a.dataset.add);
          if (s) inp.value = s.dataset.set === "0" ? "" : s.dataset.set;
        });
        f.addEventListener("submit", async (e) => {
          e.preventDefault();
          const n = Math.max(0, Number(inp.value) || 0);
          api.close();
          const finishing = !isDone(h, v) && isDone(h, n);
          const rect = finishing ? markDone(h, k, el) : null;
          await actions.setLog(h.id, k, n);
          if (finishing) celebrate(h, k, rect, wasPerfect);
        });
      }
    });
  }
  function checklistSheet(h, k, el) {
    const wasPerfect = dayProgress(activeHabits(), state.logs, k, weekStart()).perfect;
    const body = () => {
      const done2 = checksOf(h.id, k);
      return `<div class="sheet-title">${icon(h.icon)}<span class="grow">${esc(h.name)}</span><span class="muted small">${done2.length}/${h.checklist.length}</span></div>
      <p class="muted" style="margin:-8px 0 12px">${esc(fmtLong(k))}</p>
      <div class="checklist-card" style="margin:0">${h.checklist.map((it) => `
        <button class="cl-row ${done2.includes(it.id) ? "on" : ""}" data-item="${it.id}"><span class="cl-box">${done2.includes(it.id) ? icon("check") : ""}</span><span class="grow">${esc(it.text)}</span></button>`).join("")}</div>
      <div class="row" style="margin-top:16px"><button class="btn block" data-all="1">${icon("done_all")}Tick all</button><button class="btn block" data-all="0">Clear</button></div>`;
    };
    const s = openSheet({
      style: habitVars(h.color),
      html: body(),
      onMount: (api) => {
        api.body.onclick = async (e) => {
          const it = e.target.closest("[data-item]");
          const all = e.target.closest("[data-all]");
          if (!it && !all) return;
          const before = checksOf(h.id, k);
          let ids;
          if (all) ids = all.dataset.all === "1" ? h.checklist.map((c) => c.id) : [];
          else ids = before.includes(it.dataset.item) ? before.filter((x) => x !== it.dataset.item) : [...before, it.dataset.item];
          const finishing = ids.length === h.checklist.length && before.length !== h.checklist.length;
          const rect = finishing ? markDone(h, k, el) : null;
          await actions.setChecklist(h.id, k, ids);
          api.body.innerHTML = body();
          if (finishing) {
            celebrate(h, k, rect, wasPerfect);
            setTimeout(() => s.close(), 350);
          }
        };
      }
    });
  }
  function backdateSheet(h) {
    const isOn = (k) => h.type === "quit" ? k >= h.startDate && k <= todayKey() && !getVal(state.logs, h.id, k) : isDone(h, getVal(state.logs, h.id, k));
    const cal = openCalendarSheet({
      title: h.name,
      color: h.color,
      ws: weekStart(),
      isOn,
      isOff: (k) => k > todayKey(),
      legend: h.type === "quit" ? "Clean day (tap to log a slip)" : "Completed",
      onDay: async (k, refresh2) => {
        if (k < h.startDate) {
          const ok = await confirmDialog("Start earlier?", `${esc(h.name)} starts on ${fmtMedium(h.startDate)}. Move the start date to ${fmtMedium(k)}?`, "Move start date", "primary");
          if (!ok) return;
          await actions.saveHabit({ ...h, startDate: k });
        }
        const v = getVal(state.logs, h.id, k);
        if (h.type === "quit") await actions.setLog(h.id, k, v > 0 ? 0 : 1);
        else if (h.type === "count" || h.type === "measure") {
          cal.close();
          valueSheet(h, k);
          return;
        } else if (h.checklist && h.checklist.length) await actions.setChecklist(h.id, k, isDone(h, v) ? [] : h.checklist.map((c) => c.id));
        else await actions.setLog(h.id, k, isDone(h, v) ? 0 : 1);
        refresh2();
      }
    });
    return cal;
  }
  async function habitMenu(h) {
    const choice = await optionSheet({
      title: h.name,
      options: [
        { value: "open", label: "Open habit", icon: "open_in_new" },
        { value: "note", label: "Add a note", icon: "note_add" },
        { value: "calendar", label: "Log another day", icon: "calendar_month" },
        { value: "stats", label: "Statistics", icon: "insert_chart" },
        { value: "edit", label: "Edit habit", icon: "edit" },
        { value: "archive", label: "Archive", icon: "archive" },
        { value: "delete", label: "Delete", icon: "delete", danger: true }
      ]
    });
    if (!choice) return;
    if (choice === "open") go(`habit-${h.id}`);
    if (choice === "note") {
      const { openEntryEditor: openEntryEditor2 } = await Promise.resolve().then(() => (init_entry_editor(), entry_editor_exports));
      openEntryEditor2({ habitId: h.id });
    }
    if (choice === "calendar") backdateSheet(h);
    if (choice === "stats") go(`stats-${h.id}`);
    if (choice === "edit") go(`edit-${h.id}`);
    if (choice === "archive") archiveHabit(h);
    if (choice === "delete") deleteHabit2(h);
  }
  async function archiveHabit(h) {
    await actions.archiveHabit(h.id, true);
    toast(`${h.name} archived`, { icon: "archive", action: "Undo", onAction: () => actions.archiveHabit(h.id, false) });
  }
  async function deleteHabit2(h, after) {
    const ok = await confirmDialog(`Delete ${h.name}?`, "All check-ins, streaks and journal notes for this habit will be removed. This can't be undone. Archive it instead to keep the history.");
    if (!ok) return false;
    await actions.deleteHabit(h.id);
    toast("Habit deleted", { icon: "delete" });
    after && after();
    return true;
  }

  // js/main.js
  init_entry_editor();
  init_timeline();
  init_api();

  // js/components/sidebar.js
  init_store();
  init_stats();
  init_achievements();
  init_dom();
  init_config();
  var NAV = [
    { to: "home", act: "tab", icon: "dashboard", label: "Today" },
    { to: "journal", act: "tab", icon: "article", label: "Journal" },
    { to: "score", act: "go", icon: "speed", label: "Habit Score" },
    { to: "achievements", act: "go", icon: "trophy", label: "Achievements" },
    { to: "wrapped", act: "go", icon: "auto_awesome_motion", label: `Wrapped ${(/* @__PURE__ */ new Date()).getFullYear()}` },
    { to: "share", act: "go", icon: "share", label: "Share progress" },
    { to: "widgets", act: "go", icon: "widgets", label: "Widgets" }
  ];
  var FOOT = [
    { to: "categories", icon: "category", label: "Categories" },
    { to: "archive", icon: "archive", label: "Archive" },
    { to: "app-settings", icon: "settings", label: "Settings" }
  ];
  function badge(to) {
    const t = today();
    const habits = activeHabits();
    if (to === "home") {
      const n = habits.filter((h) => isDueOn(h, state.logs, t, weekStart())).length;
      return n ? String(n) : "";
    }
    if (to === "journal") return state.entries.length ? String(state.entries.length) : "";
    if (to === "score") return habits.length ? overallScore(habits, state.logs, t).toFixed(0) : "";
    if (to === "achievements") return `${ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length}/${ACHIEVEMENTS.length}`;
    return "";
  }
  function sidebarHTML(route) {
    const t = today();
    const habitRoute = /^(habit|stats|edit)-(.+)$/.exec(route);
    const activeId = habitRoute && habitRoute[2];
    const top = route.startsWith("share") ? "share" : route;
    const nav = NAV.map((n) => `<button class="sb-item${top === n.to ? " on" : ""}" data-act="${n.act}" data-to="${n.to}">${icon(n.icon)}<span>${esc(n.label)}</span><span class="sb-badge">${badge(n.to)}</span></button>`).join("");
    const habits = activeHabits().map((h) => {
      const v = valueOf(h.id, t);
      const done2 = h.type === "quit" ? v > 0 : isDone(h, v);
      return `<div class="sb-habit${activeId === h.id ? " on" : ""}" style="${habitVars(h.color)}">
      <button class="sb-hmain" data-act="open-habit" data-id="${h.id}" data-long="habit">${icon(h.icon)}<span class="grow">${esc(h.name)}</span></button>
      <button class="sb-tick${done2 ? " done" : ""}${h.type === "quit" ? " quit" : ""}" data-act="tap" data-id="${h.id}" data-date="${t}" aria-label="${h.type === "quit" ? "Log a slip for" : "Tick"} ${esc(h.name)}">${icon(h.type === "quit" ? "close" : "check")}</button>
    </div>`;
    }).join("");
    return `<div class="sb-brand"><span class="sb-logo-wrap"><span class="sb-logo">${icon("check")}</span>${headSyncHTML()}</span><div><b>${esc(APP.name)}</b><small>${esc(APP.tagline)}</small></div></div>
    <button class="btn primary sb-new" data-act="go" data-to="new-habit" title="New habit (N)">${icon("add")}New habit<kbd class="sb-kbd">N</kbd></button>
    <nav class="sb-nav" aria-label="Main">${nav}</nav>
    <div class="sb-label"><span>Habits</span><button class="icon-btn sm" data-act="go" data-to="manage-habits" aria-label="Manage habits">${icon("tune")}</button></div>
    <div class="sb-habits">${habits || '<p class="sb-empty">No habits yet</p>'}</div>
    <div class="sb-foot">
      ${sidebarSyncHTML()}
      ${state.settings.premium ? "" : `<button class="sb-ult" data-act="go" data-to="ultimate">${icon("workspace_premium")}<span><b>Get Ultimate</b><small>Unlock every feature</small></span></button>`}
      ${FOOT.map((n) => `<button class="sb-item${route === n.to ? " on" : ""}" data-act="go" data-to="${n.to}">${icon(n.icon)}<span>${esc(n.label)}</span></button>`).join("")}
      <button class="sb-item" data-act="theme-toggle">${icon(document.documentElement.dataset.theme === "light" ? "dark_mode" : "light_mode")}<span>${document.documentElement.dataset.theme === "light" ? "Dark mode" : "Light mode"}</span></button>
    </div>`;
  }

  // js/core/layout.js
  var desk = matchMedia("(min-width: 1024px)");
  var rail = matchMedia("(min-width: 1280px)");
  var isDesktop = () => desk.matches;
  var hasRail = () => rail.matches;
  function onBreakpoint(fn) {
    desk.addEventListener("change", fn);
    rail.addEventListener("change", fn);
  }

  // js/screens/home.js
  init_config();
  init_store();
  init_stats();
  init_dates();
  init_dom();
  init_achievements();
  init_overlays();
  init_entry_editor();
  init_config();
  var VIEW_ICON = { streak: "view_list", list: "view_agenda", agenda: "view_agenda" };
  function homeHeader(sel, { circle = false, extra = "", menuAct = "view-menu", menuIcon } = {}) {
    const { lead, rest } = headerParts(sel, today());
    const c = circle ? " circle" : "";
    const isToday = sel === today();
    return `<header class="home-head">
    <h1 class="home-title">${isToday ? `${esc(lead)} <span class="muted">${esc(rest)}</span>` : `<button data-act="jump-today" aria-label="Back to today">${esc(lead)} <span class="muted">${esc(rest)}</span></button>`}</h1>
    <div class="head-actions">${headSyncHTML()}${extra}
      <button class="icon-btn${c}" data-act="${menuAct}" aria-label="Change view">${icon(menuIcon || VIEW_ICON[state.settings.homeView] || "view_list")}</button>
      <button class="icon-btn${c}" data-act="go" data-to="app-settings" aria-label="Settings">${icon("settings")}</button>
    </div></header>`;
  }
  function weekStrip(sel, habits) {
    const ws = weekStart();
    const t = today();
    const start = weekStartOf(sel, ws);
    let out = "";
    for (let i = 0; i < 7; i++) {
      const k = addDays(start, i);
      const p = k > t ? 0 : dayProgress(habits, state.logs, k, ws).value;
      out += `<div class="wday${k === t ? " today" : ""}${k === sel ? " sel" : ""}${k > t ? " future" : ""}">
      <span class="lbl">${DOW[dow(k)]}</span>
      <button class="rbtn" data-act="select-date" data-date="${k}" aria-label="${esc(fmtLong(k))}, ${Math.round(p * 100)}% done">${ring(p)}<span>${dayNum(k)}</span></button></div>`;
    }
    return `<div class="week" data-swipe="week">${out}</div>`;
  }
  function emptyState() {
    return `<div class="empty"><div class="art">${icon("task_alt")}</div>
    <h2>Start your first habit</h2>
    <p>Small things, done daily. Tap + to add a habit, or explore the app with sample data.</p>
    <div class="row"><button class="btn primary" data-act="go" data-to="new-habit">${icon("add")}Add habit</button>
    <button class="btn" data-act="load-sample">Load sample habits</button></div></div>`;
  }
  function heatCols() {
    const w = Math.min(document.getElementById("view").clientWidth || 390, 760);
    return Math.max(8, Math.floor((w - 60 + 4.5) / 15));
  }
  function streakView(habits, sel) {
    const ws = weekStart();
    const cols = isDesktop() ? 44 : heatCols();
    return `<div class="cards">${habits.map((h) => `<article class="hcard" style="${habitVars(h.color)}">
    <div class="hcard-top">
      <div class="hicon" data-act="open-habit" data-id="${h.id}" data-long="habit">${icon(h.icon)}</div>
      <div class="htext" data-act="open-habit" data-id="${h.id}" data-long="habit"><div class="hname">${esc(h.name)}</div><div class="hsub">${esc(subtitle(h, state.logs, sel, ws))}</div></div>
      <button class="tint-btn" data-act="add-note" data-id="${h.id}" aria-label="Add a note to ${esc(h.name)}">${icon("note_add")}</button>
      ${checkButton(h, sel)}
    </div>
    <div class="heat-wrap" data-act="open-habit" data-id="${h.id}" data-long="habit" aria-hidden="true"><div class="heat">${heatmap(h, state.logs, today(), ws, cols)}</div></div>
  </article>`).join("")}</div>`;
  }
  function listView(habits, sel) {
    const t = today();
    const ws = weekStart();
    const earliest2 = habits.reduce((m, h) => h.startDate < m ? h.startDate : m, t);
    const span = Math.min(120, Math.max(14, diffDays(earliest2, t) + 1));
    const days = Array.from({ length: span }, (_, i) => addDays(t, i - span + 1));
    const names = habits.map((h) => `<button class="lv-pill" data-act="open-habit" data-id="${h.id}" data-long="habit"><span>${esc(h.name)}</span></button>`).join("");
    const cols = days.map((k) => {
      const p = dayProgress(habits, state.logs, k, ws).value;
      let col = `<div class="lv-dlabel${k === t ? " today" : ""}">${DOW[dow(k)]}</div>
      <div class="lv-ring wday${k === sel ? " sel" : ""}"><button class="rbtn" data-act="select-date" data-date="${k}" aria-label="${esc(fmtLong(k))}">${ring(p, { size: 38, stroke: 3.2 })}<span>${dayNum(k)}</span></button></div>`;
      for (const h of habits) {
        const v = getVal(state.logs, h.id, k);
        const pr = progressOf(h, v);
        let cls = "lv-cell";
        let style2 = habitVars(h.color);
        if (k < h.startDate) cls += " pre";
        else if (pr >= 1) cls += " on";
        else if (pr > 0 && h.type !== "quit") style2 += `;background:color-mix(in srgb, var(--c) ${Math.round(18 + pr * 60)}%, var(--surface))`;
        else if (!isScheduled(h, k)) cls += " na";
        col += `<button class="${cls}" style="${style2}" data-act="tap" data-id="${h.id}" data-date="${k}" aria-label="${esc(h.name)}, ${esc(fmtLong(k))}${pr >= 1 ? ", done" : ""}"></button>`;
      }
      return col;
    }).join("");
    return `<div class="lv">
    <div class="lv-names"><div class="lv-spacer"></div><div class="lv-pill head">Habits</div>${names}</div>
    <div class="lv-days hscroll" data-keep="lv" data-end>
      <div class="lv-grid" style="--rows:${habits.length}">${cols}</div>
    </div></div><div class="bottom-space"></div>`;
  }
  function agendaView(all, sel, desk2 = false) {
    const ws = weekStart();
    const { agendaFilter, categoryFilter } = state.ui;
    const cat = categoryFilter && categoryById(categoryFilter);
    const scoped = cat ? all.filter((h) => h.categoryId === cat.id) : all;
    const due = scoped.filter((h) => isDueOn(h, state.logs, sel, ws));
    const list2 = agendaFilter === "due" ? due : scoped;
    const score = overallScore(all, state.logs, today());
    const rows = list2.map((h) => `<div class="arow" style="${habitVars(h.color)}" data-act="open-habit" data-id="${h.id}" data-long="habit">
      <div class="hicon">${icon(h.icon)}</div>
      <div class="htext"><div class="hname">${esc(h.name)}</div><div class="hsub">${esc(subtitle(h, state.logs, sel, ws))}</div></div>
      ${checkButton(h, sel)}
    </div>`).join("");
    const empty = agendaFilter === "due" ? `<div class="empty" style="padding-top:30px"><div class="art">${icon("celebration")}</div><h2>All done</h2><p>Nothing left for ${sel === today() ? "today" : "this day"}. Enjoy the rest of it.</p></div>` : `<div class="empty" style="padding-top:30px"><p>No habits in this category yet.</p></div>`;
    return `<div class="ag-filters">
      <div><div class="lbl">Filter</div><div class="ag-left">
        <div class="seg" role="tablist"><button class="${agendaFilter === "all" ? "on" : ""}" data-act="agenda-filter" data-v="all">All (${scoped.length})</button><button class="${agendaFilter === "due" ? "on" : ""}" data-act="agenda-filter" data-v="due">Due (${due.length})</button></div>
        ${state.categories.length ? `<button class="cat-select${cat ? " on" : ""}" data-act="cat-filter" aria-label="Filter by category">${cat ? `<span>${esc(cat.name)}</span>` : icon("label")}${icon("arrow_drop_down")}</button>` : ""}
      </div></div>
      ${desk2 ? "" : `<div class="right"><div class="lbl">Habit Score</div><button class="score-pill" data-act="go" data-to="score">${icon("speed")}${score.toFixed(1)}%</button></div>`}
    </div>${list2.length ? `<div class="agenda-grid">${rows}</div>` : empty}<div class="bottom-space"></div>`;
  }
  function kpis(habits, sel) {
    const t = today();
    const ws = weekStart();
    const rel = habits.filter((h) => countsOn(h, state.logs, sel, ws));
    const done2 = rel.filter((h) => isDone(h, getVal(state.logs, h.id, sel))).length;
    const dp = dayProgress(habits, state.logs, sel, ws).value;
    const score = overallScore(habits, state.logs, t);
    let best = null;
    for (const h of habits) {
      const i = streakInfo(h, state.logs, t, ws);
      const days = i.unit === "week" ? i.current * 7 : i.current;
      if (i.current > 0 && (!best || days > best.days)) best = { h, i, days };
    }
    const wk = weekStartOf(sel, ws);
    let checks = 0;
    const bars = Array.from({ length: 7 }, (_, n) => {
      const k = addDays(wk, n);
      if (k > t) return '<i class="dim" style="height:8%"></i>';
      for (const h of habits) if (h.type !== "quit" && isDone(h, getVal(state.logs, h.id, k))) checks++;
      const v = dayProgress(habits, state.logs, k, ws).value;
      return `<i class="${k === sel ? "sel" : ""}" style="height:${Math.max(8, v * 100)}%" title="${DOW[dow(k)]}: ${Math.round(v * 100)}%"></i>`;
    }).join("");
    return `<div class="kpis">
    <div class="kpi"><div class="kpi-ring">${ring(dp, { size: 64, stroke: 6 })}<span>${Math.round(dp * 100)}%</span></div>
      <div><span class="kpi-label">${sel === t ? "Today's progress" : `${DOW[dow(sel)]} ${fmtShort(sel)}`}</span><b>${done2}/${rel.length}</b><small>habits done</small></div></div>
    <button class="kpi" data-act="go" data-to="score"><div class="kpi-gauge">${smallGauge(score / 100, bandColor(score))}</div>
      <div><span class="kpi-label">Habit Score</span><b>${score.toFixed(1)}</b><small>out of 100</small></div></button>
    ${best ? `<button class="kpi" data-act="open-habit" data-id="${best.h.id}" style="${habitVars(best.h.color)}"><div class="kpi-icon">${icon("local_fire_department")}</div>
      <div><span class="kpi-label">Best active streak</span><b>${esc(plural(best.i.current, best.i.unit))}</b><small>${esc(best.h.name)}</small></div></button>` : `<div class="kpi" style="--c:var(--accent)"><div class="kpi-icon">${icon("local_fire_department")}</div><div><span class="kpi-label">Best active streak</span><b>0 days</b><small>Tick a habit to start</small></div></div>`}
    <div class="kpi"><div class="kpi-bars">${bars}</div><div><span class="kpi-label">This week</span><b>${checks}</b><small>check-ins</small></div></div>
  </div>`;
  }
  function rail2(habits, sel) {
    const ws = weekStart();
    const t = today();
    const due = habits.filter((h) => isDueOn(h, state.logs, sel, ws));
    const dueRows = due.slice(0, 6).map((h) => `<div class="rail-row" style="${habitVars(h.color)}">
      <div class="hicon">${icon(h.icon)}</div>
      <div class="htext" data-act="open-habit" data-id="${h.id}"><div class="hname">${esc(h.name)}</div><div class="hsub">${esc(subtitle(h, state.logs, sel, ws))}</div></div>
      ${checkButton(h, sel)}</div>`).join("");
    const notes = [...state.entries].sort((a, b) => `${b.date}${b.createdAt}` > `${a.date}${a.createdAt}` ? 1 : -1).slice(0, 3);
    const noteRows = notes.map((e) => {
      const h = habits.find((x) => x.id === e.habitId) || state.habits.find((x) => x.id === e.habitId);
      if (!h) return "";
      const media2 = FEATURES.media;
      const thumb = media2 && e.photos && e.photos.length ? `<img class="thumb" src="${e.photos[0]}" alt="">` : `<span class="thumb">${icon(media2 && e.audio ? "mic" : h.icon)}</span>`;
      return `<button class="rail-note" style="${habitVars(h.color)}" data-act="open-habit" data-id="${h.id}">${thumb}
      <div style="min-width:0"><div class="t">${esc(e.title || h.name)}</div><div class="s">${esc(e.text || (!media2 ? "" : e.photos.length ? `${e.photos.length} photo${e.photos.length > 1 ? "s" : ""}` : "Voice note"))}</div><div class="m">${esc(h.name)} \xB7 ${esc(fmtShort(e.date))}</div></div></button>`;
    }).join("");
    const got = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
    const next = ACHIEVEMENTS.find((a) => !state.achievements[a.id]);
    return `<aside class="rail">
    <section class="rail-card"><div class="rail-head"><h3>Due ${sel === t ? "today" : fmtShort(sel)}</h3><span class="dim">${due.length}</span></div>
      ${dueRows || `<p class="muted small" style="padding:6px 0">${icon("celebration")} Everything is done. Nice work.</p>`}
      ${due.length > 6 ? `<button class="link-btn" style="margin-top:8px" data-act="set-view" data-v="agenda">See all ${due.length}${icon("chevron_right")}</button>` : ""}</section>
    <section class="rail-card"><div class="rail-head"><h3>Recent notes</h3><button class="link-btn" data-act="tab" data-to="journal">Journal${icon("chevron_right")}</button></div>
      ${noteRows || `<p class="muted small" style="padding:6px 0">${FEATURES.media ? "Notes and photos" : "Notes"} you add to habits show up here.</p>`}</section>
    <section class="rail-card"><div class="rail-head"><h3>Achievements</h3><button class="link-btn" data-act="go" data-to="achievements">${got}/${ACHIEVEMENTS.length}${icon("chevron_right")}</button></div>
      <div class="rail-progress"><i style="width:${got / ACHIEVEMENTS.length * 100}%"></i></div>
      <p class="small muted">${next ? `Next up: <b style="color:var(--text)">${esc(next.title)}</b> \xB7 ${esc(next.desc)}` : "Every achievement unlocked."}</p></section>
  </aside>`;
  }
  function desktopRender(habits, sel, view2) {
    const t = today();
    const ws = weekStart();
    const { lead, rest } = headerParts(sel, t);
    const thisWeek = weekStartOf(sel, ws) === weekStartOf(t, ws);
    const header = `<header class="dash-head">
      <div><h1 class="home-title">${esc(lead)} <span class="muted">${esc(rest)}</span></h1>
        <p class="dash-sub">${esc(fmtLong(sel))}${habits.length ? ` \xB7 ${plural(habits.length, "active habit")}` : ""}</p></div>
      <div class="dash-tools">
        <div class="date-nav"><button class="icon-btn" data-act="week-shift" data-d="-7" aria-label="Previous week">${icon("chevron_left")}</button>
          <button class="btn sm" data-act="jump-today" ${sel === t ? "disabled" : ""}>Today</button>
          <button class="icon-btn" data-act="week-shift" data-d="7" ${thisWeek ? "disabled" : ""} aria-label="Next week">${icon("chevron_right")}</button></div>
        <div class="view-seg" role="tablist">${HOME_VIEWS.map((v) => `<button class="${v.id === view2 ? "on" : ""}" data-act="set-view" data-v="${v.id}" role="tab" aria-selected="${v.id === view2}">${icon(v.icon)}${esc(v.label.replace(" view", ""))}</button>`).join("")}</div>
        <button class="btn sm" data-act="go" data-to="share">${icon("share")}Share</button>
      </div></header>`;
    if (!habits.length) return `${header}<div class="scroll"><div class="dash-body"><div class="dash-main">${emptyState()}</div></div></div>`;
    let body;
    if (view2 === "list") body = listView(habits, sel);
    else if (view2 === "agenda") body = agendaView(habits, sel, true);
    else body = `${streakView(habits, sel)}<div class="bottom-space"></div>`;
    const side = hasRail();
    return `${header}<div class="scroll" data-keep="home-${view2}"><div class="dash-body${side ? " has-rail" : ""}">
    <div class="dash-main">
      <div class="week-card">${weekStrip(sel, habits)}</div>
      ${kpis(habits, sel)}
      <div class="sec-head"><h2>Your habits</h2><span class="count">${habits.length}</span><span class="grow"></span>
        <button class="btn sm" data-act="go" data-to="manage-habits">${icon("swap_vert")}Reorder</button></div>
      ${body}
    </div>${side ? rail2(habits, sel) : ""}</div></div>`;
  }
  var home_default = {
    id: "home",
    layout: "dash",
    tabbar: true,
    tab: "home",
    resizeSensitive: true,
    render() {
      const habits = activeHabits();
      const sel = state.ui.selectedDate;
      const view2 = state.settings.homeView || "streak";
      if (isDesktop()) return desktopRender(habits, sel, view2);
      const agenda = view2 === "agenda";
      const extra = agenda ? `<button class="icon-btn circle" data-act="go" data-to="share" aria-label="Share progress">${icon("share")}</button>` : "";
      const header = homeHeader(sel, { circle: agenda, extra });
      if (!habits.length) return `${header}<div class="scroll">${emptyState()}</div>`;
      let body;
      if (view2 === "list") body = listView(habits, sel);
      else if (agenda) body = agendaView(habits, sel);
      else body = `${streakView(habits, sel)}<div class="bottom-space"></div>`;
      return `${header}<div class="scroll" data-keep="home-${view2}">${view2 === "list" ? "" : weekStrip(sel, habits)}${body}</div>`;
    },
    mount(root, ctx3, isNew) {
      const lv = root.querySelector("[data-end]");
      if (lv && (isNew || !lv.dataset.scrolled)) {
        lv.scrollLeft = lv.scrollWidth;
        lv.dataset.scrolled = "1";
      }
      bindWeekSwipe(root);
    },
    actions: {
      "select-date"(el) {
        actions.setUI({ selectedDate: el.dataset.date });
      },
      "jump-today"() {
        actions.setUI({ selectedDate: today() });
      },
      "week-shift"(el) {
        let next = addDays(state.ui.selectedDate, Number(el.dataset.d));
        if (next > today()) next = today();
        actions.setUI({ selectedDate: next });
      },
      "set-view"(el) {
        if (el.dataset.v !== state.settings.homeView) actions.updateSettings({ homeView: el.dataset.v });
      },
      async "view-menu"(el) {
        const v = await popover(el, HOME_VIEWS.map((x) => ({ label: x.label, icon: x.icon, value: x.id, on: x.id === state.settings.homeView })));
        if (v && v !== state.settings.homeView) actions.updateSettings({ homeView: v });
      },
      "add-note"(el) {
        openEntryEditor({ habitId: el.dataset.id });
      },
      "agenda-filter"(el) {
        actions.setUI({ agendaFilter: el.dataset.v });
      },
      async "cat-filter"() {
        const v = await optionSheet({ title: "Show category", value: state.ui.categoryFilter || "all", options: [
          { value: "all", label: "All categories", icon: "apps" },
          ...state.categories.map((c) => ({ value: c.id, label: c.name, color: c.color })),
          { value: "manage", label: "Manage categories", icon: "tune" }
        ] });
        if (v === "manage") go("categories");
        else if (v) actions.setUI({ categoryFilter: v === "all" ? null : v });
      },
      async "load-sample"() {
        await actions.resetData("sample");
        toast("Sample habits loaded", { icon: "auto_awesome_motion" });
      }
    }
  };
  function bindWeekSwipe(root) {
    const strip = root.querySelector('[data-swipe="week"]');
    if (!strip) return;
    let x0 = null;
    strip.addEventListener("pointerdown", (e) => {
      x0 = e.clientX;
    });
    strip.addEventListener("pointerup", (e) => {
      if (x0 == null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) < 50) return;
      const sel = state.ui.selectedDate;
      let next = addDays(sel, dx < 0 ? 7 : -7);
      if (next > today()) {
        if (weekStartOf(sel, weekStart()) === weekStartOf(today(), weekStart())) return;
        next = today();
      }
      actions.setUI({ selectedDate: next });
    });
  }

  // js/screens/journal.js
  init_config();
  init_store();
  init_dom();
  init_timeline();
  init_overlays();
  init_entry_editor();
  init_stats();
  var stats = () => ({
    notes: state.entries.length,
    photos: state.entries.reduce((n, e) => n + (e.photos ? e.photos.length : 0), 0),
    voice: state.entries.filter((e) => e.audio).length,
    habits: new Set(state.entries.map((e) => e.habitId)).size,
    month: state.entries.filter((e) => e.date.slice(0, 7) === today().slice(0, 7)).length
  });
  function railHTML(hid) {
    const counts = {};
    state.entries.forEach((e) => {
      counts[e.habitId] = (counts[e.habitId] || 0) + 1;
    });
    const habits = state.habits.filter((h) => counts[h.id] || !h.archived);
    const st = stats();
    return `<aside class="rail">
    <section class="rail-card"><div class="rail-stats">${FEATURES.media ? `<div><b>${st.notes}</b><span>Notes</span></div><div><b>${st.photos}</b><span>Photos</span></div><div><b>${st.voice}</b><span>Voice notes</span></div>` : `<div><b>${st.notes}</b><span>Notes</span></div><div><b>${st.habits}</b><span>Habits</span></div><div><b>${st.month}</b><span>This month</span></div>`}</div></section>
    <section class="rail-card"><div class="rail-head"><h3>Filter by habit</h3></div>
      <button class="rail-filter ${!hid ? "on" : ""}" data-act="journal-habit" data-v="">${icon("apps")}All habits<span class="n">${st.notes}</span></button>
      ${habits.map((h) => `<button class="rail-filter ${hid === h.id ? "on" : ""}" style="${habitVars(h.color)}" data-act="journal-habit" data-v="${h.id}">${icon(h.icon)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(h.name)}</span><span class="n">${counts[h.id] || 0}</span></button>`).join("")}
    </section>
    <section class="rail-card"><button class="item" style="padding:0;min-height:0" data-act="toggle-streaks" role="switch" aria-checked="${!state.settings.hideStreaksInTimeline}"><div class="txt"><div class="ttl" style="font-size:15px">Streak milestones</div><div class="sub">Show streaks between your notes</div></div><span class="switch ${state.settings.hideStreaksInTimeline ? "" : "on"}"></span></button></section>
  </aside>`;
  }
  async function chooseHabit(title) {
    const habits = activeHabits();
    if (!habits.length) return null;
    return optionSheet({ title, options: habits.map((h) => ({ value: h.id, label: h.name, color: h.color })) });
  }
  var journal_default = {
    id: "journal",
    layout: "dash",
    tabbar: true,
    tab: "journal",
    render() {
      const hid = state.ui.journalHabit;
      const fh = hid && habitById(hid);
      const items = timelineItems({ habitId: fh ? hid : null });
      const desk2 = isDesktop();
      const side = desk2 && hasRail();
      const st = stats();
      const header = desk2 ? `<header class="dash-head"><div><h1 class="home-title">Journal</h1><p class="dash-sub">${FEATURES.media ? `${plural(st.notes, "note")} \xB7 ${plural(st.photos, "photo")} \xB7 ${plural(st.voice, "voice note")}` : `${plural(st.notes, "note")} \xB7 ${st.month} this month`}</p></div>
          <div class="dash-tools">${side ? "" : `<button class="btn sm" data-act="journal-filter">${icon("filter_list")}${fh ? esc(fh.name) : "All habits"}</button>`}
          <button class="btn sm primary" data-act="new-note">${icon("edit_note")}New note</button></div></header>` : homeHeader(today(), { menuAct: "journal-filter", menuIcon: "filter_list" });
      const bar = `<div class="${desk2 ? "" : "pad "}chips scroll-x" style="padding-bottom:${desk2 ? 14 : 8}px">
      ${desk2 ? "" : `<button class="chip" data-act="new-note">${icon("edit_note")}New note</button>`}
      ${fh ? `<button class="chip habit-filter" style="${habitVars(fh.color)};background:color-mix(in srgb,var(--c) 18%,var(--surface))" data-act="clear-filter">${icon(fh.icon)}${esc(fh.name)}${icon("close")}</button>` : ""}
      <button class="chip outline" data-act="toggle-streaks">${icon(state.settings.hideStreaksInTimeline ? "visibility_off" : "bolt")}${state.settings.hideStreaksInTimeline ? "Streaks hidden" : "Streaks shown"}</button>
    </div>`;
      const body = items.length ? timelineHTML(items) : `<div class="empty"><div class="art">${icon("auto_stories")}</div><h2>${fh ? "No notes yet" : "Your journal is empty"}</h2>
         <p>${FEATURES.media ? "Log your journey with notes, photos and voice notes for any habit." : "Write short notes about how your habits are going."} They show up here on a timeline.</p>
         <div class="row"><button class="btn primary" data-act="new-note">${icon("edit_note")}Write a note</button></div></div>`;
      if (desk2) {
        return `${header}<div class="scroll" data-keep="journal"><div class="dash-body${side ? " has-rail" : ""}">
        <div class="dash-main journal-main">${side ? "" : bar}${body}<div class="bottom-space"></div></div>${side ? railHTML(fh ? hid : null) : ""}</div></div>`;
      }
      return `${header}<div class="scroll" data-keep="journal">${bar}${body}<div class="bottom-space"></div></div>`;
    },
    actions: {
      ...timelineActions,
      async "new-note"() {
        const id3 = state.ui.journalHabit || await chooseHabit("Write a note for\u2026");
        if (id3) openEntryEditor({ habitId: id3, date: today() });
      },
      async "journal-filter"() {
        const habits = state.habits.filter((h) => state.entries.some((e) => e.habitId === h.id) || !h.archived);
        const v = await optionSheet({ title: "Show notes from", value: state.ui.journalHabit || "all", options: [
          { value: "all", label: "All habits", icon: "apps" },
          ...habits.map((h) => ({ value: h.id, label: h.name, color: h.color }))
        ] });
        if (v) actions.setUI({ journalHabit: v === "all" ? null : v });
      },
      "clear-filter"() {
        actions.setUI({ journalHabit: null });
      },
      "journal-habit"(el) {
        actions.setUI({ journalHabit: el.dataset.v || null });
      },
      "toggle-streaks"() {
        actions.updateSettings({ hideStreaksInTimeline: !state.settings.hideStreaksInTimeline });
      }
    }
  };

  // js/screens/habit-detail.js
  init_config();
  init_store();
  init_stats();
  init_dates();
  init_dom();
  init_timeline();
  init_entry_editor();
  init_overlays();
  function mainButton(h, k) {
    const v = valueOf(h.id, k);
    const done2 = isDone(h, v);
    const a = `data-act="tap" data-id="${h.id}" data-date="${k}"`;
    if (h.type === "quit") return `<button class="dh-btn slip${v > 0 ? " fill" : ""}" ${a}>${icon("close")}${v > 0 ? "Slipped" : "Log slip"}</button>`;
    if (done2) {
      const label = h.type === "measure" ? `${fmtNum(v)} ${esc(h.unit)}` : "Done";
      return `<button class="dh-btn fill" ${a}>${icon("check_circle")}${label}</button>`;
    }
    if (h.type === "count") return `<button class="dh-btn" ${a}>${icon("add")}${fmtNum(v)}/${fmtNum(h.target)}</button>`;
    if (h.type === "measure") return `<button class="dh-btn" ${a}>${icon("edit")}Log</button>`;
    if (h.checklist && h.checklist.length) return `<button class="dh-btn" ${a}>${icon("checklist")}${checksOf(h.id, k).length}/${h.checklist.length}</button>`;
    return `<button class="dh-btn" ${a}>${icon("radio_button_unchecked")}Done</button>`;
  }
  function stat(n, unit, label) {
    return `<div><b>${n}${unit === "week" ? '<small style="font-size:14px"> wk</small>' : ""}</b><span>${label}</span></div>`;
  }
  var habit_detail_default = {
    id: "habit",
    layout: "detail",
    render({ params: [id3] }) {
      const h = habitById(id3);
      if (!h) return `<div class="topbar"><button class="icon-btn" data-act="back">${icon("arrow_back")}</button></div><div class="empty"><h2>Habit not found</h2><p>It may have been deleted.</p></div>`;
      const k = today();
      const ws = weekStart();
      const info = streakInfo(h, state.logs, k, ws);
      const eff = efficiency(h, state.logs, k, ws);
      const items = timelineItems({ habitId: id3 });
      const checks = checksOf(h.id, k);
      const checklist = h.type === "yesno" && h.checklist && h.checklist.length ? `<div class="checklist-card">${h.checklist.map((it) => `
      <button class="cl-row ${checks.includes(it.id) ? "on" : ""}" data-act="cl-toggle" data-item="${it.id}"><span class="cl-box">${checks.includes(it.id) ? icon("check") : ""}</span><span class="grow">${esc(it.text)}</span></button>`).join("")}</div>` : "";
      const desc = h.description ? `<div class="tl" style="padding-bottom:0"><div class="tl-item" style="margin:14px 0 0"><div class="tl-dot" style="background:var(--surface-3);color:var(--text)">${icon("info")}</div><div class="tl-desc">${esc(h.description)}</div></div></div>` : "";
      const tl = items.length ? timelineHTML(items) : `<div class="tl"><div class="tl-month">${h.archived ? "Archived habit" : "Your journey starts here"}</div>
      <div class="tl-item"><div class="tl-dot">${icon(h.icon)}</div><div class="tl-desc">Add notes to record how it's going. Streak milestones appear here automatically.</div></div></div>`;
      const deskHeat = isDesktop() ? `<div class="panel"><div class="panel-head"><h3>Last 6 months</h3><button class="link-btn" data-act="go" data-to="stats-${id3}">All stats${icon("chevron_right")}</button></div>
      <div class="detail-heat"><div class="heat">${heatmap(h, state.logs, k, ws, 26)}</div></div></div>` : "";
      return `<div class="scroll" data-keep="habit-${id3}" style="${habitVars(h.color)}"><div class="detail-wrap"><div class="detail-left">
      <div class="detail-head">
        <div class="dh-bar">
          <button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button><span class="grow"></span>
          <button class="icon-btn" data-act="go" data-to="edit-${id3}" aria-label="Edit habit">${icon("edit")}</button>
          <button class="icon-btn" data-act="go" data-to="stats-${id3}" aria-label="Statistics">${icon("insert_chart")}</button>
          <button class="icon-btn" data-act="calendar" aria-label="Calendar">${icon("calendar_month")}</button>
          <button class="icon-btn sm" data-act="menu" aria-label="More">${icon("more_vert")}</button>
        </div>
        <div class="dh-hero">
          <div class="dh-tile">${icon(h.icon)}</div>
          <button class="dh-name" data-act="desc">${esc(h.name)}</button>
          <div><span class="dh-status">${h.archived ? `${icon("archive")}Archived` : esc(statusText(h, state.logs, k, ws))}</span></div>
        </div>
        <div class="dh-stats">${stat(info.current, info.unit, "Current Streak")}${stat(info.best, info.unit, "Best Streak")}<div><b>${Math.round(eff * 100)}%</b><span>Efficiency</span></div></div>
        <div class="dh-actions">
          ${mainButton(h, k)}
          <button class="dh-btn" data-act="add-note">${icon("note_add")}Add Note</button>
          ${FEATURES.media ? `<button class="dh-btn" data-act="add-photo" aria-label="Add photo">${icon("add_a_photo")}</button>` : ""}
        </div>
      </div>
      ${checklist}${deskHeat}</div>
      <div class="detail-right">${desc}${tl}</div></div>
      <div class="bottom-space"></div></div>`;
    },
    actions: {
      ...timelineActions,
      "add-note"(el, e, { params: [id3] }) {
        openEntryEditor({ habitId: id3, date: today() });
      },
      "add-photo"(el, e, { params: [id3] }) {
        openEntryEditor({ habitId: id3, date: today(), autoPhoto: true });
      },
      calendar(el, e, { params: [id3] }) {
        backdateSheet(habitById(id3));
      },
      menu(el, e, { params: [id3] }) {
        habitMenu(habitById(id3));
      },
      "cl-toggle"(el, e, { params: [id3] }) {
        const k = today();
        const cur = checksOf(id3, k);
        const ids = cur.includes(el.dataset.item) ? cur.filter((x) => x !== el.dataset.item) : [...cur, el.dataset.item];
        actions.setChecklist(id3, k, ids);
      },
      desc(el, e, { params: [id3] }) {
        const h = habitById(id3);
        const cat = h.categoryId && categoryById(h.categoryId);
        const typeLabel = { yesno: "Yes / No", count: `Count \xB7 goal ${fmtNum(h.target)} ${h.unit}`, measure: `Measure \xB7 goal ${fmtNum(h.target)} ${h.unit}`, quit: "Quit habit" }[h.type];
        const row = (ic2, label, val) => `<div class="item">${`<span class="lead">${icon(ic2)}</span>`}<div class="txt"><div class="sub">${label}</div><div class="ttl">${esc(val)}</div></div></div>`;
        openSheet({
          style: habitVars(h.color),
          html: `<div class="sheet-title">${icon(h.icon)}<span class="grow">${esc(h.name)}</span></div>
          ${h.description ? `<p style="line-height:1.6;margin-bottom:16px">${esc(h.description)}</p>` : '<p class="muted" style="margin-bottom:16px">No description yet. Add one from Edit.</p>'}
          <div class="group" style="margin:0">
            ${row("repeat", "Frequency", frequencyText(h))}
            ${row("category", "Type", typeLabel)}
            ${row("event", "Started", fmtMedium(h.startDate))}
            ${row("notifications", "Reminders", h.reminders.length ? h.reminders.map(fmtTime).join(", ") : "None")}
            ${row("label", "Category", cat ? cat.name : "None")}
          </div>
          <button class="btn block" style="margin-top:16px" data-edit>${icon("edit")}Edit habit</button>`,
          onMount: (api) => api.body.querySelector("[data-edit]").addEventListener("click", () => {
            api.close();
            location.hash = `edit-${id3}`;
          })
        });
      }
    }
  };

  // js/screens/habit-form.js
  init_store();
  init_dates();
  init_dom();
  init_config();

  // js/components/icon-picker.js
  init_overlays();
  init_dom();
  var ICON_LIBRARY = [
    ["Health", ["favorite", "monitor_heart", "water_drop", "local_drink", "medication", "pill", "vaccines", "healing", "spa", "bedtime", "sanitizer", "clean_hands", "dentistry", "visibility", "air", "glass_cup", "nutrition", "eco", "palette", "face", "shower", "thermostat"]],
    ["Fitness", ["fitness_center", "directions_run", "directions_walk", "directions_bike", "pool", "sports_gymnastics", "sports_martial_arts", "hiking", "sports_tennis", "sports_soccer", "sports_basketball", "rowing", "skateboarding", "downhill_skiing", "sprint", "exercise", "stairs", "footprint", "sports_handball", "surfing"]],
    ["Mind", ["self_improvement", "psychology", "mood", "sentiment_satisfied", "light_mode", "dark_mode", "wb_twilight", "mode_night", "neurology", "lightbulb", "star_shine", "emoji_nature", "local_florist", "park", "forest", "waves"]],
    ["Learning", ["school", "menu_book", "auto_stories", "book", "edit_note", "translate", "calculate", "science", "code", "terminal", "language", "history_edu", "draw", "quiz", "library_books", "biotech"]],
    ["Work & money", ["work", "laptop_mac", "task_alt", "checklist", "schedule", "event", "mail", "groups", "campaign", "trending_up", "savings", "payments", "account_balance", "credit_card", "receipt_long", "timer"]],
    ["Home", ["home", "cleaning_services", "local_laundry_service", "kitchen", "bed", "chair", "yard", "pets", "potted_plant", "shopping_cart", "recycling", "delete", "iron", "dishwasher"]],
    ["Food", ["restaurant", "local_cafe", "coffee", "ramen_dining", "lunch_dining", "bakery_dining", "icecream", "cake", "local_pizza", "set_meal", "rice_bowl", "egg_alt", "blender", "grocery"]],
    ["Hobbies", ["music_note", "piano", "headphones", "brush", "photo_camera", "movie", "sports_esports", "theater_comedy", "celebration", "travel_explore", "flight", "camping", "mic", "videocam", "extension", "casino"]],
    ["Social", ["call", "chat", "volunteer_activism", "diversity_3", "family_restroom", "child_care", "handshake", "redeem", "sentiment_very_satisfied", "heart_plus", "group_add", "forum"]],
    ["Quit", ["smoke_free", "no_drinks", "no_food", "phone_disabled", "do_not_disturb_on", "block", "timer_off", "mobile_off", "tv_off", "money_off", "smoking_rooms", "sports_bar", "liquor", "cancel"]]
  ];
  var ALL2 = [...new Set(ICON_LIBRARY.flatMap(([, list2]) => list2))];
  function pickIcon(current2, color) {
    return new Promise((resolve2) => {
      let chosen = null;
      const grid = (names) => names.map((n) => `<button data-icon="${n}" class="${n === current2 ? "on" : ""}" title="${n.replace(/_/g, " ")}" aria-label="${n.replace(/_/g, " ")}">${icon(n)}</button>`).join("");
      const full = () => ICON_LIBRARY.map(([cat, list2]) => `<div class="ip-cat">${esc(cat)}</div><div class="ip-grid">${grid(list2)}</div>`).join("");
      openSheet({
        className: "full",
        style: habitVars(color),
        html: `<div class="sheet-title">Choose an icon</div>
        <div class="ip-search">${icon("search")}<input class="input" type="search" placeholder="Search icons" autocomplete="off"></div>
        <div class="ip-results">${full()}</div>`,
        onMount: (api) => {
          const res = api.body.querySelector(".ip-results");
          api.body.querySelector("input").addEventListener("input", (e) => {
            const q = e.target.value.trim().toLowerCase().replace(/\s+/g, "_");
            if (!q) {
              res.innerHTML = full();
              return;
            }
            const hits = ALL2.filter((n) => n.includes(q));
            res.innerHTML = hits.length ? `<div class="ip-grid" style="margin-top:8px">${grid(hits)}</div>` : '<p class="muted center" style="padding:30px 0">No icons match</p>';
          });
          res.addEventListener("click", (e) => {
            const b = e.target.closest("[data-icon]");
            if (!b) return;
            chosen = b.dataset.icon;
            api.close();
          });
        },
        onClose: () => resolve2(chosen)
      });
    });
  }

  // js/screens/habit-form.js
  init_calendar();
  init_overlays();

  // js/screens/categories.js
  init_store();
  init_dom();
  init_config();
  init_overlays();
  function editCategory(cat = null) {
    return new Promise((resolve2) => {
      const d = cat ? { ...cat } : { id: uid("cat-"), name: "", color: PALETTE[state.categories.length * 3 % PALETTE.length] };
      let saved = null;
      const html = () => `<div class="sheet-title">${cat ? "Edit category" : "New category"}</div>
      <form>
        <label class="field"><span class="field-label">Name</span><input class="input big" name="n" value="${esc(d.name)}" placeholder="e.g. Health" maxlength="30" autocomplete="off"></label>
        <div class="field"><span class="field-label">Color</span><div class="swatches">${PALETTE.map((c) => `<button type="button" class="swatch ${c === d.color ? "on" : ""}" style="${habitVars(c)}" data-c="${c}" aria-label="Color ${c}">${c === d.color ? icon("check") : ""}</button>`).join("")}</div></div>
        <button class="btn primary block">${cat ? "Save" : "Create category"}</button>
      </form>`;
      openSheet({
        html: html(),
        onMount: (api) => {
          const f = api.body.querySelector("form");
          const inp = f.querySelector("input");
          setTimeout(() => inp.focus(), 280);
          f.addEventListener("click", (e) => {
            const s = e.target.closest("[data-c]");
            if (!s) return;
            d.name = inp.value;
            d.color = s.dataset.c;
            api.set(html());
          });
          f.addEventListener("submit", async (e) => {
            e.preventDefault();
            d.name = inp.value.trim();
            if (!d.name) return toast("Name the category", { icon: "edit" });
            saved = d;
            api.close();
          });
        },
        onClose: async () => {
          if (saved) await actions.saveCategory(saved);
          resolve2(saved);
        }
      });
    });
  }
  var categories_default = {
    id: "categories",
    render() {
      const habits = activeHabits();
      const rows = state.categories.map((c) => {
        const n = habits.filter((h) => h.categoryId === c.id).length;
        return `<div class="item" style="--c:${c.color}">
        <span class="lead col">${icon("label")}</span>
        <div class="txt"><div class="ttl">${esc(c.name)}</div><div class="sub">${n} habit${n === 1 ? "" : "s"}</div></div>
        <button class="icon-btn sm" data-act="edit" data-id="${c.id}" aria-label="Edit ${esc(c.name)}">${icon("edit")}</button>
        <button class="icon-btn sm" data-act="remove" data-id="${c.id}" aria-label="Delete ${esc(c.name)}">${icon("delete")}</button>
      </div>`;
      }).join("");
      return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button><h1>Categories</h1>
        <button class="pill-btn" data-act="add">${icon("add")}</button></div>
      <div class="scroll">
        ${state.categories.length ? `<div class="group">${rows}</div><p class="hint pad" style="margin-top:12px">Assign a category when you create or edit a habit. Categories power the Agenda filter and your Habit Score breakdown.</p>` : `<div class="empty"><div class="art">${icon("category")}</div><h2>No categories yet</h2><p>Group habits like Health, Mind or Work to filter them and see a score for each group.</p><div class="row"><button class="btn primary" data-act="add">${icon("add")}New category</button></div></div>`}
      </div>`;
    },
    actions: {
      add() {
        editCategory();
      },
      edit(el) {
        editCategory(state.categories.find((c) => c.id === el.dataset.id));
      },
      async remove(el) {
        const c = state.categories.find((x) => x.id === el.dataset.id);
        if (await confirmDialog(`Delete ${c.name}?`, "Habits in this category stay, they just become uncategorized.")) {
          await actions.deleteCategory(c.id);
          toast("Category deleted", { icon: "delete" });
        }
      }
    }
  };

  // js/screens/habit-form.js
  var TEMPLATES = [
    { name: "Drink water", icon: "water_drop", color: "#4AB3D4", type: "count", target: 8, unit: "Glasses" },
    { name: "Read 10 pages", icon: "menu_book", color: "#F2A03D", type: "measure", target: 10, unit: "Pages" },
    { name: "Workout", icon: "fitness_center", color: "#FFDB0D", type: "yesno", frequency: { kind: "perWeek", times: 3 } },
    { name: "Meditate", icon: "self_improvement", color: "#B45CF0", type: "yesno" },
    { name: "Walk 10k steps", icon: "directions_walk", color: "#3FB59B", type: "measure", target: 1e4, unit: "Steps" },
    { name: "No sugar", icon: "no_food", color: "#FA4D56", type: "quit" },
    { name: "Journal", icon: "edit_note", color: "#E0646F", type: "yesno" },
    { name: "Sleep by 11", icon: "bedtime", color: "#8D7CF0", type: "yesno" }
  ];
  var draft = null;
  var original = null;
  function freshDraft() {
    const used = new Set(activeHabits().map((h) => h.color));
    return {
      id: uid("h-"),
      name: "",
      description: "",
      icon: "check_circle",
      color: PALETTE.find((c) => !used.has(c)) || PALETTE[0],
      type: "yesno",
      target: 1,
      unit: "",
      frequency: { kind: "daily" },
      startDate: today(),
      reminders: [],
      categoryId: state.ui.categoryFilter || null,
      checklist: [],
      archived: false,
      order: 0,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  function previewHTML(d) {
    const sub = d.type === "count" || d.type === "measure" ? `0/${fmtNum(d.target || 0)} ${d.unit}` : d.type === "quit" ? "Streak: 0 days" : "Streak: 0 days";
    const btn = d.type === "quit" ? `<span class="chk quit">${icon("close")}</span>` : d.type === "measure" ? `<span class="chk plus">${icon("add")}</span>` : `<span class="chk">${icon(d.type === "count" ? "add" : "check")}</span>`;
    return `<div class="hcard-top"><div class="hicon">${icon(d.icon)}</div>
    <div class="htext"><div class="hname">${esc(d.name || "Habit name")}</div><div class="hsub">${esc(sub)}</div></div>
    <span class="tint-btn">${icon("note_add")}</span>${btn}</div>`;
  }
  function freqSection(d) {
    if (d.type === "quit") return '<p class="hint">Quit habits are tracked every day. Each clean day adds to your streak.</p>';
    const f = d.frequency;
    const kinds = [["daily", "Daily"], ["weekdays", "Days"], ["perWeek", "Weekly"], ["interval", "Interval"]];
    let extra = "";
    if (f.kind === "weekdays") extra = `<div class="days-pick">${weekdayOrder(weekStart()).map((dd) => `<button type="button" class="${f.days.includes(dd) ? "on" : ""}" data-act="day" data-d="${dd}" aria-pressed="${f.days.includes(dd)}">${DOW_1[dd]}</button>`).join("")}</div>`;
    if (f.kind === "perWeek") extra = `<div class="freq-extra"><div class="stepper"><button type="button" data-act="times" data-d="-1" aria-label="Fewer">${icon("remove")}</button><output>${f.times}</output><button type="button" data-act="times" data-d="1" aria-label="More">${icon("add")}</button></div><span>times a week, any days</span></div>`;
    if (f.kind === "interval") extra = `<div class="freq-extra"><span>Every</span><div class="stepper"><button type="button" data-act="every" data-d="-1" aria-label="Less often">${icon("remove")}</button><output>${f.every}</output><button type="button" data-act="every" data-d="1" aria-label="More often">${icon("add")}</button></div><span>days</span></div>`;
    return `<div class="seg wide">${kinds.map(([k, l]) => `<button type="button" class="${f.kind === k ? "on" : ""}" data-act="freq" data-v="${k}">${l}</button>`).join("")}</div>${extra}`;
  }
  function formHTML(d, editing) {
    const cats = state.categories;
    return `<div class="topbar">
      <button class="icon-btn" data-act="close" aria-label="Close">${icon("close")}</button>
      <h1>${editing ? "Edit habit" : "New habit"}</h1>
      <button class="pill-btn" data-act="save">Save</button>
    </div>
    <div class="scroll" data-keep="form"><form class="form" onsubmit="return false" style="${habitVars(d.color)}">
      <article class="hcard" data-preview>${previewHTML(d)}</article>

      ${editing ? "" : `<div class="field"><span class="field-label">Quick start</span><div class="chips scroll-x">${TEMPLATES.map((t, i) => `<button type="button" class="chip" data-act="template" data-i="${i}">${icon(t.icon)}${esc(t.name)}</button>`).join("")}</div></div>`}

      <label class="field"><span class="field-label">Name</span>
        <input class="input big" data-input="name" value="${esc(d.name)}" placeholder="e.g. Read 10 pages" maxlength="60" autocomplete="off"></label>

      <label class="field"><span class="field-label">Description <span class="dim">Optional</span></span>
        <textarea class="input" data-input="description" rows="2" placeholder="Why does this habit matter to you?" maxlength="400">${esc(d.description)}</textarea></label>

      <div class="field"><span class="field-label">Icon & color</span>
        <div class="icon-row"><button type="button" class="icon-tile" data-act="pick-icon" aria-label="Change icon">${icon(d.icon)}<span class="edit-badge">${icon("edit")}</span></button>
        <div class="swatches">${PALETTE.map((c) => `<button type="button" class="swatch ${c === d.color ? "on" : ""}" style="${habitVars(c)}" data-act="color" data-c="${c}" aria-label="Color ${c}">${c === d.color ? icon("check") : ""}</button>`).join("")}</div></div></div>

      <div class="field"><span class="field-label">Habit type</span>
        <div class="type-grid">${HABIT_TYPES.map((t) => `<button type="button" class="type-opt ${d.type === t.id ? "on" : ""}" data-act="type" data-v="${t.id}" aria-pressed="${d.type === t.id}">${icon(t.icon)}<div><b>${t.label}</b><span>${t.sub}</span></div></button>`).join("")}</div>
        ${d.type === "count" || d.type === "measure" ? `<div class="goal-row"><input class="input" type="number" inputmode="decimal" min="1" step="any" data-input="target" value="${d.target}" aria-label="Daily goal"><input class="input" data-input="unit" value="${esc(d.unit)}" placeholder="${d.type === "count" ? "Glasses, pages, reps\u2026" : "Steps, minutes, km\u2026"}" maxlength="20" aria-label="Unit"></div>
          <p class="hint">Daily goal${d.type === "count" ? ". Each tap adds one." : ". Log the amount you did each day."}</p>` : ""}
      </div>

      <div class="field"><span class="field-label">Frequency</span>${freqSection(d)}</div>

      <div class="field"><span class="field-label">Start date</span>
        <button type="button" class="row-btn" data-act="start">${icon("event")}<span>Starts</span><span class="val">${d.startDate === today() ? "Today" : esc(fmtMedium(d.startDate))}</span></button>
        <p class="hint">Pick an earlier date to backfill your history.</p></div>

      <div class="field"><span class="field-label">Reminders</span>
        <div class="chips">${d.reminders.map((r, i) => `<span class="chip time-chip">${icon("notifications")}${fmtTime(r)}<button type="button" data-act="rm-reminder" data-i="${i}" aria-label="Remove reminder">${icon("close")}</button></span>`).join("")}
        <button type="button" class="chip outline" data-act="add-reminder">${icon("add_alert")}Add reminder</button></div></div>

      <div class="field"><span class="field-label">Category</span>
        <div class="chips"><button type="button" class="chip ${!d.categoryId ? "on" : ""}" data-act="cat" data-v="">None</button>
        ${cats.map((c) => `<button type="button" class="chip ${d.categoryId === c.id ? "on" : ""}" data-act="cat" data-v="${c.id}" style="--c:${c.color}"><span class="dot"></span>${esc(c.name)}</button>`).join("")}
        <button type="button" class="chip outline" data-act="new-cat">${icon("add")}New</button></div></div>

      ${d.type === "yesno" ? `<div class="field"><span class="field-label">Checklist <span class="dim">Optional</span></span>
        ${d.checklist.map((c, i) => `<div class="cl-edit">${icon("check_box_outline_blank", "dim")}<input data-input="cl" data-i="${i}" value="${esc(c.text)}" maxlength="80" aria-label="Step ${i + 1}"><button type="button" class="icon-btn sm" data-act="cl-rm" data-i="${i}" aria-label="Remove step">${icon("close")}</button></div>`).join("")}
        <div class="cl-edit">${icon("add", "dim")}<input data-input="cl-new" data-keys placeholder="Add a step" maxlength="80" enterkeyhint="done"><button type="button" class="icon-btn sm" data-act="cl-add" aria-label="Add step">${icon("keyboard_return")}</button></div>
        <p class="hint">The habit is completed once every step is ticked.</p></div>` : ""}

      ${editing ? `<div class="danger-zone">
        <button type="button" class="btn block" data-act="archive">${icon(d.archived ? "unarchive" : "archive")}${d.archived ? "Restore from archive" : "Archive habit"}</button>
        <button type="button" class="btn danger block" data-act="delete">${icon("delete")}Delete habit</button></div>` : ""}
    </form></div>`;
  }
  var habit_form_default = {
    id: "habit-form",
    live: false,
    // don't re-render on store changes while typing
    render(ctx3) {
      const id3 = ctx3.params[0];
      if (ctx3.isNew || !draft) {
        const h = id3 && habitById(id3);
        original = h ? JSON.parse(JSON.stringify(h)) : null;
        draft = h ? JSON.parse(JSON.stringify(h)) : freshDraft();
      }
      return formHTML(draft, !!original);
    },
    inputs: {
      name(el, e, ctx3) {
        draft.name = el.value;
        ctx3.root.querySelector("[data-preview]").innerHTML = previewHTML(draft);
      },
      description(el) {
        draft.description = el.value;
      },
      target(el, e, ctx3) {
        draft.target = Number(el.value) || 0;
        ctx3.root.querySelector("[data-preview]").innerHTML = previewHTML(draft);
      },
      unit(el, e, ctx3) {
        draft.unit = el.value;
        ctx3.root.querySelector("[data-preview]").innerHTML = previewHTML(draft);
      },
      cl(el) {
        draft.checklist[Number(el.dataset.i)].text = el.value;
      },
      "cl-new"(el, e, ctx3) {
        if (e.type === "keydown" && e.key === "Enter") {
          e.preventDefault();
          addStep(ctx3);
        }
      }
    },
    actions: {
      async close(el, e) {
        const dirty = JSON.stringify(draft) !== JSON.stringify(original || {}) && (original || draft.name);
        if (dirty && !await confirmDialog("Discard changes?", "Your edits to this habit will be lost.", "Discard")) return;
        draft = null;
        back();
      },
      template(el, e, ctx3) {
        const t = TEMPLATES[Number(el.dataset.i)];
        Object.assign(draft, { target: 1, unit: "", frequency: { kind: "daily" }, ...JSON.parse(JSON.stringify(t)) });
        ctx3.rerender();
      },
      async "pick-icon"(el, e, ctx3) {
        const n = await pickIcon(draft.icon, draft.color);
        if (n) {
          draft.icon = n;
          ctx3.rerender();
        }
      },
      color(el, e, ctx3) {
        draft.color = el.dataset.c;
        ctx3.rerender();
      },
      type(el, e, ctx3) {
        draft.type = el.dataset.v;
        if ((draft.type === "count" || draft.type === "measure") && draft.target <= 1) draft.target = draft.type === "count" ? 8 : 30;
        if (draft.type === "quit") draft.frequency = { kind: "daily" };
        ctx3.rerender();
      },
      freq(el, e, ctx3) {
        const k = el.dataset.v;
        if (k === "daily") draft.frequency = { kind: "daily" };
        if (k === "weekdays") draft.frequency = { kind: "weekdays", days: [1, 2, 3, 4, 5] };
        if (k === "perWeek") draft.frequency = { kind: "perWeek", times: 3 };
        if (k === "interval") draft.frequency = { kind: "interval", every: 2 };
        ctx3.rerender();
      },
      day(el, e, ctx3) {
        const d = Number(el.dataset.d);
        const days = draft.frequency.days;
        draft.frequency.days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort();
        ctx3.rerender();
      },
      times(el, e, ctx3) {
        draft.frequency.times = Math.min(7, Math.max(1, draft.frequency.times + Number(el.dataset.d)));
        ctx3.rerender();
      },
      every(el, e, ctx3) {
        draft.frequency.every = Math.min(30, Math.max(2, draft.frequency.every + Number(el.dataset.d)));
        ctx3.rerender();
      },
      async start(el, e, ctx3) {
        const k = await pickDate({ value: draft.startDate, max: today(), ws: weekStart(), title: "Start date" });
        if (k) {
          draft.startDate = k;
          ctx3.rerender();
        }
      },
      async "add-reminder"(el, e, ctx3) {
        const v = await promptSheet({ title: "Remind me at", type: "time", value: "08:00", confirm: "Add reminder" });
        if (!v) return;
        if (!draft.reminders.includes(v)) draft.reminders = [...draft.reminders, v].sort();
        ctx3.rerender();
        if (!state.settings.reminders) toast("Reminders are off in Settings", { icon: "notifications_off" });
        else if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {
        });
      },
      "rm-reminder"(el, e, ctx3) {
        draft.reminders.splice(Number(el.dataset.i), 1);
        ctx3.rerender();
      },
      cat(el, e, ctx3) {
        draft.categoryId = el.dataset.v || null;
        ctx3.rerender();
      },
      async "new-cat"(el, e, ctx3) {
        const c = await editCategory();
        if (c) {
          draft.categoryId = c.id;
          ctx3.rerender();
        }
      },
      "cl-add"(el, e, ctx3) {
        addStep(ctx3);
      },
      "cl-rm"(el, e, ctx3) {
        draft.checklist.splice(Number(el.dataset.i), 1);
        ctx3.rerender();
      },
      async archive() {
        await actions.archiveHabit(draft.id, !draft.archived);
        toast(draft.archived ? "Habit restored" : "Habit archived", { icon: draft.archived ? "unarchive" : "archive" });
        draft = null;
        go("home", { replace: true });
      },
      async delete() {
        const h = habitById(draft.id);
        if (await deleteHabit2(h)) {
          draft = null;
          go("home", { replace: true });
        }
      },
      async save(el, e, ctx3) {
        draft.name = draft.name.trim();
        draft.checklist = draft.checklist.filter((c) => c.text.trim());
        const nameInput = ctx3.root.querySelector('[data-input="name"]');
        if (!draft.name) {
          toast("Give your habit a name", { icon: "edit" });
          nameInput && nameInput.focus();
          return;
        }
        if ((draft.type === "count" || draft.type === "measure") && !(draft.target > 0)) return toast("Set a daily goal above 0", { icon: "flag" });
        if (draft.frequency.kind === "weekdays" && !draft.frequency.days.length) return toast("Pick at least one day", { icon: "event" });
        if (draft.type !== "count" && draft.type !== "measure") {
          draft.target = 1;
        }
        if (draft.type !== "yesno") draft.checklist = [];
        const editing = !!original;
        const saved = draft;
        draft = null;
        await actions.saveHabit(saved);
        toast(editing ? "Habit updated" : `${saved.name} added`, { icon: "check_circle" });
        if (editing) back();
        else go("home", { replace: true });
      }
    }
  };
  function addStep(ctx3) {
    const inp = ctx3.root.querySelector('[data-input="cl-new"]');
    const text = inp.value.trim();
    if (!text) return;
    draft.checklist.push({ id: uid("c-"), text });
    ctx3.rerender();
    const again = ctx3.root.querySelector('[data-input="cl-new"]');
    again && again.focus();
  }

  // js/screens/habit-stats.js
  init_store();
  init_stats();
  init_dates();
  init_dom();
  var shownYear = null;
  function yearGrid(h, year) {
    const ws = weekStart();
    const t = today();
    const first = `${year}-01-01`;
    const last = `${year}-12-31`;
    let cells = "";
    let months = "";
    let c = 0;
    for (let col = weekStartOf(first, ws); col <= last; col = addDays(col, 7), c++) {
      for (let r = 0; r < 7; r++) {
        const k = addDays(col, r);
        if (k < first || k > last) cells += '<i class="x"></i>';
        else if (k > t || k < h.startDate) cells += '<i class="out"></i>';
        else cells += isDone(h, getVal(state.logs, h.id, k)) ? '<i class="on"></i>' : "<i></i>";
        if (k.slice(8) === "01" && k >= first && k <= last) months += `<span style="grid-column:${c + 1}">${MON[Number(k.slice(5, 7)) - 1]}</span>`;
      }
    }
    return `<div class="yr-wrap" data-keep="yr"><div class="yr-months">${months}</div><div class="yr-grid">${cells}</div></div>`;
  }
  function monthBars(h) {
    const t = today();
    const rows = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Number(t.slice(0, 4)), Number(t.slice(5, 7)) - 1 - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const prefix = `${y}-${String(m + 1).padStart(2, "0")}`;
      const logs = state.logs[h.id] || {};
      let n = 0;
      if (h.type === "quit") {
        const dim = new Date(y, m + 1, 0).getDate();
        for (let dd = 1; dd <= dim; dd++) {
          const k = `${prefix}-${String(dd).padStart(2, "0")}`;
          if (k >= h.startDate && k <= t && !getVal(state.logs, h.id, k)) n++;
        }
      } else {
        for (const k in logs) if (k.startsWith(prefix) && isDone(h, logs[k])) n++;
      }
      rows.push({ label: MON[m].slice(0, 1), full: `${MON[m]} ${y}`, n });
    }
    const max = Math.max(1, ...rows.map((r) => r.n));
    return `<div class="bars">${rows.map((r) => `<div class="bar-col" title="${r.full}: ${r.n}"><span class="v">${r.n || ""}</span><div class="b ${r.n ? "" : "zero"}" style="height:${Math.max(3, r.n / max * 100)}%"></div><span class="lab">${r.label}</span></div>`).join("")}</div>`;
  }
  function weekdayBars(h) {
    const ws = weekStart();
    const t = today();
    const done2 = [0, 0, 0, 0, 0, 0, 0];
    const due = [0, 0, 0, 0, 0, 0, 0];
    for (const k of eachDay(h.startDate, t)) {
      if (!isScheduled(h, k)) continue;
      const d = dow(k);
      const ok = isDone(h, getVal(state.logs, h.id, k));
      if (k === t && !ok) continue;
      due[d]++;
      if (ok) done2[d]++;
    }
    return `<div class="bars" style="height:120px">${weekdayOrder(ws).map((d) => {
      const p = due[d] ? done2[d] / due[d] : 0;
      return `<div class="bar-col"><span class="v">${due[d] ? Math.round(p * 100) + "%" : ""}</span><div class="b ${p ? "" : "zero"}" style="height:${Math.max(3, p * 100)}%"></div><span class="lab">${DOW[d].slice(0, 2)}</span></div>`;
    }).join("")}</div>`;
  }
  function streakHistory(info) {
    const top = [...info.runs].sort((a, b) => b.len - a.len).slice(0, 5);
    if (!top.length) return '<p class="muted small">No streaks yet. Complete the habit two days in a row to start one.</p>';
    const max = top[0].len;
    return top.map((r) => `<div class="srow"><span class="when">${esc(fmtShort(r.start))} \u2013 ${esc(fmtShort(r.end))}</span>
    <div class="track"><div class="fillbar" style="width:${r.len / max * 100}%"></div></div><span class="n">${esc(plural(r.len, info.unit))}</span></div>`).join("");
  }
  var habit_stats_default = {
    id: "stats",
    layout: "wide",
    render({ params: [id3] }) {
      const h = habitById(id3);
      if (!h) return `<div class="topbar"><button class="icon-btn" data-act="back">${icon("arrow_back")}</button></div><div class="empty"><h2>Habit not found</h2></div>`;
      const t = today();
      const ws = weekStart();
      const info = streakInfo(h, state.logs, t, ws);
      const eff = efficiency(h, state.logs, t, ws);
      const sc = habitScore(h, state.logs, t) * 100;
      const tot = totals(h, state.logs, t);
      const y0 = yearOf(h.startDate);
      const y1 = yearOf(t);
      if (!shownYear || shownYear < y0 || shownYear > y1) shownYear = y1;
      const u = info.unit === "week" ? " wk" : "";
      const valueStats = h.type === "count" || h.type === "measure" ? `<div class="stat"><b>${fmtNum(tot.days ? Math.round(tot.sum / tot.days) : 0)}</b><span>Daily avg ${esc(h.unit || "")}</span></div>` : `<div class="stat"><b>${tot.days}</b><span>Days tracked</span></div>`;
      return `<div class="topbar" style="${habitVars(h.color)}">
        <button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button>
        <h1>Statistics</h1>
        <button class="icon-btn" data-act="go" data-to="share-${id3}" aria-label="Share progress">${icon("share")}</button>
      </div>
      <div class="scroll" data-keep="stats-${id3}" style="${habitVars(h.color)}">
        <div class="pad row" style="margin:0 0 14px"><div class="hicon" style="background:var(--c);color:var(--on-c);width:40px;height:40px">${icon(h.icon)}</div><div class="grow"><div class="hname">${esc(h.name)}</div><div class="hsub">Since ${esc(fmtMedium(h.startDate))}</div></div></div>
        <div class="stat-grid">
          <div class="stat"><b>${info.current}${u}</b><span>Current streak</span></div>
          <div class="stat"><b>${info.best}${u}</b><span>Best streak</span></div>
          <div class="stat"><b>${Math.round(eff * 100)}%</b><span>Efficiency</span></div>
          <div class="stat"><b>${sc.toFixed(1)}%</b><span>Habit score</span></div>
          <div class="stat"><b>${tot.done}</b><span>${h.type === "quit" ? "Clean days" : "Times done"}</span></div>
          ${valueStats}
        </div>
        <div class="panels"><div class="panel span2">
          <div class="panel-head"><h3>Year progress</h3>
            <div class="yr-nav"><button data-act="year" data-d="-1" ${shownYear <= y0 ? "disabled" : ""} aria-label="Previous year">${icon("chevron_left")}</button>${shownYear}<button data-act="year" data-d="1" ${shownYear >= y1 ? "disabled" : ""} aria-label="Next year">${icon("chevron_right")}</button></div></div>
          ${yearGrid(h, shownYear)}
        </div>
        <div class="panel"><div class="panel-head"><h3>${h.type === "quit" ? "Clean days per month" : "Completions per month"}</h3><span class="muted small">Last 12 months</span></div>${monthBars(h)}</div>
        <div class="panel"><div class="panel-head"><h3>By weekday</h3><span class="muted small">Success rate</span></div>${weekdayBars(h)}</div>
        <div class="panel span2"><div class="panel-head"><h3>Best streaks</h3></div>${streakHistory(info)}</div></div>
        <div class="bottom-space"></div>
      </div>`;
    },
    mount(root, ctx3, isNew) {
      const yr = root.querySelector(".yr-wrap");
      if (yr && isNew) yr.scrollLeft = yr.scrollWidth;
    },
    actions: {
      year(el, e, ctx3) {
        shownYear += Number(el.dataset.d);
        ctx3.rerender();
      }
    }
  };

  // js/screens/score.js
  init_store();
  init_stats();
  init_dom();
  init_overlays();
  var mode2 = "categories";
  var score_default = {
    id: "score",
    layout: "wide",
    render() {
      const habits = activeHabits();
      const t = today();
      const score = overallScore(habits, state.logs, t);
      const cats = state.categories.map((c) => ({ ...c, habits: habits.filter((h) => h.categoryId === c.id) })).filter((c) => c.habits.length);
      const loose = habits.filter((h) => !h.categoryId || !state.categories.some((c) => c.id === h.categoryId));
      if (loose.length && cats.length) cats.push({ id: "none", name: "Uncategorized", color: "#90A4AE", habits: loose });
      if (!cats.length) mode2 = "habits";
      const cards = mode2 === "categories" ? cats.map((c) => {
        const p = overallScore(c.habits, state.logs, t);
        return `<div class="sg-card" style="${habitVars(c.color)}">${smallGauge(p / 100, c.color)}<div class="nm">${esc(c.name)}</div><span class="pct">${p.toFixed(1)}%</span></div>`;
      }).join("") : habits.map((h) => {
        const p = habitScore(h, state.logs, t) * 100;
        return `<button class="sg-card" style="${habitVars(h.color)}" data-act="open-habit" data-id="${h.id}">${smallGauge(p / 100, h.color)}<div class="nm">${esc(h.name)}</div><span class="pct">${p.toFixed(1)}%</span></button>`;
      }).join("");
      return `<div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button>
        <h1>Habit Score <button class="icon-btn sm" data-act="info" aria-label="How the score works" style="color:var(--text-3)">${icon("info")}</button></h1>
        <button class="icon-btn circle" data-act="go" data-to="share" aria-label="Share">${icon("share")}</button>
      </div>
      <div class="scroll" data-keep="score"><div class="score-layout">
        <div class="score-card" style="--gc:${bandColor(score)}">
          <h3>Overall Score</h3>
          ${bigGauge(score)}
          <span class="score-chip">${score.toFixed(2)} out of 100</span>
        </div>
        <div class="score-right">${habits.length ? `<div class="score-toggle"><button class="link-btn" data-act="mode">${mode2 === "categories" ? `Categories (${cats.length})` : `Habits (${habits.length})`}${icon("arrow_drop_down")}</button></div>
        <div class="score-grid">${cards}</div>` : '<div class="empty"><p>Add habits to start building your score.</p></div>'}</div></div>
        <div class="bottom-space"></div>
      </div>`;
    },
    actions: {
      async mode(el, e, ctx3) {
        const v = await popover(el, [
          { label: "By category", icon: "category", value: "categories", on: mode2 === "categories" },
          { label: "By habit", icon: "checklist", value: "habits", on: mode2 === "habits" }
        ]);
        if (v) {
          mode2 = v;
          ctx3.rerender();
        }
      },
      info() {
        openSheet({ html: `<div class="sheet-title">${icon("speed")}How Habit Score works</div>
        <p style="line-height:1.6">Each habit has a score from 0 to 100 that rises a little every time you complete it and falls when you miss a scheduled day. Recent days count more than old ones, so a comeback shows up quickly.</p>
        <p style="line-height:1.6;margin-top:12px">Habits on a weekly target are scored against their target, not every day. The overall score is the average of your habits, with older habits weighing more than new ones.</p>
        <div class="row" style="margin-top:18px;gap:16px;flex-wrap:wrap">
          <span class="row" style="gap:6px"><i class="color-dot" style="--c:#E5534B"></i>0\u201333 Building</span>
          <span class="row" style="gap:6px"><i class="color-dot" style="--c:#E2B24C"></i>33\u201366 Forming</span>
          <span class="row" style="gap:6px"><i class="color-dot" style="--c:#3FA266"></i>66\u2013100 Strong</span>
        </div>` });
      }
    }
  };

  // js/screens/settings.js
  init_store();
  init_dom();
  init_config();
  init_overlays();
  init_achievements();

  // js/screens/lock.js
  init_dom();
  init_overlays();
  init_config();
  var hashPin = (pin) => [...`${APP.name}:${pin}`].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(36);
  function keypad() {
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "bio", "0", "del"];
    return `<div class="keypad">${keys.map((k) => {
      if (k === "bio") return `<button data-k="bio" aria-label="Use biometrics">${icon("fingerprint")}</button>`;
      if (k === "del") return `<button data-k="del" aria-label="Delete">${icon("backspace")}</button>`;
      return `<button data-k="${k}">${k}</button>`;
    }).join("")}</div>`;
  }
  var dots = (n) => `<div class="pin-dots">${[0, 1, 2, 3].map((i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>`;
  function showLock(pinHash) {
    return new Promise((resolve2) => {
      const el = document.createElement("div");
      el.className = "lock";
      let pin = "";
      const draw = (msg = "Enter your PIN") => {
        el.innerHTML = `<div class="app-logo" style="width:64px;height:64px;border-radius:18px;margin:0">${icon("check")}</div><h2>${msg}</h2><div class="dots">${dots(pin.length)}</div>${keypad()}`;
      };
      draw();
      document.body.appendChild(el);
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-k]");
        if (!b) return;
        const k = b.dataset.k;
        if (k === "bio") {
          toast("Biometric unlock is available in the mobile app", { icon: "fingerprint" });
          return;
        }
        if (k === "del") pin = pin.slice(0, -1);
        else if (pin.length < 4) pin += k;
        el.querySelector(".dots").innerHTML = dots(pin.length);
        if (pin.length === 4) {
          if (hashPin(pin) === pinHash) {
            el.remove();
            resolve2();
            return;
          }
          pin = "";
          const d = el.querySelector(".dots");
          d.classList.add("shake");
          setTimeout(() => draw("Wrong PIN, try again"), 420);
        }
      });
    });
  }
  function setupPin() {
    return new Promise((resolve2) => {
      let first = null;
      let pin = "";
      let result = null;
      const body = (title) => `<div class="center" style="display:grid;justify-items:center;gap:22px;padding:6px 0 10px">
      <div class="sheet-title" style="margin:0">${title}</div><div class="dots">${dots(pin.length)}</div>${keypad().replace('data-k="bio"', 'data-k="none" class="blank" disabled').replace(icon("fingerprint"), "")}</div>`;
      openSheet({
        html: body("Choose a 4-digit PIN"),
        onMount: (api) => {
          api.body.onclick = (e) => {
            const b = e.target.closest("[data-k]");
            if (!b || b.dataset.k === "none") return;
            if (b.dataset.k === "del") pin = pin.slice(0, -1);
            else if (pin.length < 4) pin += b.dataset.k;
            api.body.querySelector(".dots").innerHTML = dots(pin.length);
            if (pin.length < 4) return;
            if (!first) {
              first = pin;
              pin = "";
              setTimeout(() => {
                api.body.innerHTML = body("Confirm your PIN");
              }, 150);
              return;
            }
            if (pin === first) {
              result = hashPin(pin);
              api.close();
              return;
            }
            first = null;
            pin = "";
            setTimeout(() => {
              api.body.innerHTML = body("PINs didn't match. Choose a PIN");
            }, 150);
          };
        },
        onClose: () => resolve2(result)
      });
    });
  }

  // js/screens/settings.js
  init_api();
  var THEMES = [["system", "System default", "brightness_auto"], ["dark", "Dark", "dark_mode"], ["light", "Light", "light_mode"]];
  var WEEK = [[1, "Monday"], [0, "Sunday"], [6, "Saturday"]];
  var item = ({ act, ic: ic2, title, sub = "", val = "", chev = true, extra = "", danger = false, data = "" }) => `<button class="item${danger ? " danger" : ""}" data-act="${act}" ${data}><span class="lead">${icon(ic2)}</span>
    <div class="txt"><div class="ttl">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ""}</div>
    ${val ? `<span class="val">${val}</span>` : ""}${extra}${chev ? icon("chevron_right", "chev") : ""}</button>`;
  var toggle = (key, ic2, title, sub = "") => {
    const on = !!state.settings[key];
    return `<button class="item" data-act="toggle" data-key="${key}" role="switch" aria-checked="${on}"><span class="lead">${icon(ic2)}</span>
    <div class="txt"><div class="ttl">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ""}</div><span class="switch ${on ? "on" : ""}"></span></button>`;
  };
  var settings_default = {
    id: "settings",
    render() {
      const s = state.settings;
      const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
      const banner = s.premium ? `<button class="ult-banner" data-act="go" data-to="ultimate"><span class="ic-wrap">${icon("workspace_premium")}</span><div><b>${esc(APP.name)} Ultimate</b><span>You have every feature unlocked</span></div>${icon("chevron_right", "chev")}</button>` : `<button class="ult-banner" data-act="go" data-to="ultimate"><span class="ic-wrap">${icon("workspace_premium")}</span><div><b>Get ${esc(APP.name)} Ultimate</b><span>Theme colors, unlimited insights and more</span></div>${icon("chevron_right", "chev")}</button>`;
      return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button><h1>Settings</h1></div>
      <div class="scroll" data-keep="settings">
        ${banner}
        <div class="group-label">General</div>
        <div class="group">
          ${item({ act: "home-view", ic: "dashboard", title: "Home screen", val: esc(HOME_VIEWS.find((v) => v.id === s.homeView)?.label || "") })}
          ${item({ act: "week-start", ic: "calendar_view_week", title: "Week starts on", val: WEEK.find(([d]) => d === s.weekStart)?.[1] || "Monday" })}
          ${item({ act: "language", ic: "language", title: "Language", val: esc(LANGUAGES.find(([c]) => c === s.language)?.[1] || "English") })}
        </div>
        <div class="group-label">Appearance</div>
        <div class="group">
          ${item({ act: "theme", ic: "contrast", title: "Theme", val: THEMES.find(([v]) => v === s.theme)?.[1] })}
          ${item({ act: "accent", ic: "palette", title: "App theme color", sub: s.premium ? "" : "Ultimate", extra: `<span class="color-dot" style="--c:${s.accent}"></span>` })}
        </div>
        <div class="group-label">Habits</div>
        <div class="group">
          ${item({ act: "go", data: 'data-to="manage-habits"', ic: "swap_vert", title: "Manage & reorder habits", val: String(activeHabits().length) })}
          ${item({ act: "go", data: 'data-to="categories"', ic: "category", title: "Categories", val: String(state.categories.length) })}
          ${item({ act: "go", data: 'data-to="archive"', ic: "archive", title: "Archived habits", val: String(archivedHabits().length) })}
        </div>
        <div class="group-label">Journal & celebrations</div>
        <div class="group">
          ${toggle("hideStreaksInTimeline", "bolt", "Hide streaks from timeline", "Only show your notes in the journal")}
          ${toggle("confetti", "celebration", "Confetti animation", "When you complete a habit")}
          ${toggle("achievementSound", "music_note", "Achievement sound")}
          ${item({ act: "go", data: 'data-to="achievements"', ic: "trophy", title: "Achievements", val: `${unlocked}/${ACHIEVEMENTS.length}` })}
        </div>
        <div class="group-label">Notifications</div>
        <div class="group">${toggle("reminders", "notifications", "Habit reminders", "Set times per habit when editing it")}</div>
        <div class="group-label">Sync & data</div>
        <div class="group">
          ${syncItem()}
          ${item({ act: "export", ic: "download", title: "Export data", sub: "Copy or download a JSON backup" })}
          <label class="item" style="position:relative;cursor:pointer"><span class="lead">${icon("upload")}</span><div class="txt"><div class="ttl">Import data</div><div class="sub">Restore from an exported file</div></div>${icon("chevron_right", "chev")}
            <input type="file" accept="application/json,.json" data-input="import" style="position:absolute;inset:0;opacity:0;cursor:pointer" aria-label="Import data"></label>
          <button class="item" data-act="lock" role="switch" aria-checked="${!!s.lock?.enabled}"><span class="lead">${icon("lock")}</span><div class="txt"><div class="ttl">App lock</div><div class="sub">Require a PIN to open the app</div></div><span class="switch ${s.lock?.enabled ? "on" : ""}"></span></button>
          ${item({ act: "reset", ic: "restart_alt", title: "Reset data", danger: true, chev: false })}
        </div>
        <div class="group-label">More</div>
        <div class="group">
          ${item({ act: "go", data: 'data-to="wrapped"', ic: "auto_awesome_motion", title: `${esc(APP.name)} Wrapped ${(/* @__PURE__ */ new Date()).getFullYear()}`, sub: "Your year in habits" })}
          ${item({ act: "go", data: 'data-to="share"', ic: "share", title: "Share progress" })}
          ${item({ act: "go", data: 'data-to="widgets"', ic: "widgets", title: "Home screen widgets" })}
        </div>
        <div class="group-label">About</div>
        <div class="group">
          ${item({ act: "rate", ic: "star", title: `Rate ${esc(APP.name)}` })}
          ${item({ act: "feedback", ic: "mail", title: "Send feedback" })}
          ${item({ act: "link", data: 'data-k="privacy"', ic: "shield", title: "Privacy policy" })}
          ${item({ act: "link", data: 'data-k="terms"', ic: "description", title: "Terms of service" })}
        </div>
        <div class="about">${esc(APP.name)} \xB7 ${esc(APP.tagline)}<br>Version ${esc(APP.version)}</div>
      </div>`;
    },
    inputs: {
      async import(el) {
        const f = el.files && el.files[0];
        if (!f) return;
        el.value = "";
        try {
          const data = JSON.parse(await f.text());
          const where = mode() === "sheets" ? " This also replaces everything in your Google Sheet." : "";
          if (!await confirmDialog("Replace all data?", `Your current habits, logs and journal will be replaced by the file you picked.${where}`, "Import", "primary")) return;
          await actions.importData(data);
          toast("Data imported", { icon: "check_circle" });
        } catch (e) {
          toast(e.message && e.message.includes("export") ? e.message : "That file couldn't be read", { icon: "error" });
        }
      }
    },
    actions: {
      async "home-view"() {
        const v = await optionSheet({ title: "Home screen", value: state.settings.homeView, options: HOME_VIEWS.map((x) => ({ value: x.id, label: x.label, sub: x.sub, icon: x.icon })) });
        if (v) actions.updateSettings({ homeView: v });
      },
      async "week-start"() {
        const v = await optionSheet({ title: "Week starts on", value: state.settings.weekStart, options: WEEK.map(([d, l]) => ({ value: d, label: l, icon: "today" })) });
        if (v !== null && v !== void 0) actions.updateSettings({ weekStart: v });
      },
      async language() {
        const v = await optionSheet({ title: "Language", value: state.settings.language, options: LANGUAGES.map(([c, l]) => ({ value: c, label: l })) });
        if (v) {
          actions.updateSettings({ language: v });
          if (v !== "en") toast("Translations are loaded from the backend later. The UI stays in English for now.", { icon: "translate", timeout: 4200 });
        }
      },
      async theme() {
        const v = await optionSheet({ title: "Theme", value: state.settings.theme, options: THEMES.map(([value, label, ic2]) => ({ value, label, icon: ic2 })) });
        if (v) actions.updateSettings({ theme: v });
      },
      accent() {
        if (!state.settings.premium) {
          toast("Custom theme colors are part of Ultimate", { icon: "workspace_premium" });
          go("ultimate");
          return;
        }
        const draw = () => `<div class="sheet-title">App theme color</div>
        <div class="swatches" style="grid-template-columns:repeat(5,1fr);gap:16px">${ACCENTS.map((c) => `<button class="swatch ${c === state.settings.accent ? "on" : ""}" style="${habitVars(c)};width:48px;height:48px" data-c="${c}" aria-label="${c}">${c === state.settings.accent ? icon("check") : ""}</button>`).join("")}</div>
        <p class="hint" style="margin-top:18px">Used for rings, buttons and highlights across the app.</p>`;
        openSheet({ html: draw(), onMount: (api) => api.body.addEventListener("click", async (e) => {
          const b = e.target.closest("[data-c]");
          if (!b) return;
          await actions.updateSettings({ accent: b.dataset.c });
          api.body.innerHTML = draw();
        }) });
      },
      async toggle(el) {
        const key = el.dataset.key;
        const on = !state.settings[key];
        if (key === "reminders" && on && "Notification" in window && Notification.permission === "default") {
          try {
            await Notification.requestPermission();
          } catch {
          }
        }
        actions.updateSettings({ [key]: on });
      },
      async lock() {
        if (state.settings.lock?.enabled) {
          if (await confirmDialog("Turn off app lock?", "Anyone with this device will be able to open the app.", "Turn off", "primary")) actions.updateSettings({ lock: { enabled: false, pin: null } });
          return;
        }
        const pin = await setupPin();
        if (pin) {
          await actions.updateSettings({ lock: { enabled: true, pin } });
          toast("App lock is on", { icon: "lock" });
        }
      },
      sync() {
        openSyncPanel();
      },
      async export() {
        const data = await actions.exportData();
        const json = JSON.stringify(data, null, 2);
        const kb = Math.round(new Blob([json]).size / 1024);
        openSheet({
          html: `<div class="sheet-title">${icon("download")}Export data</div>
          <p class="muted" style="margin-bottom:14px">${data.habits.length} habits, ${data.entries.length} journal notes \xB7 ${kb.toLocaleString()} KB</p>
          <textarea class="input" readonly rows="8" style="font:12px/1.5 ui-monospace,monospace">${esc(json.slice(0, 4e3))}${json.length > 4e3 ? "\n\u2026" : ""}</textarea>
          <div class="row" style="margin-top:16px"><button class="btn block" data-copy>${icon("content_copy")}Copy</button><button class="btn primary block" data-dl>${icon("download")}Download</button></div>`,
          onMount: (api) => {
            api.body.querySelector("[data-copy]").addEventListener("click", async () => {
              try {
                await navigator.clipboard.writeText(json);
                toast("Copied to clipboard", { icon: "content_copy" });
              } catch {
                toast("Couldn't copy here", { icon: "error" });
              }
            });
            api.body.querySelector("[data-dl]").addEventListener("click", () => {
              try {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
                a.download = `${APP.name.toLowerCase()}-backup-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                toast("Download started", { icon: "download" });
              } catch {
                toast("Downloads are blocked here. Use Copy instead.", { icon: "error" });
              }
            });
          }
        });
      },
      async reset() {
        const where = mode() === "sheets" ? "This replaces everything in your Google Sheet and on every connected device." : "This replaces everything stored in this browser.";
        const v = await openDialog({ title: "Reset data?", message: `Choose what to start with. ${where}`, actions: [
          { label: "Start fresh (empty)", value: "empty", kind: "danger" },
          { label: "Load sample data", value: "sample", kind: "" },
          { label: "Cancel", value: null, kind: "ghost" }
        ] });
        if (!v) return;
        await actions.resetData(v);
        toast(v === "empty" ? "All data cleared" : "Sample data loaded", { icon: "restart_alt" });
        go("home", { replace: true });
      },
      rate() {
        toast(`Thanks for supporting ${APP.name}!`, { icon: "favorite" });
      },
      feedback() {
        openSheet({
          html: `<div class="sheet-title">${icon("mail")}Send feedback</div>
          <form><textarea class="input" rows="5" placeholder="What's working, what isn't, what you'd love to see\u2026" required></textarea>
          <button class="btn primary block" style="margin-top:14px">Send</button></form>`,
          onMount: (api) => api.body.querySelector("form").addEventListener("submit", (e) => {
            e.preventDefault();
            api.close();
            toast("Feedback saved. It will be sent once the backend is connected.", { icon: "check_circle", timeout: 3600 });
          })
        });
      },
      link(el) {
        const url = APP.links && APP.links[el.dataset.k];
        if (url) window.open(url, "_blank", "noopener");
        else toast("Add the URL in js/config.js (APP.links)", { icon: "link" });
      }
    }
  };
  function syncItem() {
    const v = syncView();
    const on = mode() === "sheets";
    return item({ act: "sync", ic: on ? v.icon : "table_view", title: "Google Sheet sync", sub: on ? `${v.label} \xB7 ${v.sub}` : "Off \xB7 data stays in this browser" });
  }

  // js/screens/archive.js
  init_store();
  init_stats();
  init_dom();
  init_overlays();
  var archive_default = {
    id: "archive",
    render() {
      const list2 = archivedHabits();
      const rows = list2.map((h) => {
        const t = totals(h, state.logs, today());
        const best = streakInfo(h, state.logs, today(), weekStart()).best;
        return `<div class="item" style="${habitVars(h.color)}">
        <span class="lead col" data-act="open-habit" data-id="${h.id}">${icon(h.icon)}</span>
        <div class="txt" data-act="open-habit" data-id="${h.id}" style="cursor:pointer"><div class="ttl">${esc(h.name)}</div><div class="sub">${t.done} check-ins \xB7 best streak ${best}</div></div>
        <button class="icon-btn sm" data-act="restore" data-id="${h.id}" aria-label="Restore ${esc(h.name)}">${icon("unarchive")}</button>
        <button class="icon-btn sm" data-act="remove" data-id="${h.id}" aria-label="Delete ${esc(h.name)}">${icon("delete")}</button>
      </div>`;
      }).join("");
      return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button><h1>Archived habits</h1></div>
      <div class="scroll">${list2.length ? `<div class="group">${rows}</div><p class="hint pad" style="margin-top:12px">Archived habits keep their streaks and journal. Restore one to bring it back to your home screen.</p>` : `<div class="empty"><div class="art">${icon("inventory_2")}</div><h2>Nothing archived</h2><p>Archive a habit you've paused to hide it from home while keeping its history.</p></div>`}</div>`;
    },
    actions: {
      async restore(el) {
        await actions.archiveHabit(el.dataset.id, false);
        toast("Habit restored", { icon: "unarchive" });
      },
      remove(el) {
        deleteHabit2(state.habits.find((h) => h.id === el.dataset.id));
      }
    }
  };

  // js/screens/achievements.js
  init_store();
  init_achievements();
  init_dates();
  init_dom();
  init_overlays();
  var medal = (a) => `<div class="medal">${icon(a.icon)}${a.num ? `<span class="num">${a.num.toLocaleString()}</span>` : ""}</div>`;
  function celebrateAchievements(ids) {
    const list2 = ids.map((id3) => ACHIEVEMENTS.find((a2) => a2.id === id3)).filter(Boolean);
    if (!list2.length) return;
    if (state.settings.achievementSound) chime();
    if (state.settings.confetti) confettiRain(["#FFDB0D", "#FFF3A6", "#FFFFFF", "#C9A800"]);
    const a = list2[0];
    openSheet({
      html: `<div class="celebrate">${medal(a)}
      <p class="muted" style="font-weight:600;margin-bottom:6px">Achievement unlocked</p>
      <h2 style="font-size:26px;font-weight:700">${esc(a.title)}</h2>
      <p class="muted" style="margin-top:6px">${esc(a.desc)}</p>
      ${list2.length > 1 ? `<p class="small dim" style="margin-top:10px">+${list2.length - 1} more unlocked</p>` : ""}
      <div class="row" style="margin-top:24px"><button class="btn block" data-go>See all</button><button class="btn primary block" data-ok>Nice!</button></div></div>`,
      onMount: (api) => {
        api.body.querySelector("[data-ok]").addEventListener("click", () => api.close());
        api.body.querySelector("[data-go]").addEventListener("click", () => {
          api.close();
          location.hash = "achievements";
        });
      }
    });
  }
  var achievements_default = {
    id: "achievements",
    render() {
      const got = state.achievements;
      const n = ACHIEVEMENTS.filter((a) => got[a.id]).length;
      const tiles = ACHIEVEMENTS.map((a) => {
        const on = !!got[a.id];
        return `<div class="ach ${on ? "" : "locked"}">${on ? medal(a) : `<div class="medal">${icon("lock")}</div>`}
        <b>${esc(a.title)}</b><span>${esc(a.desc)}</span>${on ? `<span class="when">${esc(fmtMedium(got[a.id]))}</span>` : ""}</div>`;
      }).join("");
      return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button><h1>Achievements</h1></div>
      <div class="scroll" data-keep="ach">
        <div class="ach-hero"><div class="rbtn">${ring(n / ACHIEVEMENTS.length, { size: 76, stroke: 6 })}<span>${n}</span></div>
          <div><b>${n} of ${ACHIEVEMENTS.length} unlocked</b><span>Keep your streaks going to earn the rest.</span></div></div>
        <div class="ach-grid">${tiles}</div><div class="bottom-space"></div>
      </div>`;
    }
  };

  // js/screens/ultimate.js
  init_config();
  init_store();
  init_dom();
  init_config();
  init_overlays();
  var PERKS = [
    ["palette", "Custom app theme color", "Make the app yours"],
    ["query_stats", "Habit Score & advanced stats", "Year grids, weekday trends, streak history"],
    ...FEATURES.media ? [["photo_library", "Unlimited photos & voice notes", "Log your journey in full"]] : [["edit_note", "Unlimited journal notes", "Log your journey in full"]],
    ["widgets", "All home screen widgets", "Streak, month and habit list styles"],
    ["auto_awesome_motion", `${APP.name} Wrapped`, "Your year in habits"]
  ];
  var plan = "yearly";
  var busy = false;
  var ultimate_default = {
    id: "ultimate",
    layout: "narrow",
    render() {
      const s = state.settings;
      if (s.premium) {
        const p = PLANS.find((x) => x.id === s.plan);
        return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Close">${icon("close")}</button><h1></h1></div>
        <div class="scroll"><div class="pw"><div class="pw-done">
          <div class="app-logo">${icon("workspace_premium")}</div>
          <h1 style="font-size:28px;font-weight:700">You're on Ultimate</h1>
          <p class="muted" style="margin-top:8px">${p ? `${esc(p.title)} plan` : "All features unlocked"}. Thanks for supporting ${esc(APP.name)}.</p>
        </div>
        <div class="pw-feats" style="margin-top:24px">${PERKS.map(([ic2, t, sub]) => `<div class="pw-feat">${icon(ic2)}<div class="grow">${esc(t)}<small>${esc(sub)}</small></div>${icon("check_circle")}</div>`).join("")}</div></div></div>`;
      }
      return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Close">${icon("close")}</button><h1></h1>
        <button class="link-btn" data-act="restore" style="padding:0 10px">Restore</button></div>
      <div class="scroll"><div class="pw">
        <div class="pw-hero"><div class="app-logo">${icon("check")}</div>
          <h1>${esc(APP.name)} Ultimate</h1><p>Everything you need to build habits that last.</p></div>
        <div class="pw-feats">${PERKS.map(([ic2, t, sub]) => `<div class="pw-feat">${icon(ic2)}<div class="grow">${esc(t)}<small>${esc(sub)}</small></div></div>`).join("")}</div>
        <div class="plans" role="radiogroup">${PLANS.map((p) => `<button class="plan ${plan === p.id ? "on" : ""}" data-act="plan" data-id="${p.id}" role="radio" aria-checked="${plan === p.id}">
          ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}<span class="radio"></span>
          <span class="grow"><b>${esc(p.title)}</b><span>${esc(p.sub)}</span></span><span class="price">${esc(p.price)}</span></button>`).join("")}</div>
        <button class="btn primary block" data-act="buy" ${busy ? "disabled" : ""}>${busy ? "Processing\u2026" : "Continue"}</button>
        <p class="pw-fine">Subscriptions renew automatically until cancelled. Lifetime is a one-time purchase.</p>
      </div></div>`;
    },
    actions: {
      plan(el, e, ctx3) {
        plan = el.dataset.id;
        ctx3.rerender();
      },
      async buy(el, e, ctx3) {
        busy = true;
        ctx3.rerender();
        try {
          await actions.purchase(plan);
          if (state.settings.confetti) confettiRain();
          toast(`Welcome to ${APP.name} Ultimate`, { icon: "workspace_premium" });
        } finally {
          busy = false;
          ctx3.rerender();
        }
      },
      async restore() {
        const r = await actions.restorePurchases();
        toast(r.premium ? "Purchase restored" : "No previous purchase found", { icon: r.premium ? "check_circle" : "info" });
      },
      back() {
        back();
      }
    }
  };

  // js/screens/wrapped.js
  init_config();
  init_store();
  init_stats();
  init_dates();
  init_dom();
  init_config();
  var index = 0;
  var DAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function compute() {
    const t = today();
    const year = Number(t.slice(0, 4));
    const first = `${year}-01-01`;
    const ws = weekStart();
    const habits = state.habits;
    const perDay = {};
    const byDow = [0, 0, 0, 0, 0, 0, 0];
    const byMonth = Array(12).fill(0);
    const perHabit = {};
    let total = 0;
    for (const h of habits) {
      if (h.type === "quit") continue;
      const logs = state.logs[h.id] || {};
      for (const k in logs) {
        if (k < first || k > t || !isDone(h, logs[k])) continue;
        total++;
        perDay[k] = (perDay[k] || 0) + 1;
        byDow[(/* @__PURE__ */ new Date(`${k}T12:00:00`)).getDay()]++;
        byMonth[Number(k.slice(5, 7)) - 1]++;
        perHabit[h.id] = (perHabit[h.id] || 0) + 1;
      }
    }
    let streak = { len: 0, habit: null, unit: "day" };
    let consistent = { eff: -1, habit: null };
    for (const h of habits) {
      const info = streakInfo(h, state.logs, t, ws);
      for (const r of info.runs) {
        const days2 = info.unit === "week" ? r.len * 7 : r.len;
        if (r.end >= first && days2 > (streak.unit === "week" ? streak.len * 7 : streak.len)) streak = { len: r.len, habit: h, unit: info.unit };
      }
      if (diffDays(h.startDate, t) >= 14 && !h.archived) {
        const e = efficiency(h, state.logs, t, ws);
        if (e > consistent.eff) consistent = { eff: e, habit: h };
      }
    }
    const active = habits.filter((h) => !h.archived);
    let perfect = 0;
    for (const k of eachDay(first > earliest(habits, t) ? first : earliest(habits, t), t)) if (dayProgress(active, state.logs, k, ws).perfect) perfect++;
    const entries = state.entries.filter((e) => e.date >= first);
    const topId = Object.keys(perHabit).sort((a, b) => perHabit[b] - perHabit[a])[0];
    const days = Math.max(1, diffDays(first > earliest(habits, t) ? first : earliest(habits, t), t) + 1);
    return {
      year,
      total,
      perDay,
      perfect,
      days,
      avg: total / days,
      dow: byDow.indexOf(Math.max(...byDow)),
      month: byMonth.indexOf(Math.max(...byMonth)),
      monthCount: Math.max(...byMonth),
      streak,
      consistent,
      top: topId ? { habit: habits.find((h) => h.id === topId), n: perHabit[topId] } : null,
      notes: entries.length,
      photos: entries.reduce((n, e) => n + (e.photos ? e.photos.length : 0), 0),
      voice: entries.filter((e) => e.audio).length,
      habitCount: active.length
    };
  }
  var earliest = (habits, t) => habits.reduce((m, h) => h.startDate < m ? h.startDate : m, t);
  function yearHeat(perDay, t, ws) {
    const cols = 26;
    const start = addDays(weekStartOf(t, ws), -7 * (cols - 1));
    let out = "";
    for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) {
      const k = addDays(start, c * 7 + r);
      out += k > t ? '<i style="visibility:hidden"></i>' : `<i class="${perDay[k] ? "on" : ""}" style="${perDay[k] ? `opacity:${Math.min(1, 0.35 + perDay[k] / 5)}` : ""}"></i>`;
    }
    return out;
  }
  function slides(d) {
    const accent = state.settings.accent || "#FFDB0D";
    const s = [
      { bg: accent, fg: onColor(accent), html: `<div class="wr-kicker">${esc(APP.name)} Wrapped</div><div class="wr-h" style="font-size:clamp(44px,13vw,72px)">Your ${d.year} in habits</div><p class="wr-p">Tap to see how your year went.</p>` },
      { bg: "#0E0E0F", fg: "#FFFFFF", html: `<div class="wr-kicker">This year you ticked off</div><div class="wr-big">${d.total.toLocaleString()}</div><div class="wr-h">check-ins</div>
      <p class="wr-p">Across ${plural(d.habitCount, "habit")}. That's ${d.avg.toFixed(1)} a day on average.</p><div class="wr-heat" style="color:${accent}">${yearHeat(d.perDay, today(), weekStart())}</div>` }
    ];
    if (d.streak.habit) s.push({ bg: d.streak.habit.color, fg: onColor(d.streak.habit.color), html: `<div class="wr-kicker">Longest streak</div><div class="wr-big">${d.streak.len}</div><div class="wr-h">${d.streak.unit === "week" ? "weeks" : "days"} in a row</div><p class="wr-p">on <b>${esc(d.streak.habit.name)}</b>. Nothing broke the chain.</p>` });
    if (d.consistent.habit) s.push({ bg: "#000000", fg: "#FFFFFF", html: `<div class="wr-kicker">Most consistent</div><div class="wr-h" style="color:${d.consistent.habit.color}">${esc(d.consistent.habit.name)}</div><p class="wr-p">Done on ${Math.round(d.consistent.eff * 100)}% of the days it was due.</p>${d.top ? `<p class="wr-p">Your most ticked-off habit was <b>${esc(d.top.habit.name)}</b>, ${d.top.n} times.</p>` : ""}` });
    if (d.total) s.push({ bg: "#1B1B1D", fg: "#FFFFFF", html: `<div class="wr-kicker">Your rhythm</div><div class="wr-h">${DAY_LONG[d.dow]}s are your day.</div><p class="wr-p">${MONTH[d.month]} was your busiest month, with ${d.monthCount} check-ins.</p>` });
    s.push({ bg: "#E0646F", fg: "#000000", html: `<div class="wr-kicker">Perfect days</div><div class="wr-big">${d.perfect}</div><div class="wr-h">days with every habit done</div>` });
    s.push({ bg: "#0E0E0F", fg: "#FFFFFF", html: `<div class="wr-kicker">Your journal</div><div class="wr-big">${d.notes}</div><div class="wr-h">notes written</div>${FEATURES.media ? `<p class="wr-p">With ${plural(d.photos, "photo")} and ${plural(d.voice, "voice note")} along the way.</p>` : `<p class="wr-p">${d.notes ? "Small notes add up to a story worth reading back." : "Next year, try a note when a habit goes well."}</p>`}` });
    s.push({ bg: accent, fg: onColor(accent), final: true, html: `<div class="wr-kicker">${d.year} wrapped</div><div class="wr-h">See you next year.</div>
    <div class="wr-list"><div><span>Check-ins</span><b>${d.total.toLocaleString()}</b></div><div><span>Longest streak</span><b>${d.streak.len} ${d.streak.unit === "week" ? "wk" : "d"}</b></div><div><span>Perfect days</span><b>${d.perfect}</b></div><div><span>Journal notes</span><b>${d.notes}</b></div></div>` });
    return s;
  }
  var wrapped_default = {
    id: "wrapped",
    layout: "story",
    render(ctx3) {
      if (ctx3.isNew) index = 0;
      const list2 = slides(compute());
      index = Math.min(index, list2.length - 1);
      const sl = list2[index];
      return `<div class="wr" style="--wbg:${sl.bg};--wfg:${sl.fg}">
      <div class="wr-bars">${list2.map((_, i) => `<i class="${i <= index ? "on" : ""}"></i>`).join("")}</div>
      <div class="wr-top"><span class="grow">${esc(APP.name)} Wrapped</span><button class="icon-btn" data-act="back" aria-label="Close">${icon("close")}</button></div>
      <button class="wr-tap l" data-act="prev" aria-label="Previous"></button><button class="wr-tap r" data-act="next" aria-label="Next"></button>
      <div class="wr-slide" key="${index}">${sl.html}</div>
      <div class="wr-foot">${sl.final ? `<button class="btn block" style="background:rgba(0,0,0,.12);color:inherit" data-act="share">${icon("share")}Share</button><button class="btn block" style="background:${sl.fg};color:${sl.bg}" data-act="back">Done</button>` : `<span class="small" style="opacity:.6">${index + 1} / ${list2.length}</span>`}</div>
    </div>`;
    },
    mount(root, ctx3, isNew) {
      if (!isNew) return;
      const key = (e) => {
        if (!root.isConnected) {
          removeEventListener("keydown", key);
          return;
        }
        if (e.key === "ArrowRight") {
          index++;
          ctx3.rerender();
        }
        if (e.key === "ArrowLeft" && index > 0) {
          index--;
          ctx3.rerender();
        }
      };
      addEventListener("keydown", key);
    },
    actions: {
      next(el, e, ctx3) {
        const n = slides(compute()).length;
        if (index < n - 1) {
          index++;
          ctx3.rerender();
        }
      },
      prev(el, e, ctx3) {
        if (index > 0) {
          index--;
          ctx3.rerender();
        }
      },
      share() {
        go("share");
      },
      back() {
        back();
      }
    }
  };

  // js/screens/share.js
  init_store();
  init_stats();
  init_dates();
  init_dom();
  init_config();
  init_overlays();
  var subject = "all";
  var period = "month";
  var style = "dark";
  var PERIODS = [["week", "Week", 7], ["month", "Month", 30], ["year", "Year", 365]];
  function stats2() {
    const t = today();
    const ws = weekStart();
    const days = PERIODS.find((p) => p[0] === period)[2];
    const from = addDays(t, -days + 1);
    const h = subject !== "all" && habitById(subject);
    if (h) {
      let done2 = 0;
      let due = 0;
      for (const k of eachDay(from > h.startDate ? from : h.startDate, t)) {
        const ok = isDone(h, getVal(state.logs, h.id, k));
        if (isScheduled(h, k) && !(k === t && !ok)) due++;
        if (ok) done2++;
      }
      const info = streakInfo(h, state.logs, t, ws);
      return { title: h.name, color: h.color, from, nums: [[`${info.current}`, `${info.unit === "week" ? "Week" : "Day"} streak`], [`${done2}`, h.type === "quit" ? "Clean days" : "Check-ins"], [`${due ? Math.round(Math.min(done2, due) / due * 100) : 0}%`, "Success rate"]], habits: [h] };
    }
    const habits = activeHabits();
    let checks = 0;
    for (const k of eachDay(from, t)) {
      for (const x of habits) if (x.type !== "quit" && isDone(x, getVal(state.logs, x.id, k))) checks++;
    }
    const best = habits.reduce((m, x) => {
      const i = streakInfo(x, state.logs, t, ws);
      return Math.max(m, i.unit === "week" ? i.current * 7 : i.current);
    }, 0);
    return { title: "All habits", color: state.settings.accent, from, nums: [[`${checks}`, "Check-ins"], [`${best}`, "Top streak (days)"], [`${overallScore(habits, state.logs, t).toFixed(0)}`, "Habit score"]], habits };
  }
  function heat(s, cols = 20) {
    const t = today();
    const ws = weekStart();
    const start = addDays(weekStartOf(t, ws), -7 * (cols - 1));
    let out = "";
    for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) {
      const k = addDays(start, c * 7 + r);
      if (k > t) {
        out += '<i class="x"></i>';
        continue;
      }
      const p = s.habits.length === 1 ? isDone(s.habits[0], getVal(state.logs, s.habits[0].id, k)) ? 1 : 0 : dayProgress(s.habits, state.logs, k, ws).value;
      out += p >= 1 ? '<i class="on"></i>' : p > 0 ? `<i style="opacity:${(0.18 + p * 0.7).toFixed(2)}"></i>` : "<i></i>";
    }
    return out;
  }
  function shareText(s) {
    const label = PERIODS.find((p) => p[0] === period)[1].toLowerCase();
    return `My ${s.title === "All habits" ? "habit" : s.title} progress this ${label} on ${APP.name}: ${s.nums.map(([n, l]) => `${n} ${l.toLowerCase()}`).join(", ")}.`;
  }
  var share_default = {
    id: "share",
    layout: "wide",
    render(ctx3) {
      if (ctx3.isNew) subject = ctx3.params[0] && habitById(ctx3.params[0]) ? ctx3.params[0] : "all";
      const s = stats2();
      const card = {
        dark: { bg: "#000000", fg: "#FFFFFF" },
        light: { bg: "#FFFFFF", fg: "#121212" },
        color: { bg: s.color, fg: onColor(s.color) }
      }[style];
      const acc = style === "color" ? card.fg : s.color;
      const habits = activeHabits();
      return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button><h1>Share progress</h1></div>
      <div class="scroll" data-keep="share"><div class="share-layout"><div class="share-left">
        <div class="share-card" style="--sc-bg:${card.bg};--sc-fg:${card.fg};--sc-acc:${acc};--sc-on:${onColor(acc)};${habitVars(acc)};${style === "light" ? "box-shadow:inset 0 0 0 1px var(--line)" : style === "dark" ? "box-shadow:inset 0 0 0 1px #1e1e1f" : ""}">
          <div class="sc-top"><span class="sc-logo">${icon("check")}</span>${esc(APP.name)}<span class="grow">${esc(fmtShort(s.from))} \u2013 ${esc(fmtShort(today()))}</span></div>
          <div class="sc-name">${esc(s.title)}</div>
          <div class="sc-period">${period === "week" ? "Last 7 days" : period === "month" ? "Last 30 days" : "Last 12 months"}</div>
          <div class="sc-nums">${s.nums.map(([n, l]) => `<div><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join("")}</div>
          <div class="sc-heat" style="--sz:clamp(8px, 2.6vw, 14px)">${heat(s)}</div>
          <div class="sc-foot">Built one day at a time \xB7 ${esc(fmtMedium(today()))}</div>
        </div></div><div class="share-right">
        <div class="share-opts">
          <div><div class="field-label">Habit</div><div class="chips scroll-x">
            <button class="chip ${subject === "all" ? "on" : ""}" data-act="subject" data-v="all">${icon("apps")}All habits</button>
            ${habits.map((h) => `<button class="chip ${subject === h.id ? "on" : ""}" data-act="subject" data-v="${h.id}" style="--c:${h.color}"><span class="dot"></span>${esc(h.name)}</button>`).join("")}
          </div></div>
          <div><div class="field-label">Period</div><div class="seg wide">${PERIODS.map(([v, l]) => `<button class="${period === v ? "on" : ""}" data-act="period" data-v="${v}">${l}</button>`).join("")}</div></div>
          <div><div class="field-label">Style</div><div class="seg wide">${[["dark", "Dark"], ["light", "Light"], ["color", "Color"]].map(([v, l]) => `<button class="${style === v ? "on" : ""}" data-act="style" data-v="${v}">${l}</button>`).join("")}</div></div>
        </div>
        <div class="share-actions">
          <button class="btn" data-act="copy">${icon("content_copy")}Copy text</button>
          <button class="btn primary" data-act="share">${icon("share")}Share</button>
        </div></div></div>
      </div>`;
    },
    actions: {
      subject(el, e, ctx3) {
        subject = el.dataset.v;
        ctx3.rerender();
      },
      period(el, e, ctx3) {
        period = el.dataset.v;
        ctx3.rerender();
      },
      style(el, e, ctx3) {
        style = el.dataset.v;
        ctx3.rerender();
      },
      async copy() {
        try {
          await navigator.clipboard.writeText(shareText(stats2()));
          toast("Copied to clipboard", { icon: "content_copy" });
        } catch {
          toast("Couldn't copy here", { icon: "error" });
        }
      },
      async share() {
        const text = shareText(stats2());
        try {
          if (navigator.share) {
            await navigator.share({ title: APP.name, text });
            return;
          }
        } catch (e) {
          if (e && e.name === "AbortError") return;
        }
        try {
          await navigator.clipboard.writeText(text);
          toast("Sharing isn't available here, so the text was copied", { icon: "content_copy" });
        } catch {
          toast("Couldn't share here", { icon: "error" });
        }
      }
    }
  };

  // js/screens/widgets.js
  init_store();
  init_stats();
  init_dates();
  init_dom();
  init_config();
  var done = (h) => h.type === "quit" ? valueOf(h.id, today()) > 0 : isDone(h, valueOf(h.id, today()));
  var chk = (h) => `<button class="wg-chk ${done(h) ? "on" : ""}" data-act="tap" data-id="${h.id}" data-date="${today()}" aria-label="Tick ${esc(h.name)}">${icon(h.type === "quit" ? "close" : "check")}</button>`;
  var streakN = (h) => {
    const i = streakInfo(h, state.logs, today(), weekStart());
    return `<div class="wg-n">${i.current}${icon("local_fire_department")}<small>${i.unit === "week" ? i.current === 1 ? "WEEK" : "WEEKS" : i.current === 1 ? "DAY" : "DAYS"}</small></div>`;
  };
  function small(h) {
    return `<div class="wg s" style="${habitVars(h.color)}"><div class="wg-name" data-act="open-habit" data-id="${h.id}">${esc(h.name)}</div><div class="wg-row">${streakN(h)}${chk(h)}</div></div>`;
  }
  function month(h) {
    const t = today();
    const ws = weekStart();
    const first = `${t.slice(0, 8)}01`;
    const lead = (fromKey(first).getDay() - ws + 7) % 7;
    const dim = new Date(Number(t.slice(0, 4)), Number(t.slice(5, 7)), 0).getDate();
    let cells = weekdayOrder(ws).map((d) => `<span>${DOW_1[d]}</span>`).join("");
    for (let i2 = 0; i2 < lead; i2++) cells += '<i class="x"></i>';
    for (let i2 = 0; i2 < dim; i2++) {
      const k = addDays(first, i2);
      cells += k > t ? '<i class="f"></i>' : `<i class="${isDone(h, getVal(state.logs, h.id, k)) ? "on" : ""}"></i>`;
    }
    const i = streakInfo(h, state.logs, t, ws);
    return `<div class="wg m" style="${habitVars(h.color)}">
    <div class="wg-head">${chk(h)}<span class="grow"></span><div class="wg-n" style="font-size:16px;flex-direction:column;align-items:flex-end"><span>${i.current}${icon("local_fire_department")}</span><small>${i.unit === "week" ? i.current === 1 ? "WEEK" : "WEEKS" : i.current === 1 ? "DAY" : "DAYS"}</small></div></div>
    <div data-act="open-habit" data-id="${h.id}" style="margin-top:6px;cursor:pointer"><div class="wg-sub">${MONTH[Number(t.slice(5, 7)) - 1]}</div><div class="wg-name">${esc(h.name)}</div></div>
    <div class="wg-mgrid">${cells}</div></div>`;
  }
  function heat4(h) {
    const t = today();
    const ws = weekStart();
    const cols = 17;
    const start = addDays(weekStartOf(t, ws), -7 * (cols - 1));
    let cells = "";
    for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) {
      const k = addDays(start, c * 7 + r);
      cells += k > t ? '<i class="x"></i>' : `<i class="${progressOf(h, getVal(state.logs, h.id, k)) >= 1 ? "on" : ""}"></i>`;
    }
    const i = streakInfo(h, state.logs, t, ws);
    return `<div class="wg l" style="${habitVars(h.color)}">
    <div class="wg-head">${chk(h)}<div class="grow" data-act="open-habit" data-id="${h.id}"><div class="wg-name">${esc(h.name)}</div><div class="wg-sub">Last 4 months</div></div>
    <div class="wg-n" style="font-size:16px;flex-direction:column;align-items:flex-end"><span>${i.current}${icon("local_fire_department")}</span><small>${i.unit === "week" ? "WEEKS" : "DAYS"}</small></div></div>
    <div class="wg-heat" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cells}</div></div>`;
  }
  function list(habits) {
    return `<div class="wg l"><div class="wg-name" style="margin-bottom:6px">Today</div>${habits.map((h) => `
    <div class="wg-list-row" style="${habitVars(h.color)}">${icon(h.icon, "hab")}<span class="grow" data-act="open-habit" data-id="${h.id}">${esc(h.name)}</span>${chk(h)}</div>`).join("")}</div>`;
  }
  var widgets_default = {
    id: "widgets",
    render() {
      const hs = activeHabits();
      const body = hs.length < 1 ? `<div class="empty"><p>Add a habit to preview widgets.</p></div>` : `<div class="wallpaper">
          ${small(hs[1 % hs.length])}${month(hs[0])}${small(hs[2 % hs.length])}
          ${heat4(hs[3 % hs.length])}
          ${small(hs[4 % hs.length])}${small(hs[5 % hs.length])}
          ${list(hs.slice(0, 4))}
        </div>`;
      return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button><h1>Widgets</h1></div>
      <div class="scroll" data-keep="widgets">
        <p class="pad muted" style="margin:0 4px 12px;line-height:1.5">Streak, month, 4-month and habit list widgets. On your phone, long-press the home screen and add a ${esc(APP.name)} widget. Tap a check here to try it.</p>
        ${body}<div class="bottom-space"></div>
      </div>`;
    }
  };

  // js/screens/manage.js
  init_store();
  init_stats();
  init_dom();
  var manage_default = {
    id: "manage",
    render() {
      const hs = activeHabits();
      return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon("arrow_back")}</button><h1>Manage habits</h1>
        <button class="pill-btn" data-act="go" data-to="new-habit">${icon("add")}</button></div>
      <div class="scroll" data-keep="manage">
        <p class="pad muted small" style="margin:0 4px 12px">Drag to change the order on your home screen.</p>
        <div class="mlist">${hs.map((h, i) => `<div class="mrow" data-id="${h.id}" style="${habitVars(h.color)}">
          <span class="handle" data-handle aria-hidden="true">${icon("drag_indicator")}</span>
          <div class="hicon">${icon(h.icon)}</div>
          <div class="htext" data-act="go" data-to="edit-${h.id}"><div class="hname" style="font-size:16px">${esc(h.name)}</div><div class="hsub" style="font-size:13px">${esc(frequencyText(h))}</div></div>
          <button class="icon-btn sm" data-act="move" data-id="${h.id}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="Move up">${icon("keyboard_arrow_up")}</button>
          <button class="icon-btn sm" data-act="move" data-id="${h.id}" data-d="1" ${i === hs.length - 1 ? "disabled" : ""} aria-label="Move down">${icon("keyboard_arrow_down")}</button>
        </div>`).join("")}</div>
        ${hs.length ? "" : '<div class="empty"><p>No active habits.</p></div>'}
      </div>`;
    },
    mount(root) {
      const listEl = root.querySelector(".mlist");
      if (!listEl) return;
      let drag = null;
      listEl.addEventListener("pointerdown", (e) => {
        const hnd = e.target.closest("[data-handle]");
        if (!hnd) return;
        const row = hnd.closest(".mrow");
        drag = { row, y0: e.clientY };
        row.classList.add("dragging");
        row.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      listEl.addEventListener("pointermove", (e) => {
        if (!drag) return;
        const dy = e.clientY - drag.y0;
        drag.row.style.transform = `translateY(${dy}px)`;
        const rows = [...listEl.children];
        const i = rows.indexOf(drag.row);
        const h = drag.row.offsetHeight + 8;
        if (dy > h * 0.6 && rows[i + 1]) {
          rows[i + 1].after(drag.row);
          drag.y0 += h;
          drag.row.style.transform = `translateY(${e.clientY - drag.y0}px)`;
        }
        if (dy < -h * 0.6 && rows[i - 1]) {
          rows[i - 1].before(drag.row);
          drag.y0 -= h;
          drag.row.style.transform = `translateY(${e.clientY - drag.y0}px)`;
        }
      });
      const end = () => {
        if (!drag) return;
        drag.row.classList.remove("dragging");
        drag.row.style.transform = "";
        drag = null;
        actions.reorder([...listEl.children].map((r) => r.dataset.id));
      };
      listEl.addEventListener("pointerup", end);
      listEl.addEventListener("pointercancel", end);
    },
    actions: {
      move(el) {
        const ids = activeHabits().map((h) => h.id);
        const i = ids.indexOf(el.dataset.id);
        const j = i + Number(el.dataset.d);
        if (j < 0 || j >= ids.length) return;
        [ids[i], ids[j]] = [ids[j], ids[i]];
        actions.reorder(ids);
      },
      arch(el) {
        archiveHabit(activeHabits().find((h) => h.id === el.dataset.id));
      }
    }
  };

  // js/main.js
  var ROUTES = [
    [/^home$/, home_default],
    [/^journal$/, journal_default],
    [/^new-habit$/, habit_form_default],
    [/^edit-(.+)$/, habit_form_default],
    [/^habit-(.+)$/, habit_detail_default],
    [/^stats-(.+)$/, habit_stats_default],
    [/^score$/, score_default],
    [/^app-settings$/, settings_default],
    [/^categories$/, categories_default],
    [/^archive$/, archive_default],
    [/^achievements$/, achievements_default],
    [/^ultimate$/, ultimate_default],
    [/^wrapped$/, wrapped_default],
    [/^share(?:-(.+))?$/, share_default],
    [/^widgets$/, widgets_default],
    [/^manage-habits$/, manage_default]
  ];
  var view = document.getElementById("view");
  var sidebar = document.getElementById("sidebar");
  var screen = null;
  var params = [];
  var screenEl = null;
  function resolve(name) {
    for (const [re, s] of ROUTES) {
      const m = name.match(re);
      if (m) return [s, m.slice(1)];
    }
    return [home_default, []];
  }
  var ctx2 = (isNew = false) => ({ params, state, isNew, root: screenEl, name: current(), rerender: () => render() });
  function tabbar(tab) {
    return `<nav class="tabbar" aria-label="Main">
    <button class="tab${tab === "home" ? " on" : ""}" data-act="tab" data-to="home" aria-label="Habits">${icon("dashboard")}</button>
    <button class="add" data-act="go" data-to="new-habit" aria-label="New habit">${icon("add")}</button>
    <button class="tab${tab === "journal" ? " on" : ""}" data-act="tab" data-to="journal" aria-label="Journal">${icon("article")}</button>
  </nav>`;
  }
  function saveScroll(root) {
    const out = {};
    root.querySelectorAll("[data-keep]").forEach((el) => {
      out[el.dataset.keep] = [el.scrollTop, el.scrollLeft];
    });
    return out;
  }
  function restoreScroll(root, saved) {
    root.querySelectorAll("[data-keep]").forEach((el) => {
      const s = saved[el.dataset.keep];
      if (s) {
        el.scrollTop = s[0];
        el.scrollLeft = s[1];
        el.dataset.scrolled = "1";
      }
    });
  }
  function safeRender(c) {
    try {
      return screen.render(c);
    } catch (e) {
      console.error(e);
      return `<div class="topbar"><button class="icon-btn" data-act="back">${icon("arrow_back")}</button></div>
      <div class="empty"><div class="art">${icon("error")}</div><h2>Something went wrong</h2><p>${String(e.message || e)}</p>
      <div class="row"><button class="btn primary" data-act="tab" data-to="home">Go home</button></div></div>`;
    }
  }
  function render(direction) {
    if (!screen) return;
    const isNew = direction !== void 0;
    if (isNew) {
      const el = document.createElement("section");
      el.className = `screen layout-${screen.layout || "narrow"} ${direction === "back" ? "enter-back" : direction === "forward" ? "enter" : "fade"}`;
      screenEl = el;
      el.innerHTML = safeRender(ctx2(true)) + (screen.tabbar ? tabbar(screen.tab) : "");
      view.replaceChildren(el);
    } else {
      const saved = saveScroll(screenEl);
      screenEl.innerHTML = safeRender(ctx2(false)) + (screen.tabbar ? tabbar(screen.tab) : "");
      restoreScroll(screenEl, saved);
    }
    if (screen.mount) {
      try {
        screen.mount(screenEl, ctx2(isNew), isNew);
      } catch (e) {
        console.error(e);
      }
    }
    renderSidebar();
  }
  function renderSidebar() {
    if (!sidebar || !state.ready) return;
    const top = sidebar.scrollTop;
    sidebar.innerHTML = sidebarHTML(current());
    sidebar.scrollTop = top;
  }
  onRoute((name, dir) => {
    const [s, p] = resolve(name);
    const sameTab = screen && screen.tabbar && s.tabbar;
    screen = s;
    params = p;
    render(sameTab ? "none" : dir === "none" ? "none" : dir);
  });
  var GLOBAL = {
    go(el) {
      go(el.dataset.to);
    },
    tab(el) {
      go(el.dataset.to, { replace: true });
    },
    back() {
      back();
    },
    tap(el) {
      tapHabit(el.dataset.id, el.dataset.date, el);
    },
    "open-habit"(el) {
      go(`habit-${el.dataset.id}`);
    },
    "add-note"(el) {
      openEntryEditor({ habitId: el.dataset.id });
    },
    "sync-open"() {
      openSyncPanel();
    },
    "theme-toggle"() {
      actions.updateSettings({ theme: document.documentElement.dataset.theme === "light" ? "dark" : "light" });
    },
    ...timelineActions
  };
  function delegate(root, useScreen) {
    root.addEventListener("click", (e) => {
      const lf = e.target.closest("[data-long-fired]");
      if (lf) {
        delete lf.dataset.longFired;
        return;
      }
      const el = e.target.closest("[data-act]");
      if (!el || !root.contains(el) || el.disabled) return;
      const act = el.dataset.act;
      const fn = useScreen && screen.actions && screen.actions[act] || GLOBAL[act];
      if (fn) {
        e.preventDefault();
        Promise.resolve(fn(el, e, ctx2())).catch((err) => console.error(err));
      }
    });
    bindLongPress(root, "[data-long]", (el) => {
      const h = habitById(el.dataset.id);
      if (h) habitMenu(h);
    });
  }
  delegate(view, true);
  if (sidebar) delegate(sidebar, false);
  var dispatchInput = (e) => {
    const el = e.target.closest("[data-input]");
    if (!el || !screen.inputs) return;
    if (e.type === "input" && el.type === "file") return;
    if (e.type === "change" && el.type !== "file") return;
    if (e.type === "keydown" && !("keys" in el.dataset)) return;
    const fn = screen.inputs[el.dataset.input];
    if (fn) fn(el, e, ctx2());
  };
  ["input", "change", "keydown"].forEach((t) => view.addEventListener(t, dispatchInput));
  subscribe(() => {
    applyTheme(state.settings);
    if (screen && screen.live !== false) render();
    else renderSidebar();
  });
  onBreakpoint(() => {
    if (screen) render();
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "n" && e.key !== "N") return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, textarea, [contenteditable]")) return;
    if (document.querySelector("#overlays > *, .lock")) return;
    if (current() !== "new-habit") go("new-habit");
  });
  onError((e) => {
    if (e instanceof StorageFullError) toast("This browser's storage is full. Export your data or connect a Google Sheet.", { icon: "sd_card_alert", timeout: 4500 });
    else toast(e.message || "Something went wrong", { icon: "error" });
  });
  onAchievements((ids) => setTimeout(() => celebrateAchievements(ids), 500));
  var resizeTimer = 0;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (screen && screen.resizeSensitive) render();
    }, 150);
  });
  var lastDay = today();
  setInterval(() => {
    const t = today();
    if (t !== lastDay) {
      const followToday = state.ui.selectedDate === lastDay;
      lastDay = t;
      actions.setUI(followToday ? { selectedDate: t } : {});
    }
  }, 3e4);
  (async function boot() {
    await init();
    applyTheme(state.settings);
    watchSystemTheme(() => state.settings);
    if (state.settings.lock && state.settings.lock.enabled && state.settings.lock.pin) await showLock(state.settings.lock.pin);
    if (!location.hash) history.replaceState(null, "", "#home");
    startRouter();
    startReminders((h) => toast(`Reminder: ${h.name}`, { icon: "notifications_active", action: "Open", onAction: () => go(`habit-${h.id}`), timeout: 6e3 }));
    startSyncIndicator();
  })();
})();
