# 🌦️ Faz 2: Don/Kuraklık Risk Skoru ve Su Ayak İzi Filtresi

**Süre:** 1. Hafta (Gün 4–7)  
**Branch:** `feat/phase-2-climate-risk`  
**Token Stratejisi:** Sadece `src/services/weatherService` ve ilgili 2 bileşen dosyasını bağlama al.

---

## 📋 Yapılacaklar Listesi

1. **Branch Oluşturma:**
   ```bash
   git checkout main && git checkout -b feat/phase-2-climate-risk
   ```
2. **Anlık Meteoroloji Entegrasyonu & Cache:**
   - Ücretsiz ve hızlı hava durumu API'si (Open-Meteo) entegrasyonu.
   - Aynı koordinat için 3 saat boyunca önbellekten (cache) veri dönen performans katmanı.
3. **Don ve Kuraklık Risk Skoru Motoru:**
   - Gece minimum sıcaklık tahminlerine göre **Don Riski (0-100)** hesapla.
   - Yağış miktarı, nem ve sıcaklık anomalisine göre **Kuraklık Riski (0-100)** hesapla.
4. **Su Ayak İzi ve Kuraklık Dayanıklılığı Filtresi:**
   - Kullanıcının "Kısıtlı Su / Kuru Tarım / Damla Sulama" seçimine göre `crops.json` içindeki ürünleri anlık filtrele ve su tüketim değerlerini (m³/ton) göster.

---

## ✅ Faz Kapanış & Commit Kuralı

```bash
git add .
git commit -m "feat(phase-2): meteoroloji entegrasyonu, don-kuraklik risk skoru ve su ayak izi filtresi eklendi"
git checkout main
git merge feat/phase-2-climate-risk
```
