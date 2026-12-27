# 🌱 Mikro-İklim ve Toprak Uyumlu: Akıllı Ürün Deseni ve Ekim Takvimi

Standart bir tarım rehberinin ötesine geçerek; gerçek zamanlı meteoroloji verileri, toprak kimyası/yapısı analizi, su ayak izi optimizasyonu ve finansal kârlılık simülasyonlarını tek bir çatı altında birleştiren **Karar Destek Sistemi (DSS)**[cite: 2].

Bu platform; iklim değişikliğinin yarattığı ani don, kuraklık ve bitki hastalıkları risklerine karşı üreticinin hem toprağını hem de bütçesini koruyan, mobil öncelikli ve token dostu bir mimariyle geliştirilmektedir[cite: 2].

---

## 🎯 Temel Modüller ve Karar Destek Özellikleri

Sistem, tarımsal üretim sürecinin ekim öncesinden hasat sonrasına kadar tüm aşamalarını kapsayan **9 temel akıllı modülden** oluşur:

1. **Don ve Kuraklık Risk Skoru (Anlık Meteoroloji Entegrasyonu):** Konum bazlı anlık ve kısa vadeli hava durumu API verilerini analiz ederek gece donu ve kuraklık tehlikesini 0–100 arası dinamik bir risk skoruna dönüştürür, erken uyarı verir[cite: 2, 9].
2. **Su Ayak İzi ve Kuraklık Dayanıklılığı Filtresi:** Arazinin su kaynağı durumuna (kuru tarım, kısıtlı su, damla sulama) ve bitkilerin m³/dekar bazındaki su tüketimine göre en dayanıklı ürün desenini filtreler[cite: 2, 4, 9].
3. **Münavebe (Ekim Nöbeti) Asistanı:** Geçmiş yıllarda aynı parsele ekilen ürünleri analiz ederek toprak yorgunluğunu önleyen, aynı bitki familyasının art arda ekilmesini engelleyen 3 yıllık ardışık ekim planı önerir[cite: 2, 8].
4. **Dinamik Ekim ve Bakım Takvimi:** Sabit takvimler yerine toprak sıcaklığı ve anlık yağış tahminlerine göre ekim, gübreleme, çapalama ve hasat tarihlerini otomatik güncelleyen esnek zaman çizelgesi sunar[cite: 2, 3, 7].
5. **Kardeş Bitki (Companion Planting) Eşleştirici:** Seçilen ana ürünle birlikte ekildiğinde doğal zararlı kovucu etki yaratan ve verimi artıran "İyi Komşular" ile yan yana ekilmemesi gereken "Uzak Tutulması Gereken Bitkileri" matris halinde gösterir[cite: 2, 8].
6. **Hava Durumu Kaynaklı Hastalık ve Zararlı Erken Uyarısı:** Yüksek bağıl nem ve sıcaklık kesişimlerini (örneğin Mildiyö, Külleme veya Yaprak Biti için kritik eşikleri) tarayarak salgın oluşmadan önce biyolojik ve kültürel önlem alarmı üretir[cite: 2, 3, 7].
7. **Girdi Maliyeti ve Tahmini Gelir Simülatörü:** Dekar başına tohum, gübre, ilaç, sulama ve işçilik giderlerini; ortalama verim (kg/da) ve piyasa fiyatlarıyla karşılaştırarak tahmini net kârı ve başabaş noktasını hesaplar[cite: 2, 6].
8. **Sulama Zamanı ve Su Tasarrufu Hesaplayıcı:** Bitki gelişim evresi, buharlaşma (ET0) ve 5 günlük yağış beklentisini birleştirerek en uygun sulama gününü belirler; geleneksel yöntemlere kıyasla sağlanan m³ ve yüzdelik su tasarrufunu raporlar[cite: 2, 6].
9. **Hasat Sonrası Toprak İyileştirme ve Yeşil Gübre Önerici:** Hasat sonrasında toprakta eksilen azot ve organik maddeyi geri kazandırmak amacıyla toprak yapısına en uygun örtü bitkilerini (Fiğ, Kışlık Bakla, Yonca, Hardal vb.) önerir[cite: 2, 4, 8].

---

## 🏗️ Mimari İlkeler ve Geliştirme Standartları

Proje, **Antigravity IDE** üzerinde yüksek hız, güvenlik ve düşük token maliyeti hedeflenerek inşa edilmektedir[cite: 2]:

* **Token Dostu Modülerlik:** Her geliştirme adımında yalnızca ilgili fazın dosyaları bağlama dahil edilir; statik tarımsal veriler (`src/data/crops.json`) iş mantığından ayrı tutulur ve atomik UI bileşenleri tekrar kullanılır.
* **Güvenlik Önceliği:** API anahtarları `.env` dosyasında izole edilir, kullanıcı girdileri (dekar, pH, koordinat) şema doğrulama ile filtrelenir ve harici isteklere rate-limit uygulanır.
* **Yüksek Hız & Önbellekleme:** Meteoroloji verileri aynı koordinat için 3 saat boyunca önbellekte (cache) saklanır; grafikler ve ağır bileşenler lazy-loading ile yüklenir.
* **Modern Agro-Tech UI/UX:** Çiftçilerin tarlada mobil cihazlarla tek elle rahatça kullanabilmesi için yüksek kontrastlı, renk kodlu risk rozetlerine (🟢 Düşük, 🟡 Orta, 🔴 Yüksek) sahip mobil öncelikli arayüz uygulanır.

---

## ⏱️ 3 Haftalık Geliştirme Yol Haritası (6 Faz)

Geliştirme süreci **21 gün (3 hafta)** ve **6 izole faz** olarak kurgulanmıştır[cite: 2, 3]. Her faz kendi Git branch'i üzerinde tamamlanıp test edildikten sonra `main` dalına birleştirilir[cite: 2, 3]:

| Hafta | Faz | Git Branch Adı | Kapsam ve Teslimatlar |
| :--- | :--- | :--- | :--- |
| **1. Hafta** | **Faz 1** | `feat/phase-1-core-setup` | Proje iskeleti, atomik Agro-Tech UI şablonu, güvenlik doğrulamaları ve `crops.json` veri modeli[cite: 2, 3, 10] |
| **1. Hafta** | **Faz 2** | `feat/phase-2-climate-risk` | Open-Meteo API entegrasyonu, 3 saatlik cache katmanı, Don/Kuraklık Risk Skoru ve Su Ayak İzi filtresi[cite: 2, 3, 9] |
| **2. Hafta** | **Faz 3** | `feat/phase-3-crop-rotation` | 3 yıllık Münavebe Asistanı, Kardeş Bitki matrisi ve Hasat Sonrası Yeşil Gübre öneri motoru[cite: 2, 3, 8] |
| **2. Hafta** | **Faz 4** | `feat/phase-4-calendar-disease` | Hava koşullarına göre kayan Dinamik Ekim Takvimi ve nem/sıcaklık bazlı Hastalık Erken Uyarısı[cite: 2, 3, 7] |
| **3. Hafta** | **Faz 5** | `feat/phase-5-finance-irrigation` | Dekar bazlı Girdi Maliyeti / Net Kâr Simülatörü ve yağış tahminli Akıllı Sulama Hesaplayıcı[cite: 2, 3, 6] |
| **3. Hafta** | **Faz 6** | `feat/phase-6-optimization-qa` | Lighthouse performans iyileştirmeleri, güvenlik testleri, mobil ekran cilası ve tek tıkla Demo Tarla modu[cite: 2, 3, 5] |

---

