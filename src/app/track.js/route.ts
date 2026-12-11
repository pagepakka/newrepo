import { NextResponse } from "next/server";

export function GET() {
  const script = `(function () {
  var currentScript = document.currentScript;
  if (!currentScript) return;
  var pageId = currentScript.getAttribute("data-page-id");
  if (!pageId) return;

  var appOrigin;
  try { appOrigin = new URL(currentScript.src).origin; } catch (error) { return; }
  var visitorId;
  try {
    visitorId = localStorage.getItem("pb_visitor_id");
    if (!visitorId) {
      visitorId = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("pb_visitor_id", visitorId);
    }
  } catch (error) {
    visitorId = "v_" + Math.random().toString(36).slice(2);
  }

  function cookies(name) {
    var match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : "";
  }
  function details() {
    var params = new URLSearchParams(location.search);
    return {
      pageId: pageId,
      visitorId: visitorId,
      fbclid: params.get("fbclid") || "",
      fbp: cookies("_fbp"),
      fbc: cookies("_fbc"),
      utmSource: params.get("utm_source") || "",
      utmMedium: params.get("utm_medium") || "",
      utmCampaign: params.get("utm_campaign") || "",
      referrer: document.referrer || ""
    };
  }
  function post(path, payload) {
    return fetch(appOrigin + path, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      keepalive: true,
      body: JSON.stringify(payload)
    });
  }

  var viewKey = "pb_view_" + pageId;
  var shouldCountView = true;
  try {
    var lastView = Number(localStorage.getItem(viewKey) || "0");
    if (lastView && Date.now() - lastView < 30 * 60 * 1000) shouldCountView = false;
    if (shouldCountView) localStorage.setItem(viewKey, String(Date.now()));
  } catch (error) {}
  if (shouldCountView) post("/api/track/view", details()).catch(function () {});

  function isTelegramLink(href) {
    try {
      var url = new URL(href, location.href);
      return url.protocol === "tg:" ||
        url.hostname === "t.me" || url.hostname === "www.t.me" ||
        url.hostname === "telegram.me" || url.hostname === "www.telegram.me";
    } catch (error) { return false; }
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    var anchor = target && typeof target.closest === "function" ? target.closest("a[href]") : null;
    if (
      !anchor ||
      !isTelegramLink(anchor.href) ||
      anchor.dataset.pbTracking ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) return;
    event.preventDefault();
    anchor.dataset.pbTracking = "1";
    var originalUrl = anchor.href;
    var popup = anchor.target === "_blank" ? window.open("", "_blank") : null;
    var payload = details();
    payload.originalUrl = originalUrl;
    payload.targetUrl = originalUrl;
    post("/api/track/click", payload)
      .then(function (response) {
        if (!response.ok) throw new Error("Click tracking failed.");
        return response.json();
      })
      .then(function (data) {
        var destination = data.inviteLink || originalUrl;
        if (popup && !popup.closed) popup.location.href = destination;
        else location.href = destination;
      })
      .catch(function () {
        if (popup && !popup.closed) popup.location.href = originalUrl;
        else location.href = originalUrl;
      })
      .then(function () { delete anchor.dataset.pbTracking; });
  });
})();`;

  return new NextResponse(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
