# 🔄 Faz 7: Veri Kalıcılığı, Çapraz Modül Senkronizasyonu ve Raporlama

**Süre:** 4. Hafta (Ek Faz)  
**Branch:** `feat/phase-7-persistence-integration`  
**Token Stratejisi:** Mevcut modüllerdeki durum senkronizasyonu eksiklerini kapat, güvenli `localStorage` kalıcılığı ve tek tıkla rapor dışa aktarımı ekle.

---

## 📋 Yapılacaklar Listesi

1. **Branch Oluşturma:**
   ```bash
   git checkout main && git checkout -b feat/phase-7-persistence-integration
   ```
2. **Faz 2 & Faz 3 Çapraz Modül Senkronizasyonu:**
   - `WaterFootprintFilter` bileşeninde tarla profilindeki `waterSource` değiştiğinde (ör. form kaydı veya Demo Modu sonrası) aktif sulama filtresinin otomatik güncellenmesini sağla.
   - `CropRotationPanel` bileşeninde `profile.previousCropId` değiştiğinde önceki ürün seçiminin otomatik senkronize olmasını sağla.
3. **Güvenli Veri Kalıcılığı (`localStorage`):**
   - `src/utils/storage.ts` yardımcı katmanı ile tarla profilini ve tema tercihini kalıcı hale getir.
   - Okuma sırasında `validateFieldProfile` doğrulamasından geçirerek bozuk veya manipüle edilmiş depolama verilerine karşı koruma sağla.
4. **Bütünleşik Karar Özeti & Rapor Dışa Aktarımı:**
   - `Genel Bakış` sekmesinde tüm faz modüllerine hızlı geçiş kartları ve geçerli tarla profili + uyumlu ürün özetini içeren **Karar Raporu İndir (JSON)** özelliği ekle.

---

## ✅ Faz Kapanış & Commit Kuralı

```bash
git add .
git commit -m "feat(phase-7): veri kaliciligi, capraz modul senkronizasyonu ve raporlama eklendi"
git checkout main
git merge feat/phase-7-persistence-integration
```
