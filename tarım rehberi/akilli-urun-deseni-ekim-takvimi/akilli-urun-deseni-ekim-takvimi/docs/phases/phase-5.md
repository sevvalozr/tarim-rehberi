# 💰 Faz 5: Maliyet/Gelir Simülatörü ve Akıllı Sulama Hesaplayıcı

**Süre:** 3. Hafta (Gün 15–18)  
**Branch:** `feat/phase-5-finance-irrigation`  
**Token Stratejisi:** Ağır grafik kütüphaneleri yerine hafif CSS/SVG bar çubukları ve net metrik kartları kullan.

---

## 📋 Yapılacaklar Listesi

1. **Branch Oluşturma:**
   ```bash
   git checkout main && git checkout -b feat/phase-5-finance-irrigation
   ```
2. **Girdi Maliyeti ve Tahmini Gelir Simülatörü:**
   - Dekar bazlı Tohum, Gübre, İlaç, Sulama ve İşçilik gider kalemleri.
   - Ortalama verim (kg/da) ve piyasa birim fiyatına göre **Tahmini Net Kâr** ve **Başabaş Noktası** hesabı.
   - Ürünler arası kârlılık karşılaştırma modu.
3. **Sulama Zamanı ve Su Tasarrufu Hesaplayıcı:**
   - Bitki gelişim evresi + buharlaşma + 5 günlük yağış tahminine göre **En Uygun Sulama Günü** önerisi.
   - Geleneksel salma sulamaya kıyasla damla sulama ve hava tahminli sulamanın sağladığı **Su Tasarrufu (m³ ve %)** göstergesi.

---

## ✅ Faz Kapanış & Commit Kuralı

```bash
git add .
git commit -m "feat(phase-5): girdi maliyeti-gelir simulatoru ve akilli sulama hesaplayici eklendi"
git checkout main
git merge feat/phase-5-finance-irrigation
```
