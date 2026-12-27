# 📅 Faz 4: Dinamik Ekim/Bakım Takvimi ve Hastalık Erken Uyarısı

**Süre:** 2. Hafta (Gün 12–14)  
**Branch:** `feat/phase-4-calendar-disease`  
**Token Stratejisi:** Faz 2'deki meteoroloji çıktısını doğrudan girdi olarak kullan; yeni API yazma.

---

## 📋 Yapılacaklar Listesi

1. **Branch Oluşturma:**
   ```bash
   git checkout main && git checkout -b feat/phase-4-calendar-disease
   ```
2. **Dinamik Ekim ve Bakım Takvimi:**
   - Seçilen ürün için ekim, çimlenme, gübreleme, çapalama ve tahmini hasat tarihlerini haftalık zaman çizelgesinde göster.
   - Beklenmeyen soğuk veya aşırı yağış tahmininde ekim/ilaçlama tarihini otomatik öteleyen akıllı uyarı ekle.
3. **Hava Durumu Kaynaklı Hastalık ve Zararlı Erken Uyarısı:**
   - Kural matrisi: Örneğin `Nem > %80` ve `Sıcaklık 18-25°C` ise **Mildiyö / Külleme Yüksek Risk** uyarısı üret.
   - Erken önlem ve biyolojik/kültürel mücadele tavsiyelerini listele.

---

## ✅ Faz Kapanış & Commit Kuralı

```bash
git add .
git commit -m "feat(phase-4): dinamik ekim takvimi ve hava durumu kaynakli hastalik erken uyari sistemi eklendi"
git checkout main
git merge feat/phase-4-calendar-disease
```
