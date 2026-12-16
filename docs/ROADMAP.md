# 🗺️ 3 Haftalık Token Dostu Proje Yol Haritası (ROADMAP)

Bu yol haritası, **Mikro-İklim ve Toprak Uyumlu Akıllı Ürün Deseni ve Ekim Takvimi** platformunun 21 gün (3 hafta) içinde sıfırdan canlıya alınması için tasarlanmıştır.

---

## 🔄 Git İş Akışı Protokolü (Her Faz İçin Zorunlu)

Token tüketimini düşük tutmak ve kod güvenliğini sağlamak için **her faz izole bir branch** üzerinde geliştirilir:

```bash
# Faz Başlangıcı
git checkout main
git checkout -b feat/phase-X-modul-adi

# Faz Geliştirmesi Tamamlandığında
git status
git add .
git commit -m "feat(phase-X): modül açıklaması ve testler tamamlandı"

# Ana Dala Birleştirme (Merge)
git checkout main
git merge feat/phase-X-modul-adi
```

---

## 📅 Haftalık ve Faz Bazlı Detaylı Plan

### 🟢 1. HAFTA: Altyapı, UI Şablonu ve İklim-Su Zekası

#### **Faz 1 (Gün 1–3): Temel Mimari, Güvenlik ve Modern UI Şablonu**
* **Branch:** `feat/phase-1-core-setup`
* **Hedef:** Token dostu klasör yapısı, güvenli `.env` mimarisi ve yeniden kullanılabilir modern Agro-Tech dashboard şablonu.
* **Çıktılar:**
  * Proje iskeleti (`React / Next.js + Tailwind CSS + Lucide Icons`)
  * Atomik UI bileşenleri (`RiskBadge`, `MetricCard`, `FilterPill`, `DashboardLayout`)
  * Tarla Profili giriş formu (Konum/İl-İlçe, Toprak Tipi, pH, Sulama İmkânı) + girdi doğrulama
  * Temel tarımsal veri seti (`src/data/crops.json`)

#### **Faz 2 (Gün 4–7): Don/Kuraklık Risk Skoru ve Su Ayak İzi Filtresi**
* **Branch:** `feat/phase-2-climate-risk`
* **Hedef:** Anlık meteoroloji entegrasyonu ile mikro-iklim risk analizi ve su tasarruflu ürün seçimi.
* **Çıktılar:**
  * Open-Meteo / Weather API servisi (3 saatlik cache mekanizmalı)
  * **Don ve Kuraklık Risk Skoru Algoritması** (0-100 arası dinamik skor + erken uyarı kartı)
  * **Su Ayak İzi ve Kuraklık Dayanıklılığı Filtresi** (Düşük/Orta/Yüksek su ihtiyacı filtreleme)

---

### 🟡 2. HAFTA: Tarımsal Zeka, Münavebe ve Dinamik Takvim

#### **Faz 3 (Gün 8–11): Münavebe Asistanı, Kardeş Bitki ve Yeşil Gübre Önerici**
* **Branch:** `feat/phase-3-crop-rotation`
* **Hedef:** Toprak sağlığını koruyan akıllı ürün deseni eşleştirme motoru.
* **Çıktılar:**
  * **Münavebe (Ekim Nöbeti) Asistanı:** Önceki yıl ekilen ürüne göre toprağı yormayan uyumlu ürün önerisi.
  * **Kardeş Bitki (Companion Planting) Eşleştirici:** Seçilen ana ürüne dost ve düşman bitkilerin matris görünümü.
  * **Hasat Sonrası Toprak İyileştirme & Yeşil Gübre Önerici:** Baklagil/örtü bitkisi tavsiyeleri.

#### **Faz 4 (Gün 12–14): Dinamik Ekim/Bakım Takvimi ve Hastalık Erken Uyarısı**
* **Branch:** `feat/phase-4-calendar-disease`
* **Hedef:** Hava durumuna göre esneyen operasyon takvimi ve bitki koruma uyarı sistemi.
* **Çıktılar:**
  * **Dinamik Ekim ve Bakım Takvimi:** Toprak sıcaklığı ve yağışa göre kayabilen ekim, gübreleme ve hasat zaman çizelgesi.
  * **Hava Durumu Kaynaklı Hastalık ve Zararlı Erken Uyarısı:** Yüksek nem + sıcaklık kombinasyonlarında (örn. Mildiyö, Külleme, Yaprak Biti) otomatik alarm sistemi.

---

### 🔵 3. HAFTA: Finansal Simülasyon, Akıllı Sulama ve Optimizasyon

#### **Faz 5 (Gün 15–18): Maliyet/Gelir Simülatörü ve Akıllı Sulama Hesaplayıcı**
* **Branch:** `feat/phase-5-finance-irrigation`
* **Hedef:** Çiftçiye ekonomik karar desteği ve su tasarrufu sağlayan hesaplama araçları.
* **Çıktılar:**
  * **Girdi Maliyeti ve Tahmini Gelir Simülatörü:** Dekar bazlı tohum, gübre, mazot, su maliyeti ve tahmini verim/gelir kârlılık analizi.
  * **Sulama Zamanı ve Su Tasarrufu Hesaplayıcı:** Yağış tahminini hesaba katarak bir sonraki sulama gününü ve tasarruf edilen tonaj miktarını hesaplayan modül.

#### **Faz 6 (Gün 19–21): Performans, Güvenlik Denetimi ve Canlıya Alım (QA)**
* **Branch:** `feat/phase-6-optimization-qa`
* **Hedef:** Hız optimizasyonu, güvenlik testleri ve kullanıcı deneyimi cilası.
* **Çıktılar:**
  * Performans ve erişilebilirlik iyileştirmeleri (95+ Lighthouse skoru hedefi)
  * API anahtarları, rate-limit ve girdi doğrulama güvenlik kontrolü
  * Örnek senaryo (Demo Tarla) tek tıkla doldurma özelliği ve son dokümantasyon

---

### 🟣 EK FAZ: Kalıcılık, Senkronizasyon ve Raporlama

#### **Faz 7: Veri Kalıcılığı, Çapraz Modül Senkronizasyonu ve Raporlama**
* **Branch:** `feat/phase-7-persistence-integration`
* **Hedef:** Modüller arası durum senkronizasyonu, tarayıcı veri kalıcılığı ve dışa aktarılabilir özet rapor.
* **Çıktılar:**
  * `WaterFootprintFilter` ve `CropRotationPanel` için profil değişikliği senkronizasyonu
  * Zod doğrulamalı `localStorage` tarla profili ve tema kalıcılığı (`src/utils/storage.ts`)
  * `Genel Bakış` sekmesinde hızlı modül yönlendirme kartları ve JSON karar raporu dışa aktarımı
