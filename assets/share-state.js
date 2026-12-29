/**
 * モヤほどく（moyahodoku.com）共通：試算結果つきURLの共有＆自動復元＋共有案内バナー
 *
 * - 未対応4ページ（トップ／請求書診断／残業計算機／価格転嫁）にURLパラメータ復元＆「結果つきURLコピー」ボタンを追加
 * - 全11シミュレーター共通で、共有URLから開かれた際に案内バナー＋解決策ジャンプを表示
 */
(function () {
  const PAGE_CONFIGS = [
    {
      match: (p) => p === "/" || p === "/index.html",
      anchorId: "copyResultBtn",
      solutionSelector: "#industry-section, details",
      fields: [
        { key: "p", id: "miniPeople", type: "number" },
        { key: "h", id: "miniHours", type: "number" },
        { key: "w", id: "miniCostMode", type: "string" },
        { key: "r", id: "miniReduction", type: "string" }
      ]
    },
    {
      match: (p) => p.indexOf("/analog-bleed-check") !== -1,
      anchorId: "copyBtn",
      solutionSelector: "#factoring-pr-section, .factoring-section",
      fields: [
        { key: "cnt", id: "invoiceCountRange", type: "number" },
        { key: "min", id: "minutesPerInvoiceRange", type: "number" },
        { key: "w", id: "wageRange", type: "number" },
        { key: "c1", id: "chkDoubleMgmt", type: "bool" },
        { key: "c2", id: "chkPersonDep", type: "bool" },
        { key: "c3", id: "chkAddressError", type: "bool" },
        { key: "c4", id: "chkMonthEnd", type: "bool" }
      ]
    },
    {
      match: (p) => p.indexOf("/overtime") !== -1,
      anchorId: "copyBtn",
      solutionSelector: "#overtime-next-step, main section:last-of-type",
      fields: [
        { key: "p", id: "peopleRange", type: "number" },
        { key: "h", id: "hoursRange", type: "number" },
        { key: "w", id: "wageRange", type: "number" },
        { key: "s", id: "socInsCheck", type: "bool" }
      ]
    },
    {
      match: (p) => p.indexOf("/tenka") !== -1,
      anchorId: "copy-btn",
      solutionSelector: "#pr-factoring, .pr-section, #choices",
      fields: [
        { key: "sales", id: "sales-range", pairId: "sales-num", type: "number" },
        { key: "cost", id: "cost-range", pairId: "cost-num", type: "number" },
        { key: "margin", id: "margin-range", pairId: "margin-num", type: "number" },
        { key: "pass", id: "pass-range", pairId: "pass-num", type: "number" }
      ]
    }
  ];

  const INDUSTRY_PARAM_KEYS = ["emp", "mgr", "daily", "cost", "wage", "soc", "method", "preset"];

  function clampToInput(el, val) {
    let n = Number(val);
    if (Number.isNaN(n)) return null;
    if (el.min !== "" && n < Number(el.min)) n = Number(el.min);
    if (el.max !== "" && n > Number(el.max)) n = Number(el.max);
    return n;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        fallbackCopy(text);
      });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (_) {}
    document.body.removeChild(ta);
  }

  function injectSharedBanner(solutionSelector) {
    const main = document.querySelector("main");
    if (!main || document.getElementById("mhSharedBanner")) return;

    const targetEl = solutionSelector ? document.querySelector(solutionSelector) : document.getElementById("prCardsContainer");
    const banner = document.createElement("div");
    banner.id = "mhSharedBanner";
    banner.className = "no-print";
    banner.style.cssText =
      "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;" +
      "background:#eef4f8;border:1px solid #c5d8e8;border-radius:14px;padding:10px 14px;" +
      "margin:0 auto 14px;font-size:12px;line-height:1.5;color:#1e3a5f;";

    const left = document.createElement("div");
    left.style.cssText = "font-weight:700;flex:1;min-width:200px;";
    left.textContent = "共有された試算条件を表示しています。数値を動かして再試算することもできます。";

    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;align-items:center;gap:8px;flex-shrink:0;";

    if (targetEl) {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.textContent = "解決策を見る ↓";
      jump.style.cssText =
        "background:#2c5f8a;color:#fff;border:none;border-radius:8px;padding:6px 10px;" +
        "font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap;";
      jump.addEventListener("click", function () {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      actions.appendChild(jump);
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "案内を閉じる");
    closeBtn.textContent = "✕";
    closeBtn.style.cssText =
      "background:transparent;border:none;color:#5c6f82;font-size:14px;font-weight:700;" +
      "cursor:pointer;padding:2px 6px;line-height:1;";
    closeBtn.addEventListener("click", function () {
      banner.remove();
    });
    actions.appendChild(closeBtn);

    banner.appendChild(left);
    banner.appendChild(actions);
    main.insertBefore(banner, main.firstChild);
  }

  function buildUrlFromFields(fields) {
    const base = window.location.origin && window.location.origin !== "null"
      ? window.location.origin + window.location.pathname
      : window.location.href.split("?")[0].split("#")[0];
    const params = new URLSearchParams();
    fields.forEach(function (f) {
      const el = document.getElementById(f.id);
      if (!el) return;
      if (f.type === "bool") {
        params.set(f.key, el.checked ? "1" : "0");
      } else {
        params.set(f.key, String(el.value));
      }
    });
    return base + "?" + params.toString();
  }

  function injectShareUrlButton(cfg) {
    const anchor = document.getElementById(cfg.anchorId);
    if (!anchor || document.getElementById("mhShareUrlBtn")) return;

    const wrap = document.createElement("div");
    wrap.className = "no-print";
    wrap.style.cssText = "margin-top:8px;display:flex;flex-direction:column;gap:4px;";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "mhShareUrlBtn";
    btn.textContent = "試算結果つきURLをコピー（社長・社内へ共有）";
    btn.style.cssText =
      "width:100%;padding:10px 14px;border-radius:10px;border:1px solid #cbd5e1;" +
      "background:#ffffff;color:#2c5f8a;font-size:12px;font-weight:800;cursor:pointer;" +
      "line-height:1.4;transition:background-color .15s ease;";

    const status = document.createElement("div");
    status.setAttribute("aria-live", "polite");
    status.style.cssText = "font-size:11px;font-weight:700;color:#15803d;min-height:0;text-align:center;";

    let timer = null;
    btn.addEventListener("click", function () {
      const url = buildUrlFromFields(cfg.fields);
      copyText(url).then(function () {
        status.textContent = "試算結果つきURLをコピーしました！開くと同じ数字が復元されます";
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          status.textContent = "";
        }, 3200);
      });
    });

    wrap.appendChild(btn);
    wrap.appendChild(status);
    const targetParent = anchor.parentElement || anchor;
    targetParent.insertAdjacentElement("afterend", wrap);
  }

  function init() {
    const path = window.location.pathname || "/";
    const params = new URLSearchParams(window.location.search);
    const cfg = PAGE_CONFIGS.find(function (c) {
      return c.match(path);
    });

    if (cfg) {
      // 1. URLパラメータから値を復元
      let applied = false;
      cfg.fields.forEach(function (f) {
        if (!params.has(f.key)) return;
        const el = document.getElementById(f.id);
        if (!el) return;
        const raw = params.get(f.key);
        if (f.type === "bool") {
          el.checked = raw === "1" || raw === "true";
          el.dispatchEvent(new Event("change", { bubbles: true }));
          applied = true;
        } else if (f.type === "number") {
          const clamped = clampToInput(el, raw);
          if (clamped !== null) {
            el.value = String(clamped);
            if (f.pairId) {
              const pair = document.getElementById(f.pairId);
              if (pair) pair.value = String(clamped);
            }
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
            applied = true;
          }
        } else {
          // select など
          const valid = Array.from(el.options || []).some(function (o) {
            return o.value === raw;
          });
          if (valid) {
            el.value = raw;
            el.dispatchEvent(new Event("change", { bubbles: true }));
            applied = true;
          }
        }
      });

      // 2. 結果つきURLコピーボタンを配置
      injectShareUrlButton(cfg);

      // 3. 共有URLから開かれた場合は案内バナー表示
      if (applied) {
        injectSharedBanner(cfg.solutionSelector);
      }
      return;
    }

    // 業界7ページなど既存URLパラメータ対応ページ：共有パラメータがあれば案内バナーのみ追加
    const hasIndustryParam = INDUSTRY_PARAM_KEYS.some(function (k) {
      return params.has(k);
    });
    if (hasIndustryParam) {
      injectSharedBanner("#prCardsContainer");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
