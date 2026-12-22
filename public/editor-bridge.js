/*
 * Cầu nối trình chỉnh thiệp <-> thiệp trong iframe.
 * scripts/sync-invitations.mjs tự chèn file này lên đầu <head> của bản sao thiệp trong website
 * (thiệp gốc không bị đụng tới).
 *
 * Chỉ hoạt động khi thiệp nằm trong trang chỉnh thiệp / link xem bản nháp
 * (trang cha có window.__inviteEditor). Khi đó mọi yêu cầu tải assets/data/wedding.json
 * (fetch hoặc XMLHttpRequest, kể cả kiểu đồng bộ) trả về dữ liệu đang chỉnh thay cho file thật.
 * Mở thiệp bình thường thì file này không làm gì cả.
 */
(function () {
  var host = null;
  try {
    if (window.parent !== window) host = window.parent.__inviteEditor || null;
  } catch (e) {
    host = null; // khác tên miền
  }
  if (!host || typeof host.data !== "function") return;

  var json = JSON.stringify(host.data());
  var isData = function (url) {
    return /(^|\/)wedding\.json(\?|#|$)/.test(String(url || ""));
  };

  // fetch("./assets/data/wedding.json")
  var nativeFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input && input.url;
    if (isData(url)) {
      return Promise.resolve(
        new Response(json, { status: 200, headers: { "Content-Type": "application/json" } }),
      );
    }
    return nativeFetch.apply(this, arguments);
  };

  // XMLHttpRequest (wek-1 đọc đồng bộ ngay khi nạp script)
  var XHR = window.XMLHttpRequest.prototype;
  var nativeOpen = XHR.open;
  var nativeSend = XHR.send;
  XHR.open = function (method, url, async) {
    this.__draftJson = isData(url);
    this.__draftAsync = async !== false;
    return nativeOpen.apply(this, arguments);
  };
  XHR.send = function () {
    if (!this.__draftJson) return nativeSend.apply(this, arguments);
    var xhr = this;
    var fix = function (key, value) {
      Object.defineProperty(xhr, key, { value: value, configurable: true });
    };
    fix("readyState", 4);
    fix("status", 200);
    fix("statusText", "OK");
    fix("responseText", json);
    fix("response", xhr.responseType === "json" ? JSON.parse(json) : json);
    var fire = function () {
      if (typeof xhr.onreadystatechange === "function") xhr.onreadystatechange();
      if (typeof xhr.onload === "function") xhr.onload();
      ["readystatechange", "load", "loadend"].forEach(function (type) {
        xhr.dispatchEvent(new Event(type));
      });
    };
    if (xhr.__draftAsync) setTimeout(fire, 0);
  };

  window.__inviteDraft = true;
})();
