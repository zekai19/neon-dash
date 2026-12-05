# NEON DASH — Ritim Platform Oyunu

Modern neon estetiğinde, 60 FPS akıcılıkta çalışan, **Geometry Dash** mekaniklerine sahip tarayıcı tabanlı ritim-platform oyunu. **Vite + React + TypeScript + HTML5 Canvas + Tailwind CSS** ile geliştirilmiş olup harici ses dosyasına ihtiyaç duymadan tamamen **Web Audio API** ile sentezlenmiş elektronik müzik ve ses efektleri üretir.

## Özellikler

- **Sabit Zaman Adımlı (Fixed Timestep — 120Hz) Fizik Motoru:** 60Hz, 120Hz ve 144Hz ekranlarda birebir aynı fizik davranışı.
- **Küp (Cube) & Gemi (Ship) Modları:** Zıplarken pürüzsüz rotasyon ve tam açılı iniş; Gemi portallarında itki tabanlı uçuş mekaniği.
- **Zengin Etkileşimli Engeller:** %20 affedici (forgiving) hitbox'lı üçgen dikenler, zemin blokları, havada asılı platformlar, sarı/pembe zıplama rampaları (Jump Pads), havada zıplama küreleri (Jump Orbs) ve yerçekimi portalları (Gravity Portals).
- **Web Audio API Sentezleyici:** Her bölümün BPM'ine senkronize bassline, kick/snare/hi-hat ritmi, synth arpej ve efektler + BPM ile atan arka plan neon nabzı.
- **3 Hazır Bölüm (JSON Haritalar):**
  1. **Neon Başlangıç** *(Kolay — 110 BPM)*
  2. **Siber Hız** *(Orta — 128 BPM)*
  3. **Hiper Uzay** *(Zor — 145 BPM)*
- **Pratik Modu (Practice Mode):** Yeşil kontrol noktaları (checkpoint) bırakma (`Z`) ve silme (`X`).
- **Karakter Özelleştirme:** Ana renk, desen rengi ve 6 farklı iç desen seçeneği (`localStorage` kalıcılığı).

## Kontroller

| Tuş / Giriş | İşlev |
| --- | --- |
| `Space` / `W` / `Yukarı Ok` / `Sol Tık` / `Dokunmatik` | Zıpla (basılı tutunca otomatik bunny-hop) / Gemi itkisi |
| `Z` | Pratik Modunda Kontrol Noktası (Checkpoint) Bırak |
| `X` | Son Kontrol Noktasını Sil |
| `ESC` / `P` | Duraklat |
| `R` | Bölümü Baştan Başlat |

## Kurulum ve Çalıştırma

```bash
npm install
npm run dev
```

## Üretim Derlemesi (Vercel Deploy)

```bash
npm run build
```

Proje kök dizinindeki `vercel.json` SPA yönlendirmeleri için hazırdır. GitHub'a yükleyip Vercel'e bağladığınızda otomatik olarak `vite build` ile `dist/` klasörü yayınlanır.
