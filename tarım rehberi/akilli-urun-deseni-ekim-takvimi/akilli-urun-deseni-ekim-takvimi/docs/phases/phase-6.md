# ✨ Faz 6: Performans, Güvenlik Denetimi ve Canlıya Alım (QA)

**Süre:** 3. Hafta (Gün 19–21)  
**Branch:** `feat/phase-6-optimization-qa`  
**Token Stratejisi:** Sadece hata ayıklama, bundle küçültme ve son cilalama işlemlerini yap.

---

## 📋 Yapılacaklar Listesi

1. **Branch Oluşturma:**
   ```bash
   git checkout main && git checkout -b feat/phase-6-optimization-qa
   ```
2. **Güvenlik Denetimi:**
   - Tüm kullanıcı formlarında sınır değer kontrollerini (negatif dekar, geçersiz pH vb.) test et.
   - `.env` değişkenlerinin istemci tarafına sızmadığını doğrula.
3. **Hız ve Performans Optimizasyonu:**
   - Gereksiz re-render'ları temizle, bileşenleri lazy-load ile optimize et.
   - Mobil ekranlarda (360px - 430px) yatay taşma ve buton erişilebilirlik kontrolü yap.
4. **Hızlı Demo Modu:**
   - Jüri veya kullanıcıların sistemi tek tıkla test edebilmesi için "Örnek Tarla Verisi Yükle" butonu ekle.

---

## ✅ Faz Kapanış & Final Commit Kuralı

```bash
git add .
git commit -m "feat(phase-6): performans optimizasyonu, guvenlik denetimi ve canliya hazirlik tamamlandi"
git checkout main
git merge feat/phase-6-optimization-qa
```
