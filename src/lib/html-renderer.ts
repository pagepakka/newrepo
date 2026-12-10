interface RenderHtmlOptions {
  pageId: string;
  slug: string;
  html: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildTrackingScript(pageId: string, slug: string): string {
  const safePageId = JSON.stringify(pageId);
  const safeSlug = JSON.stringify(slug);

  return `<script data-pagepakka-tracker="1">
(function () {
  var PAGE_ID = ${safePageId};
  var SLUG = ${safeSlug};

  function getCookie(name) {
    var match = document.cookie.match(new RegExp("(?:^|; )" + name.replace(/([.$?*|{}()\\[\\]\\\\/+^])/g, "\\\\$1") + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : "";
  }

  function getVisitorId() {
    var key = "pb_visitor_id";
    try {
      var existing = localStorage.getItem(key);
      if (existing) return existing;
      var generated = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(key, generated);
      return generated;
    } catch (e) {
      return "v_" + Math.random().toString(36).slice(2);
    }
  }

  function getQueryParams() {
    var params = new URLSearchParams(window.location.search || "");
    return {
      fbclid: params.get("fbclid") || "",
      utmSource: params.get("utm_source") || "",
      utmMedium: params.get("utm_medium") || "",
      utmCampaign: params.get("utm_campaign") || ""
    };
  }

  var visitorId = getVisitorId();
  var qp = getQueryParams();

  function trackView() {
    var dedupKey = "pb_view_" + PAGE_ID;
    try {
      var lastView = Number(localStorage.getItem(dedupKey) || "0");
      if (lastView && Date.now() - lastView < 30 * 60 * 1000) {
        return;
      }
      localStorage.setItem(dedupKey, String(Date.now()));
    } catch (e) {}

    fetch("/api/track/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        pageId: PAGE_ID,
        slug: SLUG,
        visitorId: visitorId
      })
    }).catch(function () {});
  }

  function isTelegramUrl(url) {
    if (!url) return false;
    var lower = String(url).trim().toLowerCase();
    return (
      lower.indexOf("https://t.me/") === 0 ||
      lower.indexOf("http://t.me/") === 0 ||
      lower.indexOf("https://telegram.me/") === 0 ||
      lower.indexOf("http://telegram.me/") === 0 ||
      lower.indexOf("tg://") === 0 ||
      lower.indexOf("t.me/") === 0 ||
      lower.indexOf("telegram.me/") === 0
    );
  }

  function sendClickEvent(targetUrl) {
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () {
          controller.abort();
        }, 12000)
      : null;

    return fetch("/api/track/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify({
        pageId: PAGE_ID,
        slug: SLUG,
        visitorId: visitorId,
        originalUrl: targetUrl || "",
        targetUrl: targetUrl || "",
        fbclid: qp.fbclid,
        fbp: getCookie("_fbp"),
        fbc: getCookie("_fbc"),
        utmSource: qp.utmSource,
        utmMedium: qp.utmMedium,
        utmCampaign: qp.utmCampaign,
        referrer: document.referrer || ""
      })
    })
      .then(function (res) {
        if (timer) clearTimeout(timer);
      if (!res.ok) {
        console.warn(
          "PagePakka click tracking failed; opening the original Telegram link.",
          res.status
        );
        return null;
      }
        return res.json();
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        console.warn("PagePakka click tracking failed; opening the original Telegram link.");
        return null;
      });
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") return;

    var trackedEl = target.closest('[data-pb-track="telegram-join"], a[href]');
    if (!trackedEl) return;

    var isExplicit = trackedEl.getAttribute("data-pb-track") === "telegram-join";
    var anchor = trackedEl.tagName === "A" ? trackedEl : trackedEl.closest("a[href]");
    var href = anchor ? anchor.getAttribute("href") : trackedEl.getAttribute("data-telegram-url");

    if (!isExplicit && !isTelegramUrl(href)) {
      return;
    }

    if (anchor && href && !anchor.dataset.pbHandling) {
      event.preventDefault();
      anchor.dataset.pbHandling = "1";

      var targetAttr = anchor.getAttribute("target");
      var popupWindow = targetAttr === "_blank" ? window.open("", "_blank") : null;

      sendClickEvent(href).then(function (data) {
        delete anchor.dataset.pbHandling;
        var destination = (data && data.inviteLink) || href;
        if (popupWindow && !popupWindow.closed) {
          popupWindow.location.href = destination;
        } else {
          window.location.href = destination;
        }
      });
      return;
    }

    sendClickEvent(href || "");
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", trackView);
  } else {
    trackView();
  }
})();
</script>`;
}

export function renderPublicHtmlPage({
  pageId,
  slug,
  html,
  seoTitle,
  seoDescription,
}: RenderHtmlOptions): string {
  const rawHtml = (html || "").trim();
  const trackerScript = buildTrackingScript(pageId, slug);

  const headAdditions: string[] = [];
  if (!/<meta[^>]+name=["']viewport["']/i.test(rawHtml)) {
    headAdditions.push(
      '<meta name="viewport" content="width=device-width, initial-scale=1.0" />'
    );
  }
  if (seoTitle && !/<title[\s>]/i.test(rawHtml)) {
    headAdditions.push(`<title>${escapeHtmlText(seoTitle)}</title>`);
  }
  if (seoDescription && !/<meta[^>]+name=["']description["']/i.test(rawHtml)) {
    headAdditions.push(
      `<meta name="description" content="${escapeHtmlAttr(seoDescription)}" />`
    );
  }

  const headSnippet = headAdditions.join("\n    ");
  const isFullDocument = /<html[\s>]/i.test(rawHtml) || /<!doctype/i.test(rawHtml);

  if (!isFullDocument) {
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    ${headSnippet}
  </head>
  <body>
    ${rawHtml}
    ${trackerScript}
  </body>
</html>`;
  }

  let result = rawHtml;

  if (headSnippet) {
    if (/<\/head>/i.test(result)) {
      result = result.replace(/<\/head>/i, `    ${headSnippet}\n  </head>`);
    } else if (/<head[^>]*>/i.test(result)) {
      result = result.replace(/<head[^>]*>/i, (match) => `${match}\n    ${headSnippet}`);
    } else if (/<html[^>]*>/i.test(result)) {
      result = result.replace(
        /<html[^>]*>/i,
        (match) => `${match}\n  <head>\n    ${headSnippet}\n  </head>`
      );
    } else {
      result = `<head>\n  ${headSnippet}\n</head>\n${result}`;
    }
  }

  if (/<\/body>/i.test(result)) {
    result = result.replace(/<\/body>/i, `  ${trackerScript}\n</body>`);
  } else if (/<\/html>/i.test(result)) {
    result = result.replace(/<\/html>/i, `  ${trackerScript}\n</html>`);
  } else {
    result = `${result}\n${trackerScript}`;
  }

  return result;
}
