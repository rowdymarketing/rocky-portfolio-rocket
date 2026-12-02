// Shop Inbox page script. Plain JavaScript, no build step: upload and go.
(function () {
  "use strict";

  var API = "api.php";
  var REFRESH_MS = 15000;
  var SEEN_KEY = "shop-inbox-seen";
  var $ = function (id) { return document.getElementById(id); };

  function post(action, data) {
    return fetch(API + "?action=" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shop-Inbox": "1" },
      body: JSON.stringify(data || {}),
      credentials: "same-origin",
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        return { ok: res.ok, status: res.status, body: body };
      });
    });
  }

  // ------------------------------------------------------------ Sign in page
  if ($("login")) {
    $("login").addEventListener("submit", function (e) {
      e.preventDefault();
      var button = $("loginButton");
      button.disabled = true;
      button.textContent = "Signing in…";
      $("loginError").hidden = true;
      post("login", { password: $("password").value }).then(function (r) {
        if (r.ok) {
          window.location.reload();
        } else {
          $("loginError").textContent = r.body.error || "Sign in failed";
          $("loginError").hidden = false;
          button.disabled = false;
          button.textContent = "Sign in";
        }
      });
    });
    return;
  }

  // ------------------------------------------------------------ Helpers
  var boot = window.INBOX || {};

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function prettyPhone(n) {
    var m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(n || "");
    return m ? "(" + m[1] + ") " + m[2] + "-" + m[3] : n || "Unknown";
  }

  function toE164(input) {
    var t = (input || "").trim();
    var d = t.replace(/\D/g, "");
    if (t.charAt(0) === "+" && d.length >= 8 && d.length <= 15) return "+" + d;
    if (d.length === 10) return "+1" + d;
    if (d.length === 11 && d.charAt(0) === "1") return "+" + d;
    return null;
  }

  function when(iso, long) {
    var d = new Date(iso);
    var now = new Date();
    var time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (d.toDateString() === now.toDateString()) return time;
    var days = (now - d) / 86400000;
    var date = days < 6
      ? d.toLocaleDateString([], { weekday: "short" })
      : d.toLocaleDateString([], { month: "short", day: "numeric" });
    return long ? date + ", " + time : date;
  }

  function duration(s) {
    s = s || 0;
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  function preview(item) {
    if (item.kind === "voicemail") return "🎙 Voicemail" + (item.body ? ": " + item.body : "");
    if (item.kind === "missed") return "📵 Missed call";
    if (item.kind === "call") return "📞 You called";
    return (item.direction === "out" ? "You: " : "") + (item.body || (item.media && item.media.length ? "📷 Photo" : ""));
  }

  function loadSeen() {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}"); } catch (e) { return {}; }
  }
  function saveSeen() {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(state.seen)); } catch (e) {}
  }

  // ------------------------------------------------------------ State
  var state = {
    items: {},          // id -> item
    selected: null,     // customer phone number
    composingNew: false,
    search: "",
    seen: loadSeen(),   // customer -> ISO time last read (this device)
    loaded: false,
    consented: {},      // number -> {agreed_at, method}: pressed 1, or in person
    threadKey: "",      // what's currently drawn in the thread, to avoid redraws
  };

  function merge(list) {
    (list || []).forEach(function (i) { state.items[i.id] = i; });
  }

  function conversations() {
    var byCustomer = {};
    Object.keys(state.items).forEach(function (id) {
      var i = state.items[id];
      (byCustomer[i.customer] = byCustomer[i.customer] || []).push(i);
    });
    return Object.keys(byCustomer).map(function (c) {
      var list = byCustomer[c].sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
      return { customer: c, items: list, last: list[list.length - 1] };
    }).sort(function (a, b) { return a.last.at < b.last.at ? 1 : -1; });
  }

  function isUnread(conv) {
    for (var i = conv.items.length - 1; i >= 0; i--) {
      if (conv.items[i].direction === "in") return conv.items[i].at > (state.seen[conv.customer] || "");
    }
    return false;
  }

  function convFor(customer) {
    var found = null;
    conversations().forEach(function (c) { if (c.customer === customer) found = c; });
    return found;
  }

  // How a customer agreed to texts: pressed 1 on a call, agreed in person
  // (recorded by staff), or texted us first. null = not agreed.
  function consentFor(customer) {
    var c = state.consented[customer];
    if (c) {
      var d = new Date(c.agreed_at).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
      return (c.method || "agreed") + ", " + d;
    }
    var conv = convFor(customer);
    if (conv && conv.items.some(function (i) { return i.kind === "sms" && i.direction === "in"; })) return "texted us first";
    return null;
  }
  function mayText(customer) { return !!consentFor(customer); }

  function recordConsent(phone) {
    return post("consent", { phone: phone }).then(function (r) {
      if (!r.ok) throw new Error(r.body.error || "Couldn't save consent");
      state.consented[phone] = r.body.consent;
      render();
    });
  }

  // ------------------------------------------------------------ Rendering
  function render() {
    var convs = conversations();
    var current = null;
    convs.forEach(function (c) { if (c.customer === state.selected) current = c; });

    // Opening a conversation marks it read on this device.
    if (current && isUnread(current)) {
      state.seen[current.customer] = current.last.at;
      saveSeen();
    }

    renderList(convs);
    renderThread(current);

    var unread = convs.filter(isUnread).length;
    document.title = unread ? "(" + unread + ") Shop Inbox" : "Shop Inbox";
  }

  function renderList(convs) {
    var q = state.search.trim().toLowerCase();
    var digits = q.replace(/\D/g, "");
    var shown = convs.filter(function (c) {
      if (!q) return true;
      if (digits && c.customer.indexOf(digits) !== -1) return true;
      return c.items.some(function (i) { return (i.body || "").toLowerCase().indexOf(q) !== -1; });
    });

    var html;
    if (!state.loaded) html = '<li class="empty">Loading…</li>';
    else if (!shown.length) html = '<li class="empty">' + (q ? "No matches." : "No voicemails or texts yet.") + "</li>";
    else {
      html = shown.map(function (c) {
        var unread = isUnread(c);
        return '<li><button class="row' + (unread ? " unread" : "") + (c.customer === state.selected ? " active" : "") +
          '" data-customer="' + esc(c.customer) + '">' +
          '<div class="row-top"><span class="row-name">' + (unread ? '<span class="dot" aria-label="unread"></span>' : "") +
          esc(prettyPhone(c.customer)) + '</span><span class="subtle">' + esc(when(c.last.at)) + "</span></div>" +
          '<div class="row-preview">' + esc(preview(c.last)) + "</div></button></li>";
      }).join("");
    }
    $("list").innerHTML = html;
  }

  function bubble(i) {
    if (i.kind === "call") {
      var talked = i.status === "completed" && i.duration > 0;
      return '<div class="event">📞 ' + (talked ? "You called · " + duration(i.duration) : "You called · no answer") +
        " · " + esc(when(i.at, true)) + "</div>";
    }
    if (i.kind === "missed") {
      return '<div class="event">📵 Missed call, no voicemail · ' + esc(when(i.at, true)) + "</div>";
    }
    if (i.kind === "voicemail") {
      var transcript = i.body ? esc(i.body)
        : i.transcriptStatus === "failed" ? "Transcript unavailable. Please listen." : "Transcribing…";
      return '<div class="bubble in voicemail">' +
        '<div class="vm-label">🎙 Voicemail · ' + duration(i.duration) + "</div>" +
        '<audio controls preload="none" src="' + API + "?action=recording&sid=" + esc(i.recordingSid) + '"></audio>' +
        '<div class="transcript">' + transcript + "</div>" +
        (i.textConsent === true ? '<div class="consent ok">✅ Pressed 1: OK to text back</div>'
          : i.textConsent === false ? '<div class="consent no">Didn\'t agree to texts</div>' : "") +
        '<div class="meta">' + esc(when(i.at, true)) + "</div></div>";
    }
    var media = (i.media || []).map(function (m) {
      var url = API + "?action=media&message=" + esc(m.messageSid) + "&media=" + esc(m.mediaSid);
      return /^image\//.test(m.contentType)
        ? '<a href="' + url + '" target="_blank" rel="noopener"><img class="photo" src="' + url + '" alt="Photo from customer"></a>'
        : '<a href="' + url + '" target="_blank" rel="noopener">📎 Attachment</a>';
    }).join("");
    var status = "";
    if (i.direction === "out") {
      if (i.status === "failed" || i.status === "undelivered") status = " · ⚠️ Not delivered";
      else if (i.status === "delivered") status = " · Delivered";
    }
    return '<div class="bubble ' + i.direction + '">' + media +
      (i.body ? '<div class="body">' + esc(i.body) + "</div>" : "") +
      '<div class="meta">' + esc(when(i.at, true)) + status + "</div></div>";
  }

  function renderThread(current) {
    var open = !!state.selected || state.composingNew;
    $("app").classList.toggle("thread-open", open);
    $("placeholder").hidden = open;
    $("threadView").hidden = !open;
    if (!open) { state.threadKey = ""; return; }

    $("threadInfo").hidden = state.composingNew;
    $("newNumber").hidden = !state.composingNew;
    if (!state.composingNew) {
      $("threadTitle").textContent = prettyPhone(state.selected);
      var how = consentFor(state.selected);
      $("consentStatus").textContent = how ? "✅ OK to text: " + how : "Hasn't agreed to texts yet";
    }
    $("callControls").hidden = state.composingNew || !(boot.callPhones || []).length;
    var target = state.composingNew ? toE164($("newNumber").value) : state.selected;
    $("consentWarning").hidden = !target || mayText(target);

    // Only redraw when something changed, so playing audio isn't interrupted.
    var key = state.selected + "|" + (current ? current.items.map(function (i) {
      return i.id + i.status + (i.body || "").length + (i.transcriptStatus || "");
    }).join(",") : "none");
    if (key === state.threadKey) return;
    var firstDraw = state.threadKey.split("|")[0] !== String(state.selected);
    state.threadKey = key;

    var box = $("messages");
    var nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    box.innerHTML = current
      ? current.items.map(bubble).join("")
      : state.composingNew ? "" : '<div class="empty">No history with this number yet.</div>';
    if (firstDraw || nearBottom) box.scrollTop = box.scrollHeight;
  }

  // ------------------------------------------------------------ Data
  function refresh() {
    return fetch(API + "?action=inbox", { credentials: "same-origin", cache: "no-store" })
      .then(function (res) {
        if (res.status === 401) { window.location.reload(); return; }
        return res.json().then(function (body) {
          if (!res.ok) throw new Error(body.error || "Couldn't load messages");
          merge(body.items);
          var c = body.consented || {};
          Object.keys(c).forEach(function (n) { state.consented[n] = c[n]; });
          state.loaded = true;
          $("loadError").hidden = true;
          render();
        });
      })
      .catch(function (e) {
        state.loaded = true;
        $("loadError").textContent = e.message || "Couldn't load messages. Check the connection.";
        $("loadError").hidden = false;
        render();
      });
  }

  function loadHistory(customer) {
    fetch(API + "?action=inbox&customer=" + encodeURIComponent(customer), { credentials: "same-origin", cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (body) { if (body) { merge(body.items); render(); } })
      .catch(function () {});
  }

  function setUrl(customer) {
    var url = new URL(window.location.href);
    if (customer) url.searchParams.set("c", customer); else url.searchParams.delete("c");
    window.history.replaceState(null, "", url.toString());
  }

  function openConversation(customer) {
    state.selected = customer;
    state.composingNew = false;
    $("sendError").hidden = true;
    setUrl(customer);
    render();
    loadHistory(customer);
  }

  function closeThread() {
    state.selected = null;
    state.composingNew = false;
    setUrl(null);
    render();
  }

  function updateComposer() {
    var len = $("draft").value.length;
    $("send").disabled = !$("draft").value.trim();
    var parts = len > 160 ? " · " + Math.ceil(len / 153) + " texts" : "";
    $("counter").textContent = (len ? len + " characters" + parts + " · " : "") + "Enter to send, Shift+Enter for a new line";
  }

  function send() {
    var text = $("draft").value.trim();
    if (!text) return;
    var to = state.composingNew ? toE164($("newNumber").value) : state.selected;
    if (!to) {
      $("sendError").textContent = "Enter a valid phone number, like (555) 123-4567.";
      $("sendError").hidden = false;
      return;
    }
    if (!mayText(to)) {
      if (!window.confirm("This customer hasn't agreed to texts.\n\nDid they tell you in person that it's OK to text them? Click OK to record their consent and send.")) {
        return;
      }
      $("send").disabled = true;
      recordConsent(to).then(function () { send(); }, function (e) {
        $("sendError").textContent = e.message;
        $("sendError").hidden = false;
        updateComposer();
      });
      return;
    }
    $("send").disabled = true;
    $("send").textContent = "Sending…";
    $("sendError").hidden = true;
    post("send", { to: to, body: text }).then(function (r) {
      $("send").textContent = "Send";
      if (r.status === 401) { window.location.reload(); return; }
      if (!r.ok) {
        $("sendError").textContent = r.body.error || "Sending failed";
        $("sendError").hidden = false;
        updateComposer();
        return;
      }
      merge([r.body.item]);
      $("draft").value = "";
      updateComposer();
      if (state.composingNew) {
        $("newNumber").value = "";
        openConversation(to);
      } else {
        render();
      }
    });
  }

  // ------------------------------------------------------------ Events
  $("list").addEventListener("click", function (e) {
    var row = e.target.closest("[data-customer]");
    if (row) openConversation(row.getAttribute("data-customer"));
  });
  $("search").addEventListener("input", function (e) { state.search = e.target.value; render(); });
  $("back").addEventListener("click", closeThread);
  $("newText").addEventListener("click", function () {
    state.composingNew = true;
    state.selected = null;
    setUrl(null);
    $("sendError").hidden = true;
    render();
    $("newNumber").focus();
  });
  $("logout").addEventListener("click", function () {
    post("logout").then(function () { window.location.reload(); });
  });
  $("draft").addEventListener("input", updateComposer);
  $("newNumber").addEventListener("input", render);

  // Call button: ring the staff member's cell, then connect the customer.
  var CALL_KEY = "shop-inbox-call-from";
  var phones = boot.callPhones || [];
  $("callFrom").innerHTML = phones.map(function (p) {
    return '<option value="' + esc(p) + '">Ring ' + esc(prettyPhone(p)) + "</option>";
  }).join("");
  $("callFrom").hidden = phones.length < 2;
  try {
    var saved = localStorage.getItem(CALL_KEY);
    if (saved && phones.indexOf(saved) !== -1) $("callFrom").value = saved;
  } catch (e) {}
  $("callFrom").addEventListener("change", function () {
    try { localStorage.setItem(CALL_KEY, $("callFrom").value); } catch (e) {}
  });

  var callTimer = null;
  function callStatus(text, isError) {
    clearTimeout(callTimer);
    $("callStatus").textContent = text;
    $("callStatus").classList.toggle("error", !!isError);
    $("callStatus").hidden = !text;
    if (text && !isError) callTimer = setTimeout(function () { $("callStatus").hidden = true; }, 45000);
  }

  $("callButton").addEventListener("click", function () {
    var to = state.selected;
    var staff = $("callFrom").value || phones[0];
    if (!to || !staff) return;
    if (!window.confirm("Call " + prettyPhone(to) + "?\n\nWe'll ring your phone, " + prettyPhone(staff) +
        ". Answer, then press 1 or say \u201cyes\u201d to connect. They'll see the shop number.")) return;
    $("callButton").disabled = true;
    callStatus("Starting the call…");
    post("call", { to: to, staff: staff }).then(function (r) {
      $("callButton").disabled = false;
      if (r.status === 401) { window.location.reload(); return; }
      if (!r.ok) { callStatus(r.body.error || "Couldn't start the call", true); return; }
      callStatus("📞 Ringing your phone, " + prettyPhone(staff) + ". Answer, then press 1 or say \u201cyes\u201d to connect.");
    });
  });
  $("markConsent").addEventListener("click", function () {
    var phone = state.composingNew ? toE164($("newNumber").value) : state.selected;
    if (!phone) return;
    if (!window.confirm("Record that " + prettyPhone(phone) + " told you in person it's OK to text them?")) return;
    recordConsent(phone).catch(function (e) {
      $("sendError").textContent = e.message;
      $("sendError").hidden = false;
    });
  });
  $("draft").addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  });
  $("send").addEventListener("click", send);

  $("quick").innerHTML = (boot.quickReplies || []).map(function (q, n) {
    return '<button class="chip" data-quick="' + n + '" title="' + esc(q) + '">' +
      esc(q.length > 34 ? q.slice(0, 32) + "…" : q) + "</button>";
  }).join("");
  $("quick").addEventListener("click", function (e) {
    var chip = e.target.closest("[data-quick]");
    if (!chip) return;
    $("draft").value = boot.quickReplies[+chip.getAttribute("data-quick")];
    updateComposer();
    $("draft").focus();
  });

  // ------------------------------------------------------------ Start
  var linked = new URLSearchParams(window.location.search).get("c");
  if (linked) {
    state.selected = toE164(linked) || linked;
    loadHistory(state.selected);
  }
  render();
  refresh();
  setInterval(function () {
    if (document.visibilityState === "visible") refresh();
  }, REFRESH_MS);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") refresh();
  });
})();
