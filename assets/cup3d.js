/* Restore — the hero cup: a real-time 3D ceramic cup of coffee (Three.js),
   floating over the barista photo. Slow turn, drag to spin, steam rising.
   Loads lazily and quietly does nothing if WebGL or the CDN is unavailable. */
(function () {
  "use strict";
  var canvas = document.getElementById("gl");
  var stage = document.getElementById("heroStage");
  if (!canvas || !stage) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function loadThree(cb) {
    if (window.THREE) return cb();
    var s = document.createElement("script");
    s.src = "assets/three.min.js";
    s.onload = cb;
    s.onerror = function () { canvas.style.display = "none"; };
    document.head.appendChild(s);
  }

  /* Start only when the hero is near the screen, so the page opens fast. */
  var started = false;
  var io = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting && !started) {
      started = true;
      loadThree(init);
      io.disconnect();
    }
  }, { rootMargin: "200px" });
  io.observe(stage);

  function init() {
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    } catch (e) {
      canvas.style.display = "none";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 1.9, 7.4);
    camera.lookAt(0, 0.1, 0);

    scene.add(new THREE.HemisphereLight(0xfff6e8, 0x4a3826, 0.85));
    var key = new THREE.DirectionalLight(0xffffff, 0.95);
    key.position.set(3.5, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -4; key.shadow.camera.right = 4;
    key.shadow.camera.top = 4; key.shadow.camera.bottom = -4;
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xcfe0bd, 0.35);
    rim.position.set(-4, 2, -3);
    scene.add(rim);

    var ceramic = new THREE.MeshStandardMaterial({ color: 0xf3ecdd, roughness: 0.32, metalness: 0.02 });
    var ceramicIn = new THREE.MeshStandardMaterial({ color: 0xe9dfca, roughness: 0.45, side: THREE.BackSide });
    var coffeeMat = new THREE.MeshStandardMaterial({ color: 0x4a2a15, roughness: 0.22 });
    var cremaMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.35 });
    var beanMat = new THREE.MeshStandardMaterial({ color: 0x38220f, roughness: 0.5 });
    var leafMat = new THREE.MeshStandardMaterial({ color: 0x476b3a, roughness: 0.6 });

    var cup = new THREE.Group();

    /* Cup body — lathe profile */
    var pts = [];
    pts.push(new THREE.Vector2(0.0, -1.0));
    pts.push(new THREE.Vector2(0.52, -1.0));
    pts.push(new THREE.Vector2(0.68, -0.88));
    pts.push(new THREE.Vector2(0.82, -0.35));
    pts.push(new THREE.Vector2(0.9, 0.3));
    pts.push(new THREE.Vector2(0.94, 0.68));
    var body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), ceramic);
    body.castShadow = true;
    cup.add(body);
    var inner = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), ceramicIn);
    inner.scale.set(0.97, 0.99, 0.97);
    cup.add(inner);

    /* Coffee + crema ring */
    var coffee = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), coffeeMat);
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.6;
    cup.add(coffee);
    var crema = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.85, 40), cremaMat);
    crema.rotation.x = -Math.PI / 2;
    crema.position.y = 0.605;
    cup.add(crema);
    var heart = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), new THREE.MeshStandardMaterial({ color: 0xcfa96f, roughness: 0.4 }));
    heart.rotation.x = -Math.PI / 2;
    heart.position.set(0.08, 0.606, 0.05);
    heart.scale.set(1, 1.25, 1);
    cup.add(heart);

    /* Handle */
    var handle = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.085, 16, 36, Math.PI), ceramic);
    handle.position.set(0.98, 0.05, 0);
    handle.rotation.z = -Math.PI / 2;
    handle.castShadow = true;
    cup.add(handle);

    /* Saucer */
    var sPts = [];
    sPts.push(new THREE.Vector2(0.0, -1.14));
    sPts.push(new THREE.Vector2(0.62, -1.13));
    sPts.push(new THREE.Vector2(1.02, -1.07));
    sPts.push(new THREE.Vector2(1.26, -0.98));
    sPts.push(new THREE.Vector2(1.38, -0.89));
    var saucer = new THREE.Mesh(new THREE.LatheGeometry(sPts, 48), ceramic);
    saucer.castShadow = true;
    saucer.receiveShadow = true;
    cup.add(saucer);

    /* Coffee beans resting on the saucer */
    [[-0.8, -1.0, 0.4, 0.6], [-0.58, -0.99, 0.7, 2.1], [0.86, -1.0, 0.48, 1.2]].forEach(function (b) {
      var bean = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), beanMat);
      bean.scale.set(1, 0.62, 0.78);
      bean.position.set(b[0], b[1], b[2]);
      bean.rotation.y = b[3];
      bean.castShadow = true;
      cup.add(bean);
    });

    /* A single yerba leaf on the saucer — the mate in the name */
    var leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), leafMat);
    leaf.scale.set(1.5, 0.12, 0.55);
    leaf.position.set(0.42, -1.0, 0.8);
    leaf.rotation.y = -0.7;
    cup.add(leaf);

    cup.scale.setScalar(0.88);
    cup.position.y = 0.15;
    scene.add(cup);

    /* Soft shadow catcher */
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.16;
    ground.receiveShadow = true;
    scene.add(ground);

    /* Steam — soft sprites rising and fading */
    function steamTexture() {
      var c = document.createElement("canvas");
      c.width = c.height = 64;
      var g = c.getContext("2d");
      var grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, "rgba(255,255,255,0.85)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    }
    var steamTex = steamTexture();
    var wisps = [];
    for (var i = 0; i < 14; i++) {
      var mat = new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false });
      var sp = new THREE.Sprite(mat);
      var seed = Math.random();
      sp.userData = { seed: seed, x: (Math.random() - 0.5) * 0.7, z: (Math.random() - 0.5) * 0.7, speed: 0.14 + Math.random() * 0.12 };
      sp.position.set(sp.userData.x, 0.8, sp.userData.z);
      scene.add(sp);
      wisps.push(sp);
    }

    /* Sizing */
    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize", resize);

    /* Drag to spin */
    var dragging = false, lastX = 0, velocity = 0.0035, targetTilt = 0;
    canvas.addEventListener("pointerdown", function (e) {
      dragging = true; lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      lastX = e.clientX;
      velocity = dx * 0.00045;
      cup.rotation.y += dx * 0.012;
      targetTilt = Math.max(-0.16, Math.min(0.16, dx * 0.002));
    });
    function endDrag() { dragging = false; targetTilt = 0; }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    var visible = true;
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0.05 }).observe(stage);

    var clock = new THREE.Clock();
    function frame() {
      requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      var t = clock.getElapsedTime();
      if (!dragging) {
        velocity += (0.0035 - velocity) * 0.02;
        cup.rotation.y += velocity;
      }
      cup.rotation.x += (targetTilt - cup.rotation.x) * 0.08;
      cup.position.y = 0.15 + Math.sin(t * 0.9) * 0.045;
      wisps.forEach(function (sp) {
        var u = sp.userData;
        var life = (t * u.speed + u.seed) % 1;
        sp.position.y = 0.8 + life * 1.5;
        sp.position.x = u.x + Math.sin(t * 0.8 + u.seed * 9) * 0.12 * life;
        var s = 0.3 + life * 0.7;
        sp.scale.set(s, s, 1);
        sp.material.opacity = Math.sin(life * Math.PI) * 0.26;
      });
      renderer.render(scene, camera);
    }

    if (reduced) {
      cup.rotation.y = -0.6;
      renderer.render(scene, camera);
    } else {
      frame();
    }
  }
})();
