/**
 * モヤほどく（moyahodoku.com）共通アクセス解析・クリック計測スクリプト
 *
 * 使い方：
 * GA4の測定ID（例: "G-XXXXXXXXXX"）を取得したら、下の GA_MEASUREMENT_ID に設定してください。
 * 空文字のままの間は計測タグを読み込まず安全に待機します。
 */
(function () {
  const GA_MEASUREMENT_ID = "G-QKL2BNLCSR";

  if (!GA_MEASUREMENT_ID || !/^G-[A-Z0-9]+$/i.test(GA_MEASUREMENT_ID)) {
    return;
  }

  // gtag.js の非同期読み込み
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
  document.head.appendChild(script);

  gtag("js", new Date());
  gtag("config", GA_MEASUREMENT_ID, {
    anonymize_ip: true
  });

  function sendEvent(eventName, params) {
    try {
      gtag("event", eventName, Object.assign({ page_path: window.location.pathname }, params || {}));
    } catch (_) {
      // 計測エラーで本体の操作を止めない
    }
  }

  // PRクリック・問い合わせ・共有アクションの自動計測
  document.addEventListener("click", function (e) {
    const target = e.target && e.target.closest ? e.target.closest("a, button") : null;
    if (!target) return;

    const href = target.getAttribute("href") || "";
    const rel = target.getAttribute("rel") || "";
    const cls = typeof target.className === "string" ? target.className : "";
    const label = (target.getAttribute("data-pr-title") || target.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);

    // 1. PR・アフィリエイトリンクのクリック計測
    if (
      rel.indexOf("sponsored") !== -1 ||
      cls.indexOf("pr-cta-link") !== -1 ||
      cls.indexOf("pr-cta-btn") !== -1 ||
      cls.indexOf("factoring-cta") !== -1
    ) {
      sendEvent("pr_click", {
        pr_title: label,
        link_url: href
      });
      return;
    }

    // 2. お問い合わせフォーム（Googleフォーム）クリック計測
    if (href.indexOf("docs.google.com/forms") !== -1) {
      sendEvent("contact_form_click", {
        link_url: href
      });
      return;
    }

    // 3. 共有・印刷・コピー・稟議アクションの計測
    if (
      href.indexOf("line.me") !== -1 ||
      href.indexOf("twitter.com/intent") !== -1 ||
      href.indexOf("x.com/intent") !== -1 ||
      /コピー|印刷|PDF|稟議|LINE|共有/.test(label)
    ) {
      sendEvent("share_or_export_click", {
        action_label: label
      });
    }
  });

  // シミュレーターを1回でも操作したかを計測（ページあたり1回）
  let simulatorInteracted = false;
  function markSimulatorInteraction(e) {
    if (simulatorInteracted) return;
    const el = e.target;
    if (!el) return;
    if (el.tagName === "INPUT" || el.tagName === "SELECT") {
      simulatorInteracted = true;
      sendEvent("simulator_interact", {
        input_id: el.id || el.name || el.type || "unknown"
      });
    }
  }
  document.addEventListener("input", markSimulatorInteraction, { passive: true });
  document.addEventListener("change", markSimulatorInteraction, { passive: true });
})();
