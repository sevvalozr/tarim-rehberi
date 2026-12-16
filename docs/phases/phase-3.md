# 🌱 Faz 3: Münavebe Asistanı, Kardeş Bitki ve Yeşil Gübre Önerici

**Süre:** 2. Hafta (Gün 8–11)  
**Branch:** `feat/phase-3-crop-rotation`  
**Token Stratejisi:** Kural tabanlı karar algoritmalarını saf fonksiyonlar (`src/utils/agronomyEngine`) olarak yaz.

---

## 📋 Yapılacaklar Listesi

1. **Branch Oluşturma:**
   ```bash
   git checkout main && git checkout -b feat/phase-3-crop-rotation
   ```
2. **Münavebe (Ekim Nöbeti) Asistanı:**
   - Kullanıcının geçen yıl ektiği ürüne göre (örn. Buğday -> Nohut/Ayçiçeği) toprak besin dengesini koruyan 3 yıllık nöbet planı öner.
   - Aynı familyadan art arda ekim yapılmaması için uyarı mekanizması kur.
3. **Kardeş Bitki (Companion Planting) Eşleştirici:**
   - Seçilen ana bitki için "İyi Komşular" (verim artırıcı/zararlı kovucu) ve "Uzak Tutulması Gerekenler" kartlarını oluştur.
4. **Hasat Sonrası Toprak İyileştirme ve Yeşil Gübre Önerici:**
   - Hasat sonrası toprağı azotça zenginleştirecek örtü bitkilerini (Fiğ, Yonca, Hardal vb.) toprağın yapısına göre öner.

---

## ✅ Faz Kapanış & Commit Kuralı

```bash
git add .
git commit -m "feat(phase-3): munavebe asistani, kardes bitki eslestirici ve yesil gubre onerici tamamlandi"
git checkout main
git merge feat/phase-3-crop-rotation
```
