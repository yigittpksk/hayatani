const $ = s => document.querySelector(s);

/* Metin düz yazı ya da [Türkçe, İngilizce] çifti olabilir */
const yaz = (e, t) => {
  if (Array.isArray(t)) {
    e.replaceChildren(...t.map((x, i) => {
      const s = document.createElement("span");
      s.className = i ? "en" : "tr";
      s.textContent = x;
      return s;
    }));
  } else {
    e.textContent = t || "";
  }
  return e;
};

const el = (tag, t, cls) => {
  const e = yaz(document.createElement(tag), t);
  if (cls) e.className = cls;
  return e;
};

/* 0. Tercihleri Hatırlama (localStorage: Koyu Tema ve TR/EN Dil) */
(function tercihler() {
  const tema = $("#theme");
  const dil = $("#lang");
  const dilGuncelle = () => {
    document.documentElement.lang = dil?.checked ? "en" : "tr";
  };
  try {
    if (tema && localStorage.getItem("hayatani_theme") === "dark") tema.checked = true;
    if (dil && localStorage.getItem("hayatani_lang") === "en") dil.checked = true;
  } catch {}
  dilGuncelle();

  tema?.addEventListener("change", () => {
    try { localStorage.setItem("hayatani_theme", tema.checked ? "dark" : "light"); } catch {}
  });
  dil?.addEventListener("change", () => {
    dilGuncelle();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    try { localStorage.setItem("hayatani_lang", dil.checked ? "en" : "tr"); } catch {}
  });
})();

/* Mobilde menü linkine tıklayınca hamburger menüyü kapat */
document.querySelectorAll(".menu a").forEach(a => {
  a.addEventListener("click", () => {
    const toggle = $("#menu-toggle");
    if (toggle) toggle.checked = false;
  });
});

/* 1. Resmi Türk Kızılay 16:9 eğitim videoları (istek üzerine yüklenir) */
const kapatanlar = [];
document.querySelectorAll(".video-alani").forEach(alan => {
  const id = alan.dataset.video;
  if (!id) return;
  const goster = ["▶ Resmi Eğitim Videosunu İzle", "▶ Watch Official Training Video"];
  const b = el("button", goster, "btn ikincil");
  b.type = "button";
  let video = null;
  let kaynak = null;

  const kapat = () => {
    if (video) video.remove();
    if (kaynak) kaynak.remove();
    video = null;
    kaynak = null;
    yaz(b, goster);
  };

  b.onclick = () => {
    if (video) return kapat();
    video = document.createElement("iframe");
    video.src = "https://www.youtube-nocookie.com/embed/" + id + "?rel=0";
    video.allowFullscreen = true;
    video.loading = "lazy";
    video.title = alan.dataset.baslik || "Türk Kızılay İlk Yardım Eğitim Videosu";
    video.referrerPolicy = "strict-origin-when-cross-origin";
    kaynak = el("span", ["Kaynak: Türk Kızılay Resmi YouTube Kanalı", "Source: Turkish Red Crescent Official YouTube Channel"], "video-kaynak");
    alan.append(video, kaynak);
    yaz(b, ["✕ Videoyu Gizle", "✕ Hide Video"]);
  };

  alan.append(b);
  kapatanlar.push(kapat);
});

document.querySelectorAll('input[name="tab"]').forEach(t =>
  t.addEventListener("change", () => kapatanlar.forEach(k => k()))
);

/* 2. Acil Durum Hızlı Karar Asistanı + Sesli Oku (Web Speech API) */
(function asistan() {
  const kutu = $("#asistanKutu");
  if (!kutu) return;

  const ADIMLAR = {
    baslangic: {
      soru: ["Kişi seslendiğinizde veya omzuna dokunduğunuzda tepki veriyor mu?", "Does the person respond when you tap their shoulders and shout?"],
      secenekler: [
        { metin: ["Hayır, bilinci kapalı / tepkisiz", "No, unconscious / unresponsive"], hedef: "solunum" },
        { metin: ["Evet, bilinci açık — boğuluyor / nefes alamıyor", "Yes, awake — choking / cannot breathe"], hedef: "sonuc_heimlich" },
        { metin: ["Evet, bilinci açık — şiddetli kanaması var", "Yes, awake — severe bleeding"], hedef: "sonuc_kanama" },
        { metin: ["Evet, bilinci açık — ısı yanığı oluştu", "Yes, awake — thermal burn"], hedef: "sonuc_yanik" },
        { metin: ["Evet, bilinci açık — kırık, çıkık veya burkulma şüphesi", "Yes, awake — suspected fracture or sprain"], hedef: "sonuc_kirik" },
        { metin: ["Evet, bilinci açık — zehirlenme şüphesi var", "Yes, awake — suspected poisoning"], hedef: "sonuc_zehirlenme" }
      ]
    },
    solunum: {
      soru: ["10 saniye boyunca göğüs hareketini dinleyin: Kişi normal nefes alıyor mu?", "Check chest rise for 10 seconds: Is the person breathing normally?"],
      secenekler: [
        { metin: ["Hayır, normal solunumu yok", "No, not breathing normally"], hedef: "sonuc_cpr" },
        { metin: ["Evet, normal nefes alıyor (Bayılma / Koma)", "Yes, breathing normally (Fainting / Coma)"], hedef: "sonuc_koma" }
      ]
    },
    sonuc_cpr: {
      sonuc: true,
      baslik: ["Acil: 112'yi Aratın ve Kalp Masajına (CPR) Başlayın", "Emergency: Call 112 and Start CPR Immediately"],
      maddeler: [
        ["Kişiyi düz ve sert bir zemine sırtüstü yatırın.", "Place the person flat on their back on a firm surface."],
        ["Göğüs ortasına dik kollarla 5 cm derinlikte, dakikada 100–120 hızla 30 bası yapın.", "Push hard and fast at the chest center (5 cm deep, 100–120/min) for 30 compressions."],
        ["Eğitimliyseniz 2 suni solunum verin; 112 gelene kadar kesintisiz devam edin.", "Give 2 rescue breaths if trained and continue without interruption until 112 arrives."],
        ["Bebeklerde (0–1 yaş) avuç yerine 2 parmakla göğüs basısı uygulanır.", "For infants (0–1 yr), use 2 fingers instead of the palm for chest compressions."]
      ],
      sekme: "t2"
    },
    sonuc_koma: {
      sonuc: true,
      baslik: ["112'yi Arayın ve Koma (Yan Yatış) Pozisyonu Verin", "Call 112 and Place in the Recovery Position"],
      maddeler: [
        ["Hava yolunun açık kalması için kişiyi dikkatlice yan yatırın.", "Gently roll the person onto their side to keep the airway open."],
        ["Kısa süreli bayılma ise sırtüstü yatırıp ayakları 30 cm kaldırın ve ortamı havalandırın.", "For simple fainting, lay flat, elevate legs 30 cm, and provide fresh air."],
        ["Ağzına kesinlikle su, kolonya veya herhangi bir cisim vermeyin.", "Never give water, cologne, or place any object into their mouth."]
      ],
      sekme: "t6"
    },
    sonuc_heimlich: {
      sonuc: true,
      baslik: ["Tam Tıkanma: 5 Sırt Vuruşu + 5 Heimlich Manevrası", "Complete Choking: 5 Back Blows + 5 Abdominal Thrusts"],
      maddeler: [
        ["Kişi öksürebiliyorsa müdahale etmeyin, öksürmeye teşvik edin.", "If they can cough forcefully, do not intervene—encourage coughing."],
        ["Konuşamıyor ve nefes alamıyorsa öne eğip iki kürek kemiği arasına 5 sırt vuruşu yapın.", "If unable to breathe or speak, lean forward and give 5 firm back blows."],
        ["Cisim çıkmazsa arkasına geçip göbek üstüne içe-yukarı 5 kez bastırın (Heimlich).", "If still blocked, perform 5 inward-upward abdominal thrusts above the navel."],
        ["Bebeklerde karına bası yapılmaz; 5 sırt vuruşu ve 2 parmakla 5 göğüs basısı uygulanır.", "For infants, never press the abdomen; give 5 back blows and 5 two-finger chest thrusts."]
      ],
      sekme: "t1"
    },
    sonuc_kanama: {
      sonuc: true,
      baslik: ["Doğrudan Baskı Uygulayın ve 112'yi Arayın", "Apply Direct Pressure and Call 112"],
      maddeler: [
        ["Yara üzerine temiz bir bezle sabit ve doğrudan baskı yapın.", "Press firmly and directly over the wound with a clean cloth."],
        ["İlk bez kanla dolarsa kaldırmadan üstüne yeni bez koyun.", "If soaked through, add another pad on top without removing the first."],
        ["Kırık şüphesi yoksa kanayan uzvu kalp seviyesinin üstüne kaldırın.", "Elevate the injured limb above heart level if no fracture is suspected."],
        ["Yaraya saplanmış cisimleri kesinlikle çıkarmayın.", "Never remove embedded objects from a wound."]
      ],
      sekme: "t4"
    },
    sonuc_yanik: {
      sonuc: true,
      baslik: ["15–20 Dakika Serin Akan Su Altında Soğutun", "Cool Under Running Water for 15–20 Minutes"],
      maddeler: [
        ["Yanık bölgeyi tazyiksiz, serin/ılık akan su altında 15–20 dakika tutun.", "Hold the burn under gentle, cool running tap water for 15–20 minutes."],
        ["Şişme başlamadan saat, yüzük ve bilezikleri nazikçe çıkarın.", "Remove rings, watches, and tight items before swelling begins."],
        ["Buz, diş macunu, yoğurt veya yağ sürmeyin; su kabarcıklarını patlatmayın.", "Never apply ice, toothpaste, yogurt, or oils; never pop blisters."],
        ["Geniş veya yüz/el/eklem yanıklarında 112'yi arayın.", "Call 112 for large burns or burns on the face, hands, or joints."]
      ],
      sekme: "t3"
    },
    sonuc_kirik: {
      sonuc: true,
      baslik: ["Uzvu Bulunduğu Pozisyonda Sabitleyin", "Immobilize the Limb in the Position Found"],
      maddeler: [
        ["Kırık veya çıkık şüphesi olan uzvu kesinlikle düzeltmeye / yerine oturtmaya çalışmayın.", "Never try to straighten or push a suspected broken or dislocated bone back in place."],
        ["Bir alt ve bir üst eklemi kapsayacak şekilde sert malzeme (atel) ve bezle sabitleyin.", "Splint the limb including the joint above and below using rigid padded support."],
        ["Şişliği azaltmak için beze sarılı soğuk kompres uygulayın; açık kırıkta yarayı temiz bezle örtün.", "Apply cloth-wrapped cold pack for swelling; cover open wounds loosely with sterile gauze."]
      ],
      sekme: "t5"
    },
    sonuc_zehirlenme: {
      sonuc: true,
      baslik: ["112 ve 114 UZEM'i Arayın — Kişiyi Asla Kusturmayın", "Call 112 / Poison Control — Never Induce Vomiting"],
      maddeler: [
        ["Solunum yolu zehirlenmesinde (gaz/duman) kişiyi hemen temiz havaya çıkarın.", "In gas or smoke inhalation, move the person to fresh air immediately."],
        ["112 veya 114 Ulusal Zehir Danışma Merkezi'ni arayıp alınan maddenin ambalajını ve saatini bildirin.", "Call 112 or Poison Control (114) and report the substance packaging and time."],
        ["Kimyasal veya ilaç zehirlenmesinde kişiyi kesinlikle kusturmayın; süt, yoğurt veya tuzlu su içirmeyin.", "Never induce vomiting or give milk, yogurt, or saltwater in chemical or drug poisoning."]
      ],
      sekme: "t8"
    }
  };

  const sus = () => {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  };

  const ciz = anahtar => {
    sus();
    const veri = ADIMLAR[anahtar];
    kutu.replaceChildren();

    if (!veri.sonuc) {
      kutu.append(el("p", veri.soru, "asistan-soru"));
      const grup = el("div", "", "asistan-secenekler");
      veri.secenekler.forEach(s => {
        const b = el("button", s.metin, "asistan-btn");
        b.type = "button";
        b.onclick = () => ciz(s.hedef);
        grup.append(b);
      });
      kutu.append(grup);
      if (anahtar !== "baslangic") {
        const alt = el("div", "", "asistan-alt");
        const geri = el("button", ["← Başa Dön", "← Start Over"], "btn ikincil");
        geri.type = "button";
        geri.onclick = () => ciz("baslangic");
        alt.append(geri);
        kutu.append(alt);
      }
      return;
    }

    const sonuc = el("div", "", "asistan-sonuc");
    sonuc.append(el("h4", veri.baslik, "asistan-sonuc-baslik"));
    const ul = document.createElement("ul");
    veri.maddeler.forEach(m => ul.append(el("li", m)));
    sonuc.append(ul);

    const alt = el("div", "", "asistan-alt");
    if ("speechSynthesis" in window) {
      const okuBtn = el("button", ["🔊 Sesli Oku", "🔊 Read Aloud"], "btn ikincil");
      okuBtn.type = "button";
      let okuyor = false;
      okuBtn.onclick = () => {
        if (okuyor) {
          sus();
          okuyor = false;
          yaz(okuBtn, ["🔊 Sesli Oku", "🔊 Read Aloud"]);
          return;
        }
        sus();
        const enMi = Boolean($("#lang")?.checked);
        const i = enMi ? 1 : 0;
        const metin = veri.baslik[i] + ". " + veri.maddeler.map(m => m[i]).join(" ");
        const u = new SpeechSynthesisUtterance(metin);
        u.lang = enMi ? "en-US" : "tr-TR";
        u.rate = 0.98;
        u.onend = u.onerror = () => {
          okuyor = false;
          yaz(okuBtn, ["🔊 Sesli Oku", "🔊 Read Aloud"]);
        };
        okuyor = true;
        yaz(okuBtn, ["⏹ Durdur", "⏹ Stop"]);
        speechSynthesis.speak(u);
      };
      alt.append(okuBtn);
    }

    if (veri.sekme) {
      const rehbereGit = el("button", ["Görsel Rehberde Aç →", "Open in Visual Guide →"], "btn");
      rehbereGit.type = "button";
      rehbereGit.onclick = () => {
        sus();
        const rad = $("#" + veri.sekme);
        if (rad) { rad.checked = true; rad.dispatchEvent(new Event("change")); }
        $("#rehber")?.scrollIntoView({ behavior: "smooth" });
      };
      alt.append(rehbereGit);
    }

    const sifirla = el("button", ["Yeni Durum Seç ↺", "Check Another Case ↺"], "btn ikincil");
    sifirla.type = "button";
    sifirla.onclick = () => ciz("baslangic");
    alt.append(sifirla);

    kutu.append(sonuc, alt);
  };

  ciz("baslangic");
})();

/* 3. Canlı CPR Ritim Metronomu (100-120 BPM) */
(function cprMetronom() {
  const baslatBtn = $("#cprBaslat");
  const sifirlaBtn = $("#cprSifirla");
  const halka = $("#cprHalka");
  const sayiEl = $("#cprSayi");
  const durumEl = $("#cprDurum");
  const sesKutusu = $("#cprSes");
  const hizBtnler = document.querySelectorAll(".cpr-hiz-btn");
  if (!baslatBtn || !halka) return;

  let bpm = 110;
  let calisiyor = false;
  let sayac = 0;
  let zamanlayici = null;
  let audioCtx = null;

  const bip = vurgulu => {
    if (!sesKutusu?.checked) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = vurgulu ? 880 : 620;
      gain.gain.setValueAtTime(0.14, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.08);
    } catch {}
  };

  const vurusYap = () => {
    sayac = (sayac % 30) + 1;
    sayiEl.textContent = sayac + " / 30";
    halka.classList.add("vurus");
    setTimeout(() => halka.classList.remove("vurus"), 120);
    const sonVurus = sayac === 30;
    bip(sonVurus);
    if (sonVurus) {
      yaz(durumEl, ["30 bası tamamlandı — eğitimliyseniz 2 suni solunum verin.", "30 compressions done — give 2 rescue breaths if trained."]);
    } else {
      yaz(durumEl, [bpm + " BPM ritimde sert ve dik bası uygulayın.", "Push hard and straight at " + bpm + " BPM."]);
    }
  };

  const durdur = () => {
    calisiyor = false;
    clearInterval(zamanlayici);
    zamanlayici = null;
    yaz(baslatBtn, ["▶ Ritmi Başlat", "▶ Start Rhythm"]);
  };

  const baslat = () => {
    calisiyor = true;
    yaz(baslatBtn, ["⏸ Duraklat", "⏸ Pause"]);
    vurusYap();
    zamanlayici = setInterval(vurusYap, Math.round(60000 / bpm));
  };

  baslatBtn.onclick = () => (calisiyor ? durdur() : baslat());

  sifirlaBtn.onclick = () => {
    durdur();
    sayac = 0;
    sayiEl.textContent = "0 / 30";
    yaz(durumEl, ["Başlat'a basarak 100–120 BPM kalp masajı ritmini takip edin.", "Press Start to follow the 100–120 BPM chest compression rhythm."]);
  };

  hizBtnler.forEach(btn => {
    btn.onclick = () => {
      bpm = Number(btn.dataset.bpm) || 110;
      hizBtnler.forEach(x => x.classList.toggle("aktif", x === btn));
      if (calisiyor) {
        clearInterval(zamanlayici);
        zamanlayici = setInterval(vurusYap, Math.round(60000 / bpm));
      }
    };
  });
})();

/* 4. Adım Adım Kısa Test (Tek tek ilerler, yanlışsa doğrusunu gösterir, bitince Skor verir) */
(function adimAdimTest() {
  const kutu = $("#quizKutu");
  if (!kutu) return;

  const SORULAR = [
    {
      soru: ["Konuşamayan, nefes alamayan ve ellerini boğazına götüren yetişkine ne yapılır?", "An adult cannot breathe or speak and clutches their throat. What should you do?"],
      secenekler: [
        ["A) Hemen bol su içirilir", "A) Give them plenty of water"],
        ["B) 5 sırt vuruşu ve 5 karına bası (Heimlich) uygulanır", "B) Give 5 back blows and 5 Heimlich thrusts"],
        ["C) Sırtüstü yatırılıp ayakları kaldırılır", "C) Lay flat and elevate legs"]
      ],
      dogru: 1,
      aciklama: ["Tam tıkanmada su verilmez; 5 sırt vuruşu ve 5 Heimlich karın basısı dönüşümlü uygulanır.", "Never give water in choking; alternate 5 back blows and 5 Heimlich thrusts."]
    },
    {
      soru: ["Trafik kazasında ilk yardımcının yapması gereken EN İLK işlem nedir?", "At a road accident, what is the VERY FIRST action for a first aider?"],
      secenekler: [
        ["A) Kendi ve olay yerinin güvenliğini sağlamak", "A) Ensure your own and scene safety"],
        ["B) Yaralıları hemen araçtan çıkarmak", "B) Immediately pull casualties from the car"],
        ["C) Yaralıya su ve yiyecek vermek", "C) Offer water and food to the injured"]
      ],
      dogru: 0,
      aciklama: ["K-B-K kuralına göre ilk adım her zaman kendi ve olay yerinin güvenliğini sağlamaktır.", "According to Protect-Alert-Care, scene safety always comes first."]
    },
    {
      soru: ["Kanayan yaradaki ilk temiz bez kanla dolarsa ne yapılmalıdır?", "If the first clean cloth on a bleeding wound soaks through, what should you do?"],
      secenekler: [
        ["A) İlk bez çıkarılıp yaraya kolonya dökülür", "A) Remove it and pour cologne on the wound"],
        ["B) İlk bez atılıp yara açık bırakılır", "B) Discard the pad and leave the wound open"],
        ["C) İlk bez kaldırılmadan üstüne yeni bez konup baskıya devam edilir", "C) Leave it in place, add a new pad on top, and keep pressing"]
      ],
      dogru: 2,
      aciklama: ["İlk bezi kaldırmak oluşan pıhtıyı bozar; üstüne yeni temiz bez koyup baskıya devam edilir.", "Removing the first cloth disturbs clotting; layer a fresh pad on top."]
    },
    {
      soru: ["Sıcak su yanığında ilk olarak ne uygulanmalıdır?", "What is the first aid step for a hot-water scald burn?"],
      secenekler: [
        ["A) Doğrudan buz bastırılır", "A) Apply ice directly"],
        ["B) 15–20 dk serin akan su altında tutulur", "B) Cool under running water for 15–20 minutes"],
        ["C) Diş macunu, salça veya yoğurt sürülür", "C) Apply toothpaste, tomato paste, or yogurt"]
      ],
      dogru: 1,
      aciklama: ["Serin akan su ısıyı dokudan güvenle uzaklaştırır; buz, diş macunu ve yoğurt hasarı artırır.", "Cool running water safely removes heat; ice, toothpaste, and yogurt worsen damage."]
    },
    {
      soru: ["Kol veya bacakta kırık şüphesi varsa doğru ilk yardım uygulaması hangisidir?", "What is the proper first aid for a suspected arm or leg fracture?"],
      secenekler: [
        ["A) Kemik elle düzeltilip yerine oturtulmaya çalışılır", "A) Straighten and push the bone back into place"],
        ["B) Bulunduğu pozisyonda bir alt ve bir üst eklemi içerecek şekilde sabitlenir", "B) Immobilize as found including the joints above and below"],
        ["C) Şişlik inmesi için sıcak su ile masaj yapılır", "C) Massage firmly with hot water"]
      ],
      dogru: 1,
      aciklama: ["Kırık uzuv düzeltilmeye çalışılmaz; bulunduğu pozisyonda atelle sabitlenir.", "Never try to realign a broken limb; splint it in the position found."]
    },
    {
      soru: ["0–1 yaş arası bir bebekte tam hava yolu tıkanmasında hangisi uygulanır?", "What is the correct response for complete choking in an infant (0–1 year)?"],
      secenekler: [
        ["A) Yetişkinlerdeki gibi karına yumrukla bası yapılır", "A) Perform adult abdominal thrusts"],
        ["B) Bebeğin ayaklarından tutulup baş aşağı sallanır", "B) Hold upside down by the ankles and shake"],
        ["C) 5 sırt vuruşu ve 2 parmakla 5 göğüs basısı uygulanır", "C) Give 5 gentle back blows and 5 two-finger chest thrusts"]
      ],
      dogru: 2,
      aciklama: ["Bebeklerde karına bası yapılmaz; 5 sırt vuruşu ve 2 parmakla 5 göğüs basısı uygulanır.", "Never press an infant's abdomen; alternate 5 back blows and 5 two-finger chest thrusts."]
    },
    {
      soru: ["Bayılan ve normal solunumu olan bir kişiye hangisi uygulanmalıdır?", "What should be done for someone who fainted and is breathing normally?"],
      secenekler: [
        ["A) Kolonya koklatılıp yüzüne soğuk su çarpılır", "A) Give cologne to smell and splash cold water"],
        ["B) Sırtüstü yatırılıp sıkan giysiler gevşetilir ve ayakları 30 cm kaldırılır", "B) Lay flat, loosen tight clothing, and elevate legs 30 cm"],
        ["C) Hemen oturtulup şekerli su içirilir", "C) Sit them upright immediately and give sugary water"]
      ],
      dogru: 1,
      aciklama: ["Kolonya ve su çarpma yanlıştır; ortam havalandırılır, sırtüstü yatırılıp ayaklar 30 cm kaldırılır.", "Cologne and splashing water are wrong; provide fresh air, lay flat, and elevate legs 30 cm."]
    },
    {
      soru: ["Burun kanamasında baş hangi pozisyonda tutulmalıdır?", "How should the head be positioned during a nosebleed?"],
      secenekler: [
        ["A) Baş hafifçe öne eğilip burun kanatlarına 5–10 dk baskı yapılır", "A) Lean slightly forward and pinch the soft nose for 5–10 minutes"],
        ["B) Baş geriye doğru yaslanıp burun içine pamuk tıkanır", "B) Tilt the head backward and stuff cotton inside"],
        ["C) Kişi sırtüstü yatırılıp ayakları yukarı kaldırılır", "C) Lay the person flat and elevate their legs"]
      ],
      dogru: 0,
      aciklama: ["Başı geriye eğmek kanın genze akmasına yol açar; hafifçe öne eğip burun kanatlarına baskı yapılır.", "Tilting back sends blood down the throat; lean slightly forward and pinch the soft nose."]
    },
    {
      soru: ["Nöbet geçiren veya bilinci kapanan kişinin ağzına cisim koymak doğru mudur?", "Is it right to place an object in the mouth of someone having a seizure?"],
      secenekler: [
        ["A) Evet, dilini ısırmaması için kaşık veya bez sıkıştırılır", "A) Yes, place a spoon or cloth so they don't bite their tongue"],
        ["B) Evet, çene zorla açılıp parmakla dili tutulur", "B) Yes, force the jaw open and hold the tongue"],
        ["C) Hayır, ağza hiçbir şey konmaz; başı korunur, nöbet bitince yan yatırılır", "C) No, never put anything in the mouth; protect the head and roll onto their side once safe"]
      ],
      dogru: 2,
      aciklama: ["Çeneyi zorlamak veya ağza cisim sokmak diş kırılmasına ve boğulmaya yol açar; baş korunur ve yan yatırılır.", "Forcing the jaw or inserting objects causes injury or choking; protect the head and use the recovery position."]
    },
    {
      soru: ["Temizlik maddesi veya kimyasal içen zehirlenme şüphelisine hangisi yapılmaz?", "What should NEVER be done for someone who swallowed a chemical or cleaning agent?"],
      secenekler: [
        ["A) 112 Acil veya 114 UZEM aranır", "A) Call 112 Emergency Services or 114 Poison Control"],
        ["B) Kişi zorla kusturulup süt veya yoğurt içirilir", "B) Force vomiting and give milk or yogurt"],
        ["C) İçilen maddenin ambalajı sağlık ekibi için saklanır", "C) Keep the product container for medical responders"]
      ],
      dogru: 1,
      aciklama: ["Kimyasal ve yakıcı maddelerde kusturmak yemek borusunu ikinci kez yakar; süt/yoğurt içirilmez, 112/114 aranır.", "Inducing vomiting burns the esophagus a second time; never give milk/yogurt, call 112/114."]
    }
  ];

  let sira = 0;
  let dogruSayisi = 0;

  const ciz = () => {
    kutu.replaceChildren();

    if (sira >= SORULAR.length) {
      const yuzde = Math.round((dogruSayisi / SORULAR.length) * 100);
      const sonuc = el("div", "", "quiz-sonuc");
      sonuc.append(
        el("h3", [`Skor: ${dogruSayisi} / ${SORULAR.length} (%${yuzde})`, `Score: ${dogruSayisi} / ${SORULAR.length} (${yuzde}%)`], "quiz-skor-deger"),
        el("p", dogruSayisi >= 8
          ? ["Harika! Temel ilk yardım adımlarına oldukça hakimsiniz.", "Great job! You have a strong grasp of basic first aid steps."]
          : ["İyi bir başlangıç! Görsel rehberi ve döner kartları inceleyip tekrar deneyebilirsiniz.", "Good start! Review the visual guide and flashcards, then try again."])
      );
      const tekrar = el("button", ["Testi Tekrar Çöz ↺", "Retake Quiz ↺"], "btn");
      tekrar.type = "button";
      tekrar.onclick = () => { sira = 0; dogruSayisi = 0; ciz(); };
      sonuc.append(tekrar);
      kutu.append(sonuc);
      return;
    }

    const s = SORULAR[sira];
    const ust = el("div", "", "quiz-ust");
    ust.append(
      el("span", [`Soru ${sira + 1} / ${SORULAR.length}`, `Question ${sira + 1} / ${SORULAR.length}`])
    );

    const bar = el("div", "", "quiz-bar");
    const barIc = el("div", "", "quiz-bar-ic");
    barIc.style.width = `${((sira + 1) / SORULAR.length) * 100}%`;
    bar.append(barIc);

    const baslik = el("p", s.soru, "quiz-soru");
    const liste = el("div", "", "quiz-secenekler");
    const geriBildirimAlani = el("div", "");
    const alt = el("div", "", "quiz-alt");

    const butonlar = s.secenekler.map((metin, idx) => {
      const b = el("button", metin, "quiz-secenek");
      b.type = "button";
      b.onclick = () => {
        butonlar.forEach(x => { x.disabled = true; });
        const bildirim = el("div", "", "alert " + (idx === s.dogru ? "success" : "error"));
        bildirim.append(el("span", idx === s.dogru ? "✓" : "!", "icon"));

        if (idx === s.dogru) {
          dogruSayisi++;
          b.classList.add("dogru");
          bildirim.append(el("p", ["Doğru! " + s.aciklama[0], "Correct! " + s.aciklama[1]]));
        } else {
          b.classList.add("yanlis");
          butonlar[s.dogru].classList.add("dogru");
          bildirim.append(el("p", ["Yanlış. Doğru cevap: " + s.secenekler[s.dogru][0] + " — " + s.aciklama[0], "Incorrect. Correct answer: " + s.secenekler[s.dogru][1] + " — " + s.aciklama[1]]));
        }
        geriBildirimAlani.replaceChildren(bildirim);

        const sonMu = sira === SORULAR.length - 1;
        const ileri = el("button", sonMu ? ["Skoru Gör →", "View Score →"] : ["Sonraki Soru →", "Next Question →"], "btn");
        ileri.type = "button";
        ileri.onclick = () => { sira++; ciz(); };
        alt.replaceChildren(ileri);
      };
      liste.append(b);
      return b;
    });

    kutu.append(ust, bar, baslik, liste, geriBildirimAlani, alt);
  };

  ciz();
})();

/* 5. Yakınındaki Sağlık Kurumları Haritası (Leaflet + OpenStreetMap Overpass API) */
let harita, katman;
const konumBtn = $("#konumBtn");
if (konumBtn) {
  konumBtn.onclick = () => {
    const durum = $("#durum");
    if (!window.L || !navigator.geolocation) {
      yaz(durum, ["Harita açılamadı. Tarayıcınızda konum desteği bulunmuyor.", "Map unavailable in this browser."]);
      return;
    }
    yaz(durum, ["Konumunuz alınıyor…", "Getting your location…"]);
    navigator.geolocation.getCurrentPosition(async p => {
      const { latitude: lat, longitude: lon } = p.coords;
      $("#map").hidden = false;
      if (!harita) {
        harita = L.map("map");
        const esri = (ad, secenek = {}) => L.tileLayer(
          `https://server.arcgisonline.com/ArcGIS/rest/services/${ad}/MapServer/tile/{z}/{y}/{x}`,
          { attribution: "Tiles © Esri", maxZoom: 19, ...secenek }
        );
        const sade = L.layerGroup([
          esri("Canvas/World_Light_Gray_Base", { maxNativeZoom: 16 }),
          esri("Canvas/World_Light_Gray_Reference", { maxNativeZoom: 16 })
        ]).addTo(harita);

        L.control.layers({
          "Sade": sade,
          "Sokak": esri("World_Street_Map"),
          "Uydu": esri("World_Imagery"),
          "OpenStreetMap": L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "© OpenStreetMap katkıcıları",
            referrerPolicy: "strict-origin-when-cross-origin"
          })
        }).addTo(harita);
        katman = L.layerGroup().addTo(harita);
      }

      harita.setView([lat, lon], 13);
      setTimeout(() => harita.invalidateSize(), 150);
      katman.clearLayers();
      $("#kurumlar").replaceChildren();
      L.circleMarker([lat, lon], { color: "#03b7d7", radius: 8, fillOpacity: 0.9 }).addTo(katman).bindPopup("Konumunuz / Your location");
      yaz(durum, ["Yakınınızdaki sağlık kurumları aranıyor…", "Searching health facilities near you…"]);

      try {
        const d = 0.09;
        const bbox = `${lon - d},${lat - d},${lon + d},${lat + d}`;
        const sorgular = ["hastane", "eczane", "sağlık merkezi", "hospital", "pharmacy"];
        const yanitlar = await Promise.all(
          sorgular.map(q =>
            fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${lat}&lon=${lon}&bbox=${bbox}&limit=15`)
              .then(res => (res.ok ? res.json() : { features: [] }))
              .catch(() => ({ features: [] }))
          )
        );

        const tur = {
          hospital: ["Hastane", "Hospital"],
          clinic: ["Sağlık Merkezi", "Health Center"],
          doctors: ["Muayenehane", "Clinic"],
          pharmacy: ["Eczane", "Pharmacy"]
        };
        const renkler = { hospital: "#c81e1e", clinic: "#244b85", doctors: "#ca8a04", pharmacy: "#0f8a6a" };

        const gorulen = new Set();
        const yerler = [];

        yanitlar.forEach(veri => {
          (veri.features || []).forEach(f => {
            const p = f.properties || {};
            const osmVal = p.osm_value || "";
            const ad = p.name || "";
            if (!ad) return;
            let kTur = tur[osmVal] ? osmVal : null;
            if (!kTur) {
              const kucuk = ad.toLocaleLowerCase("tr");
              if (kucuk.includes("hastane") || kucuk.includes("hospital")) kTur = "hospital";
              else if (kucuk.includes("eczane") || kucuk.includes("pharmacy")) kTur = "pharmacy";
              else if (kucuk.includes("sağlık") || kucuk.includes("tıp") || kucuk.includes("poliklinik") || kucuk.includes("clinic")) kTur = "clinic";
              else return;
            }
            const [fLon, fLat] = f.geometry.coordinates;
            const anahtar = ad.toLocaleLowerCase("tr") + "_" + fLat.toFixed(3);
            if (gorulen.has(anahtar)) return;
            gorulen.add(anahtar);
            const etiket = tur[kTur];
            yerler.push({
              ad,
              kTur,
              etiket,
              y: [fLat, fLon],
              m: harita.distance([lat, lon], [fLat, fLon])
            });
          });
        });

        yerler.sort((a, b) => a.m - b.m);
        const liste = yerler.slice(0, 24);

        liste.forEach(k => {
          L.circleMarker(k.y, {
            radius: 9,
            color: "#fff",
            weight: 3,
            fillColor: renkler[k.kTur] || "#244b85",
            fillOpacity: 1
          }).addTo(katman).bindPopup(`<b>${k.ad}</b><br>${k.etiket[0]}`);

          const li = document.createElement("li");
          const sol = el("span", [
            `${k.ad} (${k.etiket[0]}, ${(k.m / 1000).toFixed(1)} km)`,
            `${k.ad} (${k.etiket[1]}, ${(k.m / 1000).toFixed(1)} km)`
          ]);
          const a = el("a", ["Yol Tarifi", "Directions"]);
          a.href = "https://www.google.com/maps/dir/?api=1&destination=" + k.y.join(",");
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          li.append(sol, a);
          $("#kurumlar").append(li);
        });

        yaz(durum, liste.length
          ? [liste.length + " yakın sağlık kurumu haritada gösteriliyor.", liste.length + " nearby health facilities shown on map."]
          : ["Çevrenizde kayıtlı sağlık kurumu bulunamadı.", "No registered health facilities found nearby."]);
      } catch {
        yaz(durum, ["Kurum listesi şu an alınamadı. Lütfen birkaç saniye sonra tekrar deneyin.", "Could not load facilities right now. Please try again."]);
      }
    }, () => {
      yaz(durum, ["Konum alınamadı. Tarayıcıda konum iznini açıp tekrar deneyin.", "Location denied. Please enable location permission and retry."]);
    }, { timeout: 10000 });
  };
}
