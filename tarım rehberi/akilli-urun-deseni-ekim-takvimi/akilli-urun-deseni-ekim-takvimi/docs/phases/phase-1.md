# 🚀 Faz 1: Temel Mimari, Güvenlik ve Modern UI Şablonu

**Süre:** 1. Hafta (Gün 1–3)  
**Branch:** `feat/phase-1-core-setup`  
**Token Stratejisi:** Sadece çekirdek şablonu ve atomik UI bileşenlerini oluştur; karmaşık iş mantığı yazma.

---

## 📋 Yapılacaklar Listesi

1. **Branch Oluşturma:**
   ```bash
   git checkout main && git checkout -b feat/phase-1-core-setup
   ```
2. **Proje Yapısı & Güvenlik:**
   - `.env.example` ve `.gitignore` dosyalarını yapılandır.
   - Kullanıcı tarla girdileri (Konum, Alan/Dekar, Toprak Tipi, pH, Su Kaynağı) için güvenli doğrulama şeması oluştur.
3. **Modern Agro-Tech UI Şablonu:**
   - Responsive `DashboardLayout` (Sol menü / Mobil alt navigasyon).
   - Yeniden kullanılabilir atomik bileşenler: `MetricCard`, `RiskBadge`, `StatusAlert`, `EmptyState`.
4. **Statik Veri Katmanı (`src/data/crops.json`):**
   - Temel tarım ürünleri için minimum/maksimum sıcaklık, su ayak izi, toprak pH aralığı, kardeş bitkiler ve münavebe grubu verilerini genişlet.

---

## ✅ Faz Kapanış & Commit Kuralı

```bash
git add .
git commit -m "feat(phase-1): temel mimari, modern agro-tech ui sablonu ve veri yapisi olusturuldu"
git checkout main
git merge feat/phase-1-core-setup
```
