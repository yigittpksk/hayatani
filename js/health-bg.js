/* Hareketli arka plan: tüm ekrana dengeli dağılmış (kenarlar daha dolgun), yukarıdan aşağıya nazikçe süzülen simgeler */
(function () {
  const c = document.createElement("canvas"), x = c.getContext("2d");
  c.setAttribute("aria-hidden", "true");
  c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:.17";
  document.body.prepend(c);

  const resimler = [1, 2, 3, 4].map(n => {
    const i = new Image();
    i.src = `img/arkaplan/${n}.png`;
    return i;
  });

  /* 24 parçayı ekranın tamamına dengeli dağıt (sol/sağ yanlar biraz daha yoğun, orta da boş kalmaz) */
  const parcalar = Array.from({ length: 24 }, (_, i) => {
    let xKonum;
    if (i < 8) xKonum = 0.02 + (i / 8) * 0.20 + Math.random() * 0.02;       /* sol yan: %2 - %24 */
    else if (i < 16) xKonum = 0.76 + ((i - 8) / 8) * 0.20 + Math.random() * 0.02; /* sağ yan: %76 - %98 */
    else xKonum = 0.25 + ((i - 16) / 8) * 0.48 + Math.random() * 0.03;      /* orta alan: %25 - %76 */

    return {
      x: xKonum,
      y: Math.random(),
      tur: i % 6,
      hiz: 0.00010 + Math.random() * 0.00022
    };
  });

  const boyut = () => { c.width = innerWidth; c.height = innerHeight; };
  addEventListener("resize", boyut);
  boyut();

  const dur = matchMedia("(prefers-reduced-motion: reduce)").matches;
  (function ciz() {
    x.clearRect(0, 0, c.width, c.height);
    c.style.filter = document.querySelector("#theme")?.checked ? "invert(1)" : "none";
    x.strokeStyle = "#142646";
    x.lineWidth = 2.8;

    parcalar.forEach(p => {
      /* Yukarıdan aşağıya süzülüş */
      if (!dur) p.y = p.y > 1.1 ? -0.1 : p.y + p.hiz;
      const a = p.x * c.width;
      const b = p.y * c.height;

      if (p.tur < 4) {
        const r = resimler[p.tur];
        if (r.naturalWidth) x.drawImage(r, a, b, 52, 52 * r.naturalHeight / r.naturalWidth);
        return;
      }
      x.beginPath();
      if (p.tur === 4) {
        x.moveTo(a, b + 16); x.lineTo(a + 32, b + 16);
        x.moveTo(a + 16, b); x.lineTo(a + 16, b + 32);
      } else {
        [[0,0],[18,0],[26,-16],[34,20],[44,-9],[52,0],[72,0]]
          .forEach(([u, v], k) => (k ? x.lineTo(a + u, b + v) : x.moveTo(a + u, b + v)));
      }
      x.stroke();
    });
    requestAnimationFrame(ciz);
  })();
})();
