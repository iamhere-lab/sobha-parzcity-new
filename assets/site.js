(function () {
  "use strict";
  var S = window.SITE || {};
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function gtagSafe() { if (typeof window.gtag === "function") window.gtag.apply(null, arguments); }

  /* ---- 1. Remember ad click ids + UTMs for the whole visit (sent with the lead) ---- */
  var TRACK_KEYS = ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "matchtype", "device", "keyword"];
  var track = {};
  try { track = JSON.parse(sessionStorage.getItem("pq_track") || "{}"); } catch (e) {}
  var qs = new URLSearchParams(location.search);
  TRACK_KEYS.forEach(function (k) { if (qs.get(k)) track[k] = qs.get(k); });
  if (!track.landing || qs.get("gclid") || qs.get("utm_source")) track.landing = location.pathname + location.search;
  if (!track.referrer && document.referrer) track.referrer = document.referrer;
  try { sessionStorage.setItem("pq_track", JSON.stringify(track)); } catch (e) {}

  /* ---- 2. Modal (opened by any [data-open] button; its value becomes the lead intent) ---- */
  var modal = $("#modal");
  function openModal(intent, title) {
    if (!modal) return;
    var f = $("form", modal);
    f.setAttribute("data-intent", intent || "enquiry");
    var h = $("[data-modal-title]", modal);
    if (h) h.textContent = title || "Get the price sheet & EOI details";
    var bhk = /price-(\d)bhk/.exec(intent || "");
    if (bhk) { var r = f.querySelector('input[name=config][value="' + bhk[1] + ' BHK"]'); if (r) r.checked = true; }
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    setTimeout(function () { var n = f.querySelector("input[name=name]"); if (n) n.focus(); }, 60);
    gtagSafe("event", "open_form", { intent: intent || "enquiry" });
  }
  function closeModal() { if (modal) { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); } }
  $$("[data-open]").forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); openModal(b.getAttribute("data-open"), b.getAttribute("data-title")); });
  });
  if (modal) {
    modal.addEventListener("click", function (e) { if (e.target === modal || e.target.closest(".x")) closeModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });
  }

  /* ---- 3. Lead forms ---- */
  $$("form.lead").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = $(".form-msg", f);
      if (f.company && f.company.value) return; // honeypot: bots fill hidden field
      var name = (f.name.value || "").trim();
      var cc = f.cc ? f.cc.value : "+91";
      var phone = (f.phone.value || "").replace(/\D/g, "");
      if (cc === "+91" && phone.length === 12 && phone.indexOf("91") === 0) phone = phone.slice(2);
      if (name.length < 2) { msg.textContent = "Please enter your name."; f.name.focus(); return; }
      if (cc === "+91" ? !/^[6-9]\d{9}$/.test(phone) : !/^\d{6,13}$/.test(phone)) {
        msg.textContent = "Please enter a valid mobile number."; f.phone.focus(); return;
      }
      if (f.email && f.email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value)) { msg.textContent = "Please check your email address."; f.email.focus(); return; }
      if (f.consent && !f.consent.checked) { msg.textContent = "Please tick the box so our team can call you."; return; }
      msg.textContent = "";
      var cfg = f.querySelector("input[name=config]:checked");
      var consentEl = f.querySelector(".consent span");
      var now = new Date().toISOString();
      // Same field names as the sobhaparqcityhennur.in page, so the Pabbly workflow maps both sites alike.
      var lead = {
        lead_id: "PQ-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7),
        project: "SOBHA ParQ City", developer: "Sobha Limited", location: "Hennur, North Bengaluru",
        source: "Website - " + location.hostname,
        name: name, phone: cc + phone, email: f.email ? f.email.value.trim() : "", country_code: cc,
        configuration: cfg ? cfg.value : "", intent: f.getAttribute("data-intent") || "enquiry",
        consent: true, consent_text: consentEl ? consentEl.textContent.trim() : "", consent_at: now,
        form_id: f.closest("#modal") ? "modal" : (f.getAttribute("data-intent") || "form"),
        page_url: location.href.split("#")[0], submitted_at: now
      };
      for (var k in track) lead[k === "landing" ? "landing_page" : k] = track[k];
      var btn = f.querySelector("button[type=submit]");
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      try { sessionStorage.setItem("pq_lead", JSON.stringify({ n: name, c: lead.configuration, i: lead.intent })); } catch (err) {}
      var done = false;
      var go = function () { if (done) return; done = true; location.href = "/thank-you/"; };
      if (S.leadWebhook) {
        var fd = new URLSearchParams();
        Object.keys(lead).forEach(function (key) { fd.append(key, lead[key] == null ? "" : String(lead[key])); });
        fetch(S.leadWebhook, { method: "POST", mode: "no-cors", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" }, body: fd.toString(), keepalive: true }).then(go, go);
        setTimeout(go, 2500);
      } else { go(); }
    });
  });

  /* ---- 4. Call / WhatsApp clicks: Google Ads secondary conversions ---- */
  $$('a[href^="tel:"]').forEach(function (a) {
    a.addEventListener("click", function () {
      gtagSafe("event", "phone_click");
      if (S.awId && S.awCallLabel) gtagSafe("event", "conversion", { send_to: S.awId + "/" + S.awCallLabel });
    });
  });
  $$("a[data-wa]").forEach(function (a) {
    a.href = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(a.getAttribute("data-wa") || ("Hi, please share details of " + S.project + "."));
    a.addEventListener("click", function () {
      gtagSafe("event", "whatsapp_click");
      if (S.awId && S.awWaLabel) gtagSafe("event", "conversion", { send_to: S.awId + "/" + S.awWaLabel });
    });
  });

  /* ---- 5. Location tabs ---- */
  $$(".tabs").forEach(function (t) {
    $$("button", t).forEach(function (b) {
      b.addEventListener("click", function () {
        $$("button", t).forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        $$("[data-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== b.getAttribute("data-tab"); });
      });
    });
  });

  /* ---- 6. Map loads only on request (keeps the page fast for Quality Score) ---- */
  var mapBtn = $("#load-map");
  if (mapBtn) mapBtn.addEventListener("click", function () {
    var box = mapBtn.closest(".mapbox");
    box.innerHTML = '<iframe title="Map: Hennur Main Road, Bengaluru" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=' + encodeURIComponent(S.mapQuery) + '&z=13&output=embed"></iframe>';
  });

  /* ---- 7. Cookie consent (Google EU user consent policy): banner for UK/EEA/CH visitors, settings link for all ---- */
  var cookie = $("#cookie");
  function setConsent(v) {
    try { localStorage.setItem("pq_consent", v); } catch (e) {}
    gtagSafe("consent", "update", { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
    if (cookie) cookie.classList.remove("show");
  }
  if (cookie) {
    var stored = null, tz = "";
    try { stored = localStorage.getItem("pq_consent"); } catch (e) {}
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    if (!stored && /^(Europe|Atlantic\/Reykjavik|Atlantic\/Canary|Atlantic\/Madeira|Atlantic\/Azores)/.test(tz)) cookie.classList.add("show");
    $$("[data-consent]", cookie).forEach(function (b) { b.addEventListener("click", function () { setConsent(b.getAttribute("data-consent")); }); });
  }
  $$("[data-cookie-settings]").forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); if (cookie) cookie.classList.add("show"); });
  });

  /* ---- 8. Thank-you page: fire the lead conversion once ---- */
  if (document.body.getAttribute("data-page") === "thank-you") {
    var info = {};
    try { info = JSON.parse(sessionStorage.getItem("pq_lead") || "{}"); } catch (e) {}
    var n = $("#ty-name"); if (n && info.n) n.textContent = ", " + info.n.split(" ")[0];
    var wa = $("#ty-wa");
    if (wa) wa.setAttribute("data-wa", "Hi, I am " + (info.n || "") + ". I just enquired about " + S.project + (info.c ? " (" + info.c + ")" : "") + ". Please share the price sheet.");
    if (wa) wa.href = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(wa.getAttribute("data-wa"));
    if (info.n && !sessionStorage.getItem("pq_conv")) {
      gtagSafe("event", "generate_lead", { intent: info.i || "enquiry" });
      if (S.awId && S.awLeadLabel) gtagSafe("event", "conversion", { send_to: S.awId + "/" + S.awLeadLabel });
      try { sessionStorage.setItem("pq_conv", "1"); } catch (e) {}
    }
  }
})();
