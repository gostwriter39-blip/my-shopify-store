/*! Resolve audit site: where a visit came from, and the two forms.
 *  No cookies, no analytics, no requests to other sites. The source details live in sessionStorage
 *  (this browser tab, this visit only) and are attached only to a form the visitor sends or a payment link the visitor opens. */
(function () {
  "use strict";

  var STORE_KEY = "rv_src";
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  var PAGE_KEYS = {
    "/": "home",
    "/alabama/": "alabama",
    "/tulsa/": "tulsa",
    "/how-the-audit-works/": "how",
    "/google-business-profile-checklist/": "guide",
    "/free-listing-check/": "free-check",
    "/privacy/": "privacy",
    "/terms-and-refund/": "terms"
  };
  var ERROR_TEXT = "Sorry, that did not go through. Please try again, or email audit@getresolve.store.";

  var storage = null;
  try {
    storage = window.sessionStorage;
    storage.setItem("rv_probe", "1");
    storage.removeItem("rv_probe");
  } catch (e) {
    storage = null;
  }

  function clean(value, max, allowDot) {
    var re = allowDot ? /[^a-z0-9_.-]+/g : /[^a-z0-9_-]+/g;
    return String(value == null ? "" : value).toLowerCase().replace(re, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "").slice(0, max || 40);
  }

  function normalPath(path) {
    return String(path || "/").toLowerCase().replace(/index\.html$/, "").slice(0, 80) || "/";
  }

  function referrerHost() {
    try {
      if (!document.referrer) return "direct";
      var host = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, "");
      var own = window.location.hostname.toLowerCase().replace(/^www\./, "");
      if (!host || host === own) return "direct";
      return host.slice(0, 60);
    } catch (e) {
      return "direct";
    }
  }

  // Short label for the kind of site that sent the visitor, used in the payment reference.
  function referrerKind(host) {
    if (!host || host === "direct") return "direct";
    if (/^(mail\.google\.com|outlook\.(live|office|office365)\.com|mail\.yahoo\.com|mail\.aol\.com)$/.test(host)) return "webmail";
    if (/^(chatgpt\.com|chat\.openai\.com)$/.test(host)) return "chatgpt";
    if (/(^|\.)perplexity\.ai$/.test(host)) return "perplexity";
    if (host === "copilot.microsoft.com") return "copilot";
    if (host === "gemini.google.com") return "gemini";
    if (host === "claude.ai") return "claude";
    if (/^google\.[a-z.]+$/.test(host)) return "google";
    if (/(^|\.)bing\.com$/.test(host)) return "bing";
    if (/(^|\.)duckduckgo\.com$/.test(host)) return "duckduckgo";
    if (/(^|\.)yahoo\.com$/.test(host)) return "yahoo";
    if (/(^|\.)ecosia\.org$/.test(host)) return "ecosia";
    if (/(^|\.)brave\.com$/.test(host)) return "brave";
    return "other";
  }

  function fromThisVisit() {
    var tag = "";
    var utm = [];
    try {
      var params = new URLSearchParams(window.location.search);
      tag = clean(params.get("c"), 40);
      UTM_KEYS.forEach(function (key) {
        var v = clean(params.get(key), 40, true);
        if (v) utm.push(key.slice(4) + "=" + v);
      });
      if (!tag) tag = clean(params.get("utm_campaign"), 40);
    } catch (e) {}
    return { lp: normalPath(window.location.pathname), ref: referrerHost(), c: tag, u: utm.join(";") };
  }

  function saved() {
    if (!storage) return null;
    try {
      var o = JSON.parse(storage.getItem(STORE_KEY) || "null");
      return o && o.lp ? o : null;
    } catch (e) {
      return null;
    }
  }

  function save(o) {
    if (!storage) return;
    try { storage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) {}
  }

  // First page of the visit wins. A link that carries a campaign tag replaces a visit that had none.
  function source() {
    var now = fromThisVisit();
    var old = saved();
    if (!old) { save(now); return now; }
    if ((now.c || now.u) && !(old.c || old.u)) { save(now); return now; }
    return old;
  }

  function reference(o) {
    var r = "lp-" + (PAGE_KEYS[o.lp] || "other") + "_ref-" + referrerKind(o.ref);
    if (o.c) r += "_c-" + clean(o.c, 40);
    return r.slice(0, 180);
  }

  // Stripe accepts a short reference on a payment link (letters, digits, dashes, underscores), so a sale can be matched to the page or email it came from.
  function tagPaymentLinks(o) {
    var ref = reference(o);
    var links = document.querySelectorAll('a[href^="https://buy.stripe.com/"]');
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute("href");
      if (href.indexOf("client_reference_id=") > -1) continue;
      links[i].setAttribute("href", href + (href.indexOf("?") > -1 ? "&" : "?") + "client_reference_id=" + encodeURIComponent(ref));
    }
  }

  function fillSourceFields(form, o) {
    var values = {
      form_page: normalPath(window.location.pathname),
      landing_page: o.lp,
      came_from: o.ref,
      campaign_tag: o.c,
      utm: o.u
    };
    Object.keys(values).forEach(function (name) {
      var field = form.elements[name];
      if (field) field.value = values[name] || "";
    });
  }

  // Posts a form to Netlify Forms. Calls onSuccess only after an OK response.
  function submitToNetlify(form, onSuccess, onError) {
    var button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    var label = button.querySelector("span");
    var original = label ? label.textContent : "";
    var body = new URLSearchParams(new FormData(form)).toString();
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    if (label) label.textContent = "Sending\u2026";
    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body
    }).then(function (res) {
      if (!res.ok) throw new Error("Form submission failed: " + res.status);
    }).then(function () {
      try { onSuccess(); } catch (e) {}   // a display problem must never look like a failed send
    }, onError).then(function () {
      button.disabled = false;
      button.removeAttribute("aria-busy");
      if (label) label.textContent = original;
    });
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  var src = source();
  tagPaymentLinks(src);

  var form = document.getElementById("free-check-form");
  var feedback = document.getElementById("form-feedback");
  var panel = document.getElementById("free-check-success");
  if (form && feedback && panel) {
    fillSourceFields(form, src);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      fillSourceFields(form, src);
      feedback.classList.add("hidden");
      var first = form.elements.name ? form.elements.name.value.trim().split(/\s+/)[0] : "";
      var email = form.elements.email ? form.elements.email.value.trim() : "";
      submitToNetlify(form, function () {
        setText("free-check-success-title", "Got it" + (first ? ", " + first : "") + ". Your request is in.");
        setText("fc-email", email);
        var column = form.parentNode;
        Array.prototype.forEach.call(column.children, function (el) {
          if (el !== panel) el.classList.add("hidden");
        });
        panel.classList.remove("hidden");
        var title = document.getElementById("free-check-success-title");
        if (title) title.focus();
      }, function () {
        feedback.textContent = ERROR_TEXT;
        feedback.classList.remove("hidden");
      });
    });
  }

  var consultForm = document.getElementById("consultation-form");
  var consultFeedback = document.getElementById("consult-feedback");
  var consultFeedbackText = document.getElementById("consult-feedback-text");
  if (consultForm && consultFeedback && consultFeedbackText) {
    fillSourceFields(consultForm, src);
    consultForm.addEventListener("submit", function (e) {
      e.preventDefault();
      fillSourceFields(consultForm, src);
      function show(text, isError) {
        consultFeedbackText.textContent = text;
        consultFeedback.classList.toggle("bg-pastel-mint", !isError);
        consultFeedback.classList.toggle("text-on-pastel-mint", !isError);
        consultFeedback.classList.toggle("bg-light-error-container", isError);
        consultFeedback.classList.toggle("text-light-on-error-container", isError);
        consultFeedback.classList.remove("hidden");
      }
      consultFeedback.classList.add("hidden");
      submitToNetlify(consultForm, function () {
        show("Message sent! Jack Jhonson will reply by email within 1 business day.", false);
        consultForm.reset();
        fillSourceFields(consultForm, src);
      }, function () {
        show(ERROR_TEXT, true);
      });
    });
  }
})();
