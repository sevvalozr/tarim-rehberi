# 🌱 Mikro-İklim ve Toprak Uyumlu: Akıllı Ürün Deseni ve Ekim Takvimi

Standart bir tarım rehberinin ötesine geçerek; gerçek zamanlı meteoroloji verileri, toprak analizi, su ayak izi optimizasyonu ve finansal simülasyonları birleştiren **Karar Destek Sistemi (DSS)**.

---

## 🎯 Temel Modüller ve Özellikler

1. **Don ve Kuraklık Risk Skoru:** Anlık meteoroloji API entegrasyonu ile lokasyon bazlı mikro-iklim risk analizi.
2. **Su Ayak İzi ve Kuraklık Dayanıklılığı Filtresi:** Mevcut su kaynağına ve kuraklık toleransına göre ürün filtreleme.
3. **Münavebe (Ekim Nöbeti) Asistanı:** Toprak yorgunluğunu önleyen, geçmiş yıllara göre ardışık ürün önerisi.
4. **Dinamik Ekim ve Bakım Takvimi:** Hava koşullarına göre otomatik güncellenen gübreleme, ilaçlama ve hasat takvimi.
5. **Kardeş Bitki (Companion Planting) Eşleştirici:** Birlikte ekildiğinde verimi artıran ve zararlıları kovan bitki kombinasyonları.
6. **Hava Durumu Kaynaklı Hastalık ve Zararlı Erken Uyarısı:** Nem/sıcaklık kesişimine göre mantari ve viral hastalık erken uyarı motoru.
7. **Girdi Maliyeti ve Tahmini Gelir Simülatörü:** Tohum, gübre, su ve işçilik maliyetlerine karşılık net kâr projeksiyonu.
8. **Sulama Zamanı ve Su Tasarrufu Hesaplayıcı:** Evapotranspirasyon (ET0) ve yağış tahminine dayalı akıllı sulama planlayıcı.
9. **Hasat Sonrası Toprak İyileştirme ve Yeşil Gübre Önerici:** Topraktaki azot/organik madde kaybını telafi eden örtü bitkisi önerileri.

---

## ⏱️ 3 Haftalık Geliştirme Planı (Özet)

Proje, **Token Dostu** ve modüler bir yaklaşımla **3 Hafta / 6 Faz** halinde planlanmıştır. Her faz izole bir Git branch üzerinde geliştirilir ve faz sonunda commit edilerek `main` dalına birleştirilir.

| Hafta | Faz | Branch Adı | Kapsam |
| :--- | :--- | :--- | :--- |
| **1. Hafta** | Faz 1 | `feat/phase-1-core-setup` | Proje iskeleti, UI şablonu, güvenlik & performans altyapısı |
| **1. Hafta** | Faz 2 | `feat/phase-2-climate-risk` | Anlık meteoroloji API, Don/Kuraklık Risk Skoru, Su Ayak İzi filtresi |
| **2. Hafta** | Faz 3 | `feat/phase-3-crop-rotation` | Münavebe asistanı, Kardeş bitki eşleştirici, Yeşil gübre önerici |
| **2. Hafta** | Faz 4 | `feat/phase-4-calendar-disease` | Dinamik ekim/bakım takvimi, Hastalık/Zararlı erken uyarı motoru |
| **3. Hafta** | Faz 5 | `feat/phase-5-finance-irrigation` | Maliyet/Gelir simülatörü, Sulama zamanı & su tasarrufu hesaplayıcı |
| **3. Hafta** | Faz 6 | `feat/phase-6-optimization-qa` | Performans testi, güvenlik denetimi, mobil UI cilası ve canlıya alım |

---

## 🛠️ Kurulum ve Antigravity Başlangıç Adımları

```bash
# 1. Git deposunu başlatın
git init
git add .
git commit -m "chore: initial project structure, roadmap and antigravity rules"

# 2. Ortam değişkenlerini ayarlayın
cp .env.example .env

# 3. Bağımlılıkları yükleyin ve başlatın
npm install
npm run dev
```

---

## 📂 Proje Dizin Yapısı

```text
├── .antigravity/
│   └── rules.md               # Antigravity IDE yapay zeka geliştirme kuralları
├── docs/
│   ├── ROADMAP.md             # Detaylı 3 haftalık token dostu yol haritası & Git akışı
│   └── phases/
│       ├── phase-1.md         # Faz 1 uygulama adımları
│       ├── phase-2.md         # Faz 2 uygulama adımları
│       ├── phase-3.md         # Faz 3 uygulama adımları
│       ├── phase-4.md         # Faz 4 uygulama adımları
│       ├── phase-5.md         # Faz 5 uygulama adımları
│       └── phase-6.md         # Faz 6 uygulama adımları
├── src/
│   ├── components/            # Yeniden kullanılabilir atomik UI bileşenleri
│   ├── data/
│   │   └── crops.json         # Başlangıç tarımsal ürün ve münavebe veri seti
│   ├── services/              # Meteoroloji ve cache servis katmanı
│   └── utils/                 # Karar destek algoritmaları
├── .env.example               # API anahtarları şablonu
├── .gitignore                 # Güvenlik için gizli dosya filtreleri
└── README.md                  # Proje genel dokümantasyonu
```
