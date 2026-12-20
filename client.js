window.__ModuleLoader__.load({
  id: "dsh-loquat-73",
  factory() {
    "use strict";
    const id = "dsh-loquat-73";
    const receipt = id + ":2026-12-20";
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    // The initial graph is fixed for this document. An entry added later by
    // client-hmr must wait for the next document before revealing the card.
    function apply(ctx) {
      const entries = window.__DSH_BOOT__?.entries;
      const onBoot = Array.isArray(entries)
        ? entries.some(row => row.id === id)
        : readReceipt() === "pending";
      ctx.effect(() => mount(onBoot), id);
    }

    function readReceipt() {
      try { return localStorage.getItem(receipt); } catch { return null; }
    }

    function save(value) {
      try { localStorage.setItem(receipt, value); } catch { /* Private browsing. */ }
    }

    function mount(onBoot) {
      if (readReceipt() === "done" || document.getElementById(id)) return;
      const host = document.createElement("div");
      host.id = id;
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${styles}</style>
        <dialog lang="zh-CN" aria-labelledby="title">
          <canvas aria-hidden="true"></canvas>
          <section>${onBoot ? card : prompt}</section>
        </dialog>`;
      const find = selector => root.querySelector(selector);
      const dialog = find("dialog");
      const canvas = find("canvas");
      const panel = find("section");
      let stop = () => {};
      let received = false;

      function dispose() {
        stop();
        window.removeEventListener("storage", sync);
        document.removeEventListener("visibilitychange", open);
        if (dialog.open) dialog.close();
        host.remove();
      }

      function sync(event) {
        if (event.key === receipt && event.newValue === "done") dispose();
      }

      function play() {
        stop();
        if (!motion.matches) stop = celebrate(canvas);
      }

      function accept() {
        if (!onBoot || received) return dispose();
        received = true;
        save("done");
        panel.classList.add("received");
        find(".message").innerHTML = thanks;
        find("#title").focus({ preventScroll: true });
        play();
      }

      // A hidden background tab should not use up the first burst.
      function open() {
        if (document.hidden || dialog.open) return;
        if (readReceipt() === "done") return dispose();
        document.removeEventListener("visibilitychange", open);
        dialog.showModal();
        if (onBoot) play();
        else save("pending");
      }

      panel.addEventListener("click", event => {
        const action = event.target.closest("button")?.dataset.action;
        if (action === "reload") location.reload();
        if (action === "accept") accept();
        if (action === "play") play();
        if (action === "close") dispose();
      });
      dialog.addEventListener("cancel", event => {
        event.preventDefault();
        accept();
      });
      // Keep dSH keyboard shortcuts out of the dialog.
      dialog.addEventListener("keydown", event => event.stopPropagation());
      window.addEventListener("storage", sync);
      document.addEventListener("visibilitychange", open);
      document.body.append(host);
      open();
      return dispose;
    }

    // Adapted from weibaohui/dsh-fireworks, client/engine.js (MIT, see NOTICE.md).
    function direction(i, count, heart) {
      const t = i / count * Math.PI * 2;
      if (!heart) {
        const a = t + Math.random() * 0.35;
        return [Math.cos(a), Math.sin(a)];
      }
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t));
      const jitter = 1 + (Math.random() - 0.5) * 0.08;
      return [x * jitter / 16, y * jitter / 16];
    }

    function celebrate(canvas) {
      const c = canvas.getContext("2d");
      if (!c) return () => {};
      const { width: w, height: h } = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.ceil(w * ratio);
      canvas.height = Math.ceil(h * ratio);
      c.scale(ratio, ratio);
      const colors = ["#ffd45b", "#ff837e", "#61ebd5", "#fff5c7", "#74cfff", "#ffacc7", "#c6adff"];
      const rand = (a, b) => a + Math.random() * (b - a);
      const pieces = [];
      const gap = (w - 464) / 2;
      const range = Math.max(105, Math.min(w * .42, 720));
      for (const side of [-1, 1]) {
        const edge = side === 1 ? 0 : w;
        // Two volleys from the lower corners, curling toward the center.
        for (let i = 0; i < 120; i++) {
          pieces.push({
            start: rand(0, .15) + (i % 3 === 0 ? .48 : 0),
            x: edge, y: h * .82, dx: side * rand(.13, 1.35) * range,
            dy: -h * rand(.54, 1.36), gravity: h * rand(.21, .33),
            color: colors[i % colors.length], size: rand(4, 9),
            spin: rand(-9, 9), life: rand(1.6, 2.9), star: i % 6 === 0,
          });
        }
        if (gap < 114) continue;
        for (const heart of [false, true]) {
          const count = heart ? 52 : 32;
          const distance = Math.min(gap * .35, h * .16);
          for (let i = 0; i < count; i++) {
            const [ux, uy] = direction(i, count, heart);
            const radius = distance * (heart ? 1 : rand(.6, 1.25));
            pieces.push({
              start: heart ? 1.24 : .57,
              x: edge + side * gap * (heart ? .52 : .38),
              y: h * (heart ? .41 : .21),
              dx: ux * radius, dy: uy * radius, gravity: 48,
              color: heart ? ["#ff91a8", "#ffe4bc"][i % 2] : colors[i % colors.length],
              size: heart ? 4 : 6, spin: rand(-2, 2), life: 1.4, star: true,
            });
          }
        }
      }

      let frame;
      const begin = performance.now();
      function stop() {
        cancelAnimationFrame(frame);
        canvas.width = canvas.height = 1;
      }
      function draw(now) {
        const elapsed = (now - begin) / 1000;
        if (elapsed > 3.6 || motion.matches || document.hidden) return stop();
        c.clearRect(0, 0, w, h);
        for (const p of pieces) {
          const t = elapsed - p.start;
          if (t < 0 || t >= p.life) continue;
          const drag = 1 - Math.exp(-2.8 * t);
          const x = p.x + p.dx * drag + Math.sin(6 * t + p.spin) * 7 * t;
          const y = p.y + p.dy * drag + p.gravity * t * t;
          c.save();
          c.globalAlpha = Math.min(1, (p.life - t) * 2);
          c.fillStyle = p.color;
          c.translate(x, y);
          c.rotate(p.spin * t);
          const r = p.size;
          if (p.star) {
            c.beginPath();
            for (let i = 0; i < 8; i++) {
              const s = i % 2 ? r * .32 : r;
              c.lineTo(Math.cos(i * Math.PI / 4) * s, Math.sin(i * Math.PI / 4) * s);
            }
            c.fill();
          } else {
            c.scale(Math.cos(p.spin + t * 7), 1);
            c.fillRect(-r / 2, -r, r, 2 * r);
          }
          c.restore();
        }
        frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
      return stop;
    }

    const close = `<button class="close" aria-label="关闭" data-action="accept">
      <svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button>`;

    const prompt = `<div class="prompt">
      <svg class="badge" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 10a8 8 0 1 0-1 6m1-11v5h-5"/>
      </svg>
      <h1 id="title" tabindex="-1" autofocus>请重启 dSH</h1>
      <p>已启用 <b> dsh-loquat-73</b>。保存好手头的内容后，重启 dSH 或重新加载当前页面即可。</p>
      <div class="actions">
        <button data-action="close">稍后重启</button>
        <button data-action="reload" class="primary">重新加载</button>
      </div>
    </div>`;

    const illustration = `<svg class="art" viewBox="0 0 360 210" aria-hidden="true">
      <defs>
        <path id="star" d="M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11Z"/>
        <g id="candle" stroke="#342f49" stroke-width="2.3" stroke-linejoin="round">
          <rect x="-5" y="3" height="35" width="10" rx="3" fill="#ffe486"/>
          <path d="M-4 11 4 6M-4 21 4 16M-4 31 4 26" stroke="#ec6a54" stroke-width="3"/>
          <path d="M0 3v-6"/>
          <g class="fire">
            <path d="M0-25C-3-18-9-14-8-9C-7 1 8 0 8-10Q7-17 0-25Z" fill="#ffad35"/>
            <path d="M0-15Q-7-5 0-5Q6-6 0-15" fill="#fff5b1" stroke="none"/>
          </g>
        </g>
        <g id="berry" stroke="#382c48" stroke-width="2.4">
          <path d="M-11-2Q-5-19 5-13Q15-4 10 4Q4 10-8 6Q-15 5-11-2" fill="#ff575d"/>
          <path d="m-4-6-1 1m8-3 1 1m-5 7 1 1m6-3-1 1" stroke="#ffdf97" stroke-linecap="round" stroke-width="2"/>
        </g>
      </defs>
      <ellipse cx="180" cy="191" rx="102" ry="9" fill="#f6debd"/>
      <g fill="#ffa920">
        <use href="#star" transform="translate(76 106) scale(1.2)"/>
        <use href="#star" transform="translate(120 34) scale(.8)"/>
        <use href="#star" transform="translate(280 56) scale(1.3)"/>
        <use href="#star" transform="translate(308 138) scale(.85)"/>
        <use href="#star" transform="translate(47 148) scale(.55)"/>
      </g>
      <g fill="none" stroke-width="4" stroke-linecap="round">
        <path stroke="#ec625e" d="M40 97q10-16 16-8t-5 10q-8-2-3-10t18-16M243 29l6-9M284 153l-4 6"/>
        <path stroke="#3dafaa" d="m83 45 9 9m-23 78-8 4M312 76l8-6M302 102q-20 1-13 10t13-2q-1-9-23-15"/>
        <path stroke="#497fc6" d="m65 57 5 1m174-10 5 1M86 158l-5 6m232-48 3 3"/>
      </g>
      <g stroke="#332e49" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round">
        <!-- Cake stand, sponge and two layers of icing. -->
        <path fill="#68bfae" d="M157 176q-1 9-14 12-7 6 37 6t37-6q-13-3-14-12"/>
        <path fill="#a5e0c8" d="M93 163q-8 18 87 19t87-19Z"/>
        <ellipse cx="180" cy="163" rx="87" ry="12" fill="#d0f3dd"/>
        <path fill="#ffb8a3" d="M108 121h144v39c0 16-144 16-144 0Z"/>
        <path fill="#ffdfb1" stroke="none" d="M110 148q69 14 140 0v10q-70 14-140 0"/>
        <path fill="none" stroke="#ed826e" stroke-width="2" d="M111 153q69 14 138 0"/>
        <path fill="#fffdf2" d="M108 116c-7 4-5 19 3 21q5 1 9-4c7-6 7 5 7 9 1 11 15 10 16 0 0-9 9-6 14-3 13 10 21-4 29 4 11 11 16-3 23-3s2 15 13 14c12-1 4-15 12-17 6-3 9 6 16 1q9-5 2-22"/>
        <ellipse cx="180" cy="117" rx="74" ry="14" fill="#fff9e9"/>
        <use href="#candle" x="114" y="80"/>
        <use href="#candle" x="246" y="80"/>
        <!-- A tiny blue whale in a paper hat. -->
        <g class="whale" transform="translate(12 0) scale(.9 1)">
          <path d="M214 93q3-15-8-24 15-3 21 10 6-13 19-12-1 16-17 23c-6 23-34 34-65 27-24-5-35-20-31-41 5-30 49-38 65-10 8 14 6 24 16 27Z" fill="#589ce8"/>
          <path d="M136 96q18-12 36-1t43 12c-18 16-64 16-79-11Z" stroke="none" fill="#e3f5ff"/>
          <path d="M135 96q19 32 72 16" fill="none"/>
          <path d="M172 95q4 13 15 11 5-3-3-12" fill="#589ce8"/>
          <path d="M144 68q4-7 13-8" fill="none" stroke="white" stroke-width="4"/>
          <g fill="#332e49" stroke="none">
            <circle cx="147" cy="84" r="3.5"/>
            <circle class="eye" cx="174" cy="84" r="3.5"/>
            <g fill="#ff9c98"><ellipse cx="143" cy="90" rx="5" ry="2.8"/><ellipse cx="179" cy="90" rx="5" ry="2.8"/></g>
          </g>
          <path class="wink" d="M170 84q4-6 8 0" fill="none"/>
          <path d="M155 86q5 7 11 0" fill="none" stroke-width="2.7"/>
          <g transform="rotate(14 177 50)">
            <path d="m158 53 17-39 16 39q-16 6-33 0Z" fill="#ff736b"/>
            <path d="m170 31 10-1m-15 14 21-3" stroke="#ffdf88" stroke-width="6" stroke-linecap="butt"/>
            <circle cx="175" cy="13" r="6" fill="#ffcf4c"/>
          </g>
        </g>
        <use href="#berry" transform="translate(135 119) rotate(-12)"/>
        <use href="#berry" transform="translate(181 124)"/>
        <use href="#berry" transform="translate(223 119) rotate(10)"/>
      </g>
    </svg>`;

    const thanks = `<h1 id="title" tabindex="-1">愿望已收到！</h1>
      <p>现在可以在「插件」里卸载 <b>dsh-loquat-73</b> 了。<br>祝福留下，快乐续杯。</p>
      <div class="actions"><button class="primary" data-action="close">好，收下啦</button></div>`;

    const card = `<article>
      ${close}
      <div class="date"><time datetime="2026-12-20">2026 · 12 · 20</time></div>
      ${illustration}
      <div class="message">
        <div class="name">致 lzl，牛至0</div>
        <h1 id="title" tabindex="-1" autofocus>生日快乐<span>！</span></h1>
        <p>愿新的一岁，代码一遍过，快乐不限量。</p>
        <div class="actions">
          <button class="primary" data-action="accept">吹蜡烛</button>
          <button data-action="play">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m3 21 4-13 9 9-13 4Zm3-8 5 5m0-12 1-3m5 10 4-1m-7-3q0-4 4-3t3-4"/>
            </svg>再放一次礼花
          </button>
        </div>
      </div>
      <footer>由 GPT 6.3 Astra 即刻编写</footer>
    </article>`;

    const styles = `
      :host { all: initial; }
      * { box-sizing: border-box; }
      dialog {
        position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none;
        margin: 0; padding: 12px; border: 0; background: transparent; color: #272c49;
        font: 16px/1.65 system-ui, "PingFang SC", "Microsoft YaHei", sans-serif;
        text-align: center; pointer-events: auto; color-scheme: light;
        overflow: auto; overscroll-behavior: contain;
      }
      dialog[open] { display: flex; }
      dialog::backdrop { background: rgba(18, 23, 50, .79); backdrop-filter: blur(7px); }
      canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; }
      section {
        position: relative; margin: auto; width: min(100%, 464px); border-radius: 30px;
        background: #fff8e9; border: 2px solid #fffdf5;
        box-shadow: 0 24px 64px #14112b50, 0 6px 0 #f4ddba, 0 9px 4px #201b3320;
        animation: reveal .46s cubic-bezier(.24,1.46,.49,1) both;
      }
      article { padding: 28px clamp(12px, 5vw, 32px) 22px; }
      h1, p { margin: 0; }
      h1 { font-size: clamp(36px, 10.7vw, 50px); line-height: 1.28; font-weight: 900; letter-spacing: .045em; }
      h1 span { color: #f25e55; margin-right: -.48em; }
      h1:focus { outline: 0; }
      p { color: #5f5460; text-wrap: pretty; font-size: clamp(14px, 3.9vw, 16px); margin-top: 10px; }
      .date {
        display: flex; justify-content: center; align-items: center; gap: 12px;
        font: 700 13px/1.5 ui-monospace, monospace; letter-spacing: .12em; color: #98603e;
      }
      .date:before, .date:after { content: ""; width: 32px; height: 1px; background: #dfb783; }
      .art { display: block; width: min(100%, 360px); margin: 14px auto 4px; }
      .name { color: #176c77; font-size: 23px; font-weight: 750; letter-spacing: .035em; }
      footer { margin-top: 24px; font-size: 12px; letter-spacing: .05em; color: #77645a; }
      .actions { display: flex; justify-content: center; gap: 12px; margin-top: 24px; flex-wrap: wrap; }
      button {
        padding: 0 18px; height: 46px; min-width: 142px; display: inline-flex; align-items: center;
        justify-content: center; gap: 7px; background: #fffdf6; border: 1.5px solid #dac6ad; color: #34344f;
        font: 650 15px/1 system-ui, "PingFang SC", "Microsoft YaHei", sans-serif; border-radius: 15px;
        cursor: pointer; transition: transform .18s, background-color .18s;
      }
      button:hover { transform: translateY(-2px); background: #ffedcb; }
      button:active { transform: translateY(1px); }
      button:focus-visible { outline: 3px solid #2a85bd; outline-offset: 3px; }
      .primary { background: #293252; color: white; border-color: #293252; }
      .primary:hover { background: #3d496e; }
      button svg, .badge { width: 19px; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 2; }
      .close { min-width: 0; width: 34px; height: 34px; padding: 0; position: absolute; top: 14px; right: 14px; border: none; background: none; color: #846f63; border-radius: 50%; }
      .received h1 { font-size: 34px; margin: 14px 0 4px; }
      .received .fire, .received .eye, .wink { display: none; }
      .received .wink { display: block; }
      .fire { transform-origin: 0 0; animation: flicker .65s ease-in-out infinite alternate; }
      .prompt { padding: 32px 26px; }
      .prompt h1 { font-size: 25px; }
      .badge { width: 38px; margin-bottom: 10px; color: #21796f; }
      .prompt p { max-width: 340px; margin: 12px auto; }
      @keyframes reveal { from { opacity: 0; transform: scale(.88) translateY(22px); } }
      @keyframes flicker { from { transform: rotate(-5deg) scaleY(.9); } to { transform: rotate(6deg); } }
      @media (max-width: 560px) {
        canvas {
          z-index: 1;
          mask-image: linear-gradient(90deg, black, transparent 19% 81%, black),
                      linear-gradient(black, transparent 18% 82%, black);
        }
      }
      @media (max-width: 420px) {
        .actions { gap: 8px; }
        .actions button { font-size: 14px; padding: 0 9px; min-width: 100px; }
        .prompt { padding: 24px 16px; }
      }
      @media (max-height: 620px) {
        article { padding-top: 20px; padding-bottom: 14px; }
        .art { max-height: 32vh; margin: 4px auto 0; }
        .actions, footer { margin-top: 12px; }
        h1 { font-size: 36px; }
      }
      @media (prefers-reduced-motion: reduce) {
        *, .fire { animation: none; transition: none; }
        [data-action="play"] { display: none; }
      }
    `;

    return { apply };
  }
});
