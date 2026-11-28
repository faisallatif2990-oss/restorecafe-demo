/* Restore — site logic: menu, pickup ordering, my orders, owner dashboard.
   Everything lives in memory for this visit only. */
(function () {
  "use strict";

  /* ---------- SHA-256 (sync, verified) ---------- */
  function sha256Sync(ascii){function rr(v,a){return(v>>>a)|(v<<(32-a));}var mp=Math.pow,mw=mp(2,32),i,j,result='';var words=[],ab=ascii.length*8;var hash=sha256Sync.h=sha256Sync.h||[],k=sha256Sync.k=sha256Sync.k||[],pc=k.length,isC={};for(var candidate=2;pc<64;candidate++){if(!isC[candidate]){for(i=0;i<313;i+=candidate){isC[i]=candidate;}hash[pc]=(mp(candidate,.5)*mw)|0;k[pc++]=(mp(candidate,1/3)*mw)|0;}}ascii+='\x80';while(ascii.length%64-56)ascii+='\x00';for(i=0;i<ascii.length;i++){var jc=ascii.charCodeAt(i);if(jc>>8)return null;words[i>>2]|=jc<<((3-i)%4)*8;}words[words.length]=((ab/mw)|0);words[words.length]=(ab);for(j=0;j<words.length;){var w=words.slice(j,j+=16),oh=hash;hash=hash.slice(0,8);for(i=0;i<64;i++){var w15=w[i-15],w2=w[i-2],a=hash[0],e=hash[4],tc=hash[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i]+(w[i]=(i<16)?w[i]:(w[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0),t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));hash=[(tc+t2)|0].concat(hash);hash[4]=(hash[4]+tc)|0;}for(i=0;i<8;i++){hash[i]=(hash[i]+oh[i])|0;}}for(i=0;i<8;i++){for(j=3;j+1;j--){var b=(hash[i]>>(j*8))&255;result+=((b<16)?0:'')+b.toString(16);}}return result;}

  var OWNER_HASH = "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4";

  /* ---------- Menu data (no prices — the cafe publishes none) ---------- */
  var MENU = [
    { id: "espresso", cat: "coffee", name: "Espresso", desc: "A double shot, pulled slow — the old-school Italian way." },
    { id: "macchiato", cat: "coffee", name: "Macchiato", desc: "Espresso marked with a spoon of steamed-milk foam." },
    { id: "cortado", cat: "coffee", name: "Cortado", desc: "Equal parts espresso and warm milk in a small glass." },
    { id: "cappuccino", cat: "coffee", name: "Cappuccino", desc: "The classic thirds — espresso, steamed milk and a deep cap of foam." },
    { id: "latte", cat: "coffee", name: "Caffè Latte", desc: "Espresso under silky steamed milk, finished with latte art." },
    { id: "americano", cat: "coffee", name: "Americano", desc: "Espresso lengthened with hot water. Long, clean, honest." },
    { id: "coldbrew", cat: "coffee", name: "Cold Brew", desc: "Steeped long and served over ice." },
    { id: "icedlatte", cat: "coffee", name: "Iced Latte", desc: "Espresso and cold milk over ice." },

    { id: "looseleaf", cat: "tea", name: "Loose-Leaf Tea", desc: "A proper pot or cup from the leaf selection — ask what is steeping today." },
    { id: "chai", cat: "tea", name: "Chai Latte", desc: "Spiced black tea simmered and finished with steamed milk." },
    { id: "matcha", cat: "tea", name: "Matcha Latte", desc: "Stone-ground matcha whisked and poured over steamed milk." },
    { id: "lemonade", cat: "tea", name: "Fresh Lemonade", desc: "Lemon, water and a little sweetness — made fresh at the counter." },
    { id: "hotchoc", cat: "tea", name: "Hot Chocolate", desc: "Cocoa steamed with milk, not too sweet." },

    { id: "mate-trad", cat: "mate", name: "Traditional Mate", desc: "Yerba mate in a gourd, sipped through a bombilla, refilled with hot water as you go.", tag: "The house ritual" },
    { id: "mate-iced", cat: "mate", name: "Iced Mate — Tereré", desc: "Yerba mate cold-brewed and poured over ice, the Paraguayan way." },
    { id: "mate-latte", cat: "mate", name: "Mate Latte", desc: "Yerba mate whisked with steamed milk — earthy, green, gentle." }
  ];
  var CATS = [
    { id: "coffee", label: "Coffee" },
    { id: "tea", label: "Tea & more" },
    { id: "mate", label: "Mate" }
  ];
  var STATUSES = ["Received", "Preparing", "Ready for pickup", "Picked up"];

  /* ---------- State ---------- */
  var cart = {};            // id -> qty
  var soldOut = {};         // id -> true
  var orders = [];          // {ref, name, phone, time, note, items:[{id,name,qty}], status:0..3, placed:Date}
  var activeCat = "coffee";
  var ownerHash = OWNER_HASH;

  function $(id) { return document.getElementById(id); }
  function itemById(id) { for (var i = 0; i < MENU.length; i++) if (MENU[i].id === id) return MENU[i]; return null; }
  function cartCount() { var n = 0; for (var k in cart) n += cart[k]; return n; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ---------- Menu rendering ---------- */
  function renderTabs() {
    var wrap = $("menuTabs");
    wrap.innerHTML = "";
    CATS.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "menu-tab";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", c.id === activeCat ? "true" : "false");
      b.textContent = c.label;
      b.addEventListener("click", function () { activeCat = c.id; renderTabs(); renderMenu(); });
      wrap.appendChild(b);
    });
  }

  function renderMenu() {
    var grid = $("menuGrid");
    grid.innerHTML = "";
    MENU.filter(function (m) { return m.cat === activeCat && !soldOut[m.id]; }).forEach(function (m) {
      var card = document.createElement("article");
      card.className = "menu-item";
      var html = "<h3>" + esc(m.name) + "</h3><p>" + esc(m.desc) + "</p>";
      if (m.tag) html += '<span class="item-tag">' + esc(m.tag) + "</span>";
      html += '<button type="button" class="add-btn" data-add="' + m.id + '">Add to order</button>';
      card.innerHTML = html;
      grid.appendChild(card);
    });
    grid.querySelectorAll("[data-add]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-add");
        cart[id] = (cart[id] || 0) + 1;
        updateCartBadge();
        renderCart();
        btn.textContent = "Added";
        btn.classList.add("added");
        setTimeout(function () { btn.textContent = "Add to order"; btn.classList.remove("added"); }, 1100);
        toast(itemById(id).name + " added to your order");
      });
    });
  }

  /* ---------- Cart drawer ---------- */
  function showView(name) {
    ["viewCart", "viewCheckout", "viewDone"].forEach(function (v) { $(v).hidden = v !== name; });
    $("drawerTitle").textContent = name === "viewCart" ? "Your order" : name === "viewCheckout" ? "Pickup details" : "Confirmed";
  }
  function openDrawer() {
    renderCart();
    showView("viewCart");
    $("cartDrawer").hidden = false;
    $("scrim").hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeDrawer() {
    $("cartDrawer").hidden = true;
    $("scrim").hidden = true;
    document.body.style.overflow = "";
  }
  function updateCartBadge() {
    var n = cartCount();
    $("cartCount").hidden = n === 0;
    $("cartCount").textContent = n;
  }

  function renderCart() {
    var wrap = $("cartLines");
    wrap.innerHTML = "";
    var ids = Object.keys(cart);
    $("cartEmpty").hidden = ids.length > 0;
    $("cartFoot").hidden = ids.length === 0;
    ids.forEach(function (id) {
      var m = itemById(id);
      var line = document.createElement("div");
      line.className = "cart-line";
      line.innerHTML =
        '<div class="cart-line-info"><div class="cart-line-name">' + esc(m.name) + '</div>' +
        '<div class="cart-line-cat">' + esc(catLabel(m.cat)) + "</div></div>" +
        '<div class="qty"><button type="button" data-dec="' + id + '" aria-label="One less">−</button><span>' + cart[id] + '</span><button type="button" data-inc="' + id + '" aria-label="One more">+</button></div>';
      wrap.appendChild(line);
    });
    wrap.querySelectorAll("[data-inc]").forEach(function (b) {
      b.addEventListener("click", function () { cart[b.getAttribute("data-inc")]++; updateCartBadge(); renderCart(); });
    });
    wrap.querySelectorAll("[data-dec]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-dec");
        cart[id]--;
        if (cart[id] <= 0) delete cart[id];
        updateCartBadge(); renderCart();
      });
    });
  }
  function catLabel(id) { for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i].label; return ""; }

  function cartSummaryText() {
    return Object.keys(cart).map(function (id) { return cart[id] + " × " + itemById(id).name; }).join(" · ");
  }

  /* ---------- Checkout ---------- */
  $("toCheckout").addEventListener("click", function () {
    $("checkoutSummary").innerHTML = "<p><strong>Your order</strong></p><p>" + esc(cartSummaryText()) + "</p><p>Pickup at Restore, 3405 Glendale Blvd. Pay at the counter.</p>";
    showView("viewCheckout");
  });
  $("backToCart").addEventListener("click", function () { showView("viewCart"); });

  $("checkoutForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("coName").value.trim();
    var phone = $("coPhone").value.trim();
    if (!name || !phone || cartCount() === 0) { $("coError").hidden = false; return; }
    $("coError").hidden = true;
    var ref = "RC-" + Math.floor(1000 + Math.random() * 9000);
    var order = {
      ref: ref, name: name, phone: phone,
      time: $("coTime").value, note: $("coNote").value.trim(),
      items: Object.keys(cart).map(function (id) { return { id: id, name: itemById(id).name, qty: cart[id] }; }),
      status: 0, placed: new Date()
    };
    orders.unshift(order);
    cart = {};
    updateCartBadge();
    $("doneRef").textContent = ref;
    $("doneDetail").textContent = "For " + name + " · " + order.time.toLowerCase() + " · " + order.items.map(function (i) { return i.qty + " × " + i.name; }).join(", ") + ". The counter has it — pay when you pick up.";
    showView("viewDone");
    renderOrders();
    renderDashboard();
    scheduleAdvance(order);
  });
  $("doneClose").addEventListener("click", closeDrawer);
  $("doneOrders").addEventListener("click", function () { closeDrawer(); openOrders(); });

  /* Live status: the counter works through each order over time. */
  function scheduleAdvance(order) {
    var step = function () {
      if (order.status < 2) {
        order.status++;
        renderOrders();
        renderDashboard();
        if (order.status < 2) order._timer = setTimeout(step, 30000);
      }
    };
    order._timer = setTimeout(step, 30000);
  }

  /* ---------- My orders ---------- */
  function statusStepsHtml(status) {
    var html = '<div class="status-steps">';
    STATUSES.forEach(function (s, i) {
      if (i > 0) html += '<div class="step-line' + (status >= i ? " done" : "") + '"></div>';
      html += '<div class="step' + (status >= i ? " done" : "") + '"><span class="step-dot"></span><span>' + s.replace(" for pickup", "") + "</span></div>";
    });
    return html + "</div>";
  }
  function timeStr(d) {
    var h = d.getHours(), m = d.getMinutes(), ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return h + ":" + (m < 10 ? "0" : "") + m + " " + ap;
  }
  function renderOrders() {
    var wrap = $("ordersList");
    wrap.innerHTML = "";
    $("ordersEmpty").hidden = orders.length > 0;
    orders.forEach(function (o) {
      var card = document.createElement("div");
      card.className = "order-card";
      card.innerHTML =
        '<div class="order-top"><span class="order-ref mono">' + o.ref + '</span>' +
        '<span class="order-meta">Placed ' + timeStr(o.placed) + " · " + esc(o.time) + "</span></div>" +
        '<p class="order-items">' + o.items.map(function (i) { return i.qty + " × " + esc(i.name); }).join(", ") + "</p>" +
        statusStepsHtml(o.status);
      wrap.appendChild(card);
    });
  }
  function openOrders() {
    renderOrders();
    $("ordersSheet").hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeOrders() { $("ordersSheet").hidden = true; document.body.style.overflow = ""; }
  $("navOrders").addEventListener("click", openOrders);
  $("ordersClose").addEventListener("click", closeOrders);
  $("ordersSheet").addEventListener("click", function (e) { if (e.target === this) closeOrders(); });

  /* ---------- Owner gate ---------- */
  function openOwner() { $("ownerSheet").hidden = false; document.body.style.overflow = "hidden"; setTimeout(function () { $("ownerCode").focus(); }, 50); }
  function closeOwner() { $("ownerSheet").hidden = true; document.body.style.overflow = ""; $("ownerError").hidden = true; $("ownerCode").value = ""; }
  $("ownerLink").addEventListener("click", openOwner);
  $("ownerClose").addEventListener("click", closeOwner);
  $("ownerSheet").addEventListener("click", function (e) { if (e.target === this) closeOwner(); });
  $("ownerForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (sha256Sync($("ownerCode").value) === ownerHash) {
      closeOwner();
      renderDashboard();
      $("dashboard").hidden = false;
      document.body.style.overflow = "hidden";
    } else {
      $("ownerError").hidden = false;
    }
  });
  $("dashExit").addEventListener("click", function () {
    $("dashboard").hidden = true;
    document.body.style.overflow = "";
  });

  /* ---------- Dashboard ---------- */
  function renderDashboard() {
    var itemsToMake = 0, waiting = 0;
    orders.forEach(function (o) {
      if (o.status < 3) o.items.forEach(function (i) { itemsToMake += i.qty; });
      if (o.status === 2) waiting++;
    });
    $("statOrders").textContent = orders.length;
    $("statItems").textContent = itemsToMake;
    $("statWaiting").textContent = waiting;

    var wrap = $("dashOrders");
    wrap.innerHTML = "";
    $("dashEmpty").hidden = orders.length > 0;
    orders.forEach(function (o) {
      var card = document.createElement("div");
      card.className = "dash-order";
      var actions = STATUSES.map(function (s, i) {
        return '<button type="button" class="status-btn' + (o.status === i ? " current" : "") + '" data-ref="' + o.ref + '" data-status="' + i + '">' + s + "</button>";
      }).join("");
      card.innerHTML =
        '<div class="order-top"><span class="order-ref mono">' + o.ref + "</span>" +
        '<span class="order-meta">' + timeStr(o.placed) + " · " + esc(o.time) + "</span></div>" +
        '<p class="order-items">' + o.items.map(function (i) { return i.qty + " × " + esc(i.name); }).join(", ") + "</p>" +
        '<p class="order-items">' + esc(o.name) + " · " + esc(o.phone) + (o.note ? " · Note: " + esc(o.note) : "") + "</p>" +
        '<div class="dash-order-actions">' + actions + "</div>";
      wrap.appendChild(card);
    });
    wrap.querySelectorAll("[data-status]").forEach(function (b) {
      b.addEventListener("click", function () {
        var o = orders.filter(function (x) { return x.ref === b.getAttribute("data-ref"); })[0];
        if (o) {
          o.status = parseInt(b.getAttribute("data-status"), 10);
          if (o._timer) { clearTimeout(o._timer); o._timer = null; }
          if (o.status < 2) scheduleAdvance(o);
          renderDashboard(); renderOrders();
        }
      });
    });

    var menuWrap = $("dashMenu");
    menuWrap.innerHTML = "";
    MENU.forEach(function (m) {
      var row = document.createElement("div");
      row.className = "dash-menu-row";
      row.innerHTML = "<span>" + esc(m.name) + ' <span class="order-meta">· ' + esc(catLabel(m.cat)) + "</span></span>";
      var t = document.createElement("button");
      t.type = "button";
      t.className = "toggle";
      t.setAttribute("role", "switch");
      t.setAttribute("aria-checked", soldOut[m.id] ? "false" : "true");
      t.setAttribute("aria-label", m.name + " available");
      t.addEventListener("click", function () {
        soldOut[m.id] = !soldOut[m.id];
        if (soldOut[m.id] && cart[m.id]) { delete cart[m.id]; updateCartBadge(); renderCart(); }
        t.setAttribute("aria-checked", soldOut[m.id] ? "false" : "true");
        renderMenu();
        toast(soldOut[m.id] ? m.name + " marked sold out" : m.name + " back on the menu");
      });
      row.appendChild(t);
      menuWrap.appendChild(row);
    });
  }

  /* Change owner access code */
  $("codeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var cur = $("codeCurrent").value, nw = $("codeNew").value;
    $("codeOk").hidden = true;
    if (sha256Sync(cur) !== ownerHash) {
      $("codeError").textContent = "The current code does not match.";
      $("codeError").hidden = false;
      return;
    }
    if (nw.length < 4) {
      $("codeError").textContent = "The new code needs at least 4 characters.";
      $("codeError").hidden = false;
      return;
    }
    $("codeError").hidden = true;
    ownerHash = sha256Sync(nw);
    $("codeCurrent").value = ""; $("codeNew").value = "";
    $("codeOk").hidden = false;
    toast("Owner access code changed");
  });

  /* ---------- Drawer wiring ---------- */
  $("cartBtn").addEventListener("click", openDrawer);
  $("drawerClose").addEventListener("click", closeDrawer);
  $("scrim").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeDrawer(); closeOrders(); closeOwner(); }
  });

  /* ---------- Scrollytelling: one continuous pour ---------- */
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var stage = $("beanStage");
  var bloom = document.querySelector(".mega-bloom");
  var dripperFig = document.querySelector(".dripper-fig");

  /* The pour is ONE SVG path spanning scenes 1-3, measured from the live
     layout: it leaves the bottom of the hero vessel, crosses the scene 1->2
     seam, lands in the dripper cone, runs down through the server, crosses
     the scene 2->3 seam and ends in the finale cup. It is always fully
     drawn — scroll only animates the bean and the headline. */
  var pourWrap = $("pourWrap");
  var pourSvg = $("pourSvg");
  function smoothPath(pts) {
    var d = "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += "C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + "," + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) +
           " " + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + "," + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) +
           " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    return d;
  }
  /* Where a point of the dripper photo actually renders: the img is cropped
     with object-fit:cover and object-position:77% 50%, so the cone's axis
     (source x = 0.495, where the kettle stream lands) is NOT at the box's
     47.5% mark except by luck. Compute it from the natural size. */
  function photoPoint(img, fx, fy) {
    var r = img.getBoundingClientRect();
    var nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh || r.width < 1) return null;
    var scale = Math.max(r.width / nw, r.height / nh);
    var rw = nw * scale, rh = nh * scale;
    var ox = (r.width - rw) * 0.77, oy = (r.height - rh) * 0.5;
    return [r.left + ox + fx * rw, r.top + oy + fy * rh];
  }

  function layoutPour() {
    if (!pourWrap || !pourSvg || !dripperFig) return;
    var vessel = document.querySelector(".vessel-wrap");
    var finaleStage = document.querySelector(".finale-stage");
    var scene2 = $("bloom"), scene3 = $("finale");
    if (!vessel || !finaleStage || !scene2 || !scene3) return;
    var wrap = pourWrap.getBoundingClientRect();
    if (wrap.width < 10 || wrap.height < 10) return;
    var v = vessel.getBoundingClientRect();
    var f = dripperFig.getBoundingClientRect();
    var t = finaleStage.getBoundingClientRect();
    function rel(x, y) { return [x - wrap.left, y - wrap.top]; }
    /* Start embedded in the vessel's dark base so the stream can never
       read as detached from it. */
    var a = rel(v.left + v.width / 2, v.bottom - 16);
    /* Cone axis from the rendered photo; fall back to box fractions until
       the image has loaded. */
    var dripperImg = dripperFig.querySelector("img");
    var cAbs = dripperImg ? photoPoint(dripperImg, 0.495, 0.145) : null;
    var dAbs = dripperImg ? photoPoint(dripperImg, 0.495, 0.995) : null;
    if (!cAbs) { cAbs = [f.left + 0.475 * f.width, f.top + 0.145 * f.height]; dAbs = [cAbs[0], f.bottom - 4]; }
    var c = rel(cAbs[0], cAbs[1]);                               /* into the dripper cone */
    var dEnd = rel(dAbs[0], dAbs[1]);                            /* out of the server */
    var entry = [c[0], f.top - wrap.top - 4];                    /* pins the in-figure run vertical */
    var seam1 = scene2.getBoundingClientRect().top - wrap.top;
    var seam2 = scene3.getBoundingClientRect().top - wrap.top;
    var fin = rel(t.left + 0.5 * t.width, t.top + 0.38 * t.height); /* the finale cup */
    var pts;
    if (wrap.width > 1020) {
      /* Desktop: side copy sits right of the vessel and left of the dripper
         run, so the pour falls almost straight, pinned vertical through
         the dripper figure. */
      var a2 = [a[0], a[1] + 110];
      var b = [a[0] + (c[0] - a[0]) * 0.5, seam1];                /* crossing seam 1->2 */
      var e = [dEnd[0], seam2];                                   /* crossing seam 2->3 */
      pts = [a, a2, b, entry, c, dEnd, e, fin];
    } else {
      /* Stacked layouts: text blocks sit directly under the vessel and the
         dripper, so after a short straight drop the pour steps out to the
         right gutter, crosses each seam there, and curves back to the
         cone and the cup. */
      var gx = wrap.width - 14;
      var a2m = [a[0], a[1] + 80];
      var g0 = [gx, a[1] + 300];
      var g1 = [gx, seam1];                                       /* crossing seam 1->2 */
      var mid = [gx, dEnd[1] + (seam2 - dEnd[1]) * 0.45];
      var cross = [gx, seam2];                                    /* crossing seam 2->3 */
      pts = [a, a2m, g0, g1, entry, c, dEnd, mid, cross, fin];
    }
    var d = smoothPath(pts);
    pourSvg.setAttribute("viewBox", "0 0 " + wrap.width.toFixed(1) + " " + wrap.height.toFixed(1));
    ["pourHalo", "pourBase", "pourFlow"].forEach(function (id) {
      var p = $(id);
      if (p) p.setAttribute("d", d);
    });
  }

  function onScroll() {
    var y = window.scrollY || 0;
    var vh = window.innerHeight;
    /* Bean splits as the first screen scrolls away. */
    if (stage) {
      var p = Math.min(1, Math.max(0, y / (vh * 0.85)));
      var l = stage.querySelector(".bean-half-l");
      var r = stage.querySelector(".bean-half-r");
      var fall = $("beanFall");
      if (l && r) {
        l.style.transform = "translateX(" + (-50 - p * 17) + "%) rotate(" + (-p * 15) + "deg)";
        r.style.transform = "translateX(" + (-50 + p * 17) + "%) rotate(" + (p * 15) + "deg)";
      }
      if (fall) fall.style.opacity = p > 0.25 && p < 0.95 ? String(Math.min(1, (p - 0.25) * 3)) : "0";
    }
    /* "LET IT BLOOM" rises into place */
    if (bloom) {
      var b = bloom.getBoundingClientRect();
      if (b.top < vh * 0.94) bloom.classList.add("in");
    }
  }

  layoutPour();
  window.addEventListener("resize", layoutPour);
  window.addEventListener("load", layoutPour);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutPour);
  if (reduced) {
    if (bloom) bloom.classList.add("in");
  } else {
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { onScroll(); ticking = false; }); }
    }, { passive: true });
    onScroll();
    if (bloom && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { bloom.classList.add("in"); io.disconnect(); } });
      }, { threshold: 0.15 });
      io.observe(bloom);
    }
  }

  var floatBtn = $("floatBtn");
  if (floatBtn) floatBtn.addEventListener("click", function () {
    var menu = $("menu");
    if (menu) menu.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  });

  renderTabs();
  renderMenu();
  updateCartBadge();
})();
