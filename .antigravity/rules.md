# 🛡️ Antigravity IDE Geliştirme Kuralları (Project Rules)

Bu dosya, Antigravity IDE ajanlarının proje boyunca uyması gereken **güvenlik, hız/performans, UI/UX, token tasarrufu ve Git branch** standartlarını tanımlar.

---

## 1. 🧠 Token Dostu Geliştirme Kuralları (Token Efficiency)
- **Tek Dosya Odağı:** Her prompt ve görevde yalnızca ilgili fazın dosyalarını bağlama (context) dahil et. Tüm projeyi tek seferde okuma/yazma.
- **Kısa ve Öz Çıktı:** Açıklamaları minimumda tut; doğrudan çalışan, temiz ve modüler kod üret. Gereksiz yorum satırlarından kaçın.
- **Statik Veri Ayrımı:** Bitki özellikleri, kardeş bitki matrisleri ve münavebe kurallarını kod içine gömmek yerine `src/data/*.json` dosyalarında tut.
- **Şablon Tekrarı Yapma:** UI bileşenlerini (`Card`, `Badge`, `MetricBox`, `AlertBanner`) ilk fazda atomik olarak oluştur ve sonraki fazlarda sadece import ederek kullan.

---

## 2. 🔒 Güvenlik Kuralları (Security First)
- **API Anahtarı Gizliliği:** Meteoroloji ve toprak API anahtarları kesinlikle frontend koduna yazılmaz. `.env` dosyasında tutulur ve sunucu/edge fonksiyonları üzerinden çağrılır.
- **Girdi Doğrulama (Input Validation):** Kullanıcının girdiği arazi büyüklüğü, koordinat, bütçe ve toprak pH değerleri şema doğrulayıcılarla (`Zod` vb.) sanitize edilir.
- **XSS ve Injection Koruması:** Kullanıcı girdileri doğrudan DOM'a basılmaz; dinamik harita ve takvim verileri güvenli bileşenler üzerinden render edilir.
- **Rate Limiting:** Harici meteoroloji API istekleri kötüye kullanıma karşı önbelleğe (cache) alınır ve istek limiti uygulanır.

---

## 3. ⚡ Hız ve Performans Kuralları (Speed & Performance)
- **Agresif Önbellekleme (Caching):** Hava durumu verileri lokasyon bazlı olarak en az **3 saat** boyunca `localStorage` veya sunucu cache'inde tutulur; gereksiz API çağrısı yapılmaz.
- **Lazy Loading & Code Splitting:** Grafikler, maliyet simülatörü ve etkileşimli takvim bileşenleri dinamik (`lazy`) olarak yüklenir.
- **Sıfır Gereksiz Bağımlılık:** Ağır UI kütüphaneleri yerine hafif ve modern **Tailwind CSS + Lucide Icons** kullanılır.
- **Hesaplama Optimizasyonu:** Münavebe ve su ayak izi filtreleme işlemleri `useMemo` ile anlık (<50ms) çalışacak şekilde tasarlanır.

---

## 4. 🎨 Modern UI / UX Standartları
- **Tasarım Dili:** Doğa ve teknoloji uyumunu yansıtan **Modern Agro-Tech** arayüzü (Zümrüt yeşili, toprak tonları, yüksek kontrastlı okunabilir kartlar, Dark/Light mode uyumlu).
- **Mobil Öncelikli (Mobile-First):** Çiftçilerin tarlada telefonla rahat kullanabilmesi için dokunma hedefleri en az `44x44px`, yazı boyutları okunaklı ve tek elle gezinmeye uygun olmalıdır.
- **Karar Odaklı Görselleştirme:** Karmaşık tablolar yerine renk kodlu risk rozetleri (🟢 Düşük Risk, 🟡 Orta Risk, 🔴 Yüksek Risk) ve özet gösterge panelleri (Dashboard) kullanılır.
- **Anında Geri Bildirim:** Veri yüklenirken `Skeleton Loader`, hata durumlarında anlaşılır Türkçe yönlendirme mesajları gösterilir.

---

## 5. 🌿 Zorunlu Git Branch ve Commit İş Akışı
Her fazda ajan aşağıdaki adımları **kesinlikle** sırayla uygulamalıdır:

1. **Yeni Branch Aç:** `git checkout main && git checkout -b feat/phase-<no>-<kisa-ad>`
2. **Sadece Faz Kapsamını Kodla:** İlgili faz dosyasındaki (`docs/phases/phase-<no>.md`) görevleri tamamla.
3. **Test ve Kontrol:** Güvenlik, performans ve UI kurallarını doğrula.
4. **Commit At:** Anlamlı bir commit mesajı ile kaydet:
   `git add . && git commit -m "feat(phase-<no>): <yapılan işin özeti>"`
5. **Merge ve Sonraki Faza Geçiş:** Faz onaylandıktan sonra `main` dalına merge et ve bir sonraki faz için sıfırdan yeni branch aç.
