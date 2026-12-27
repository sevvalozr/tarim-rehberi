import React from 'react';
import { Modal } from './Modal';

const SECTIONS: Array<[string, string]> = [
  [
    'Hangi veriler işlenir?',
    'Hesap açarsanız adınız, e-posta adresiniz ve şifreniz (geri döndürülemez biçimde saklanır). Girdiğiniz tarla bilgileri: il, ilçe, koordinat, alan, toprak, su kaynağı ve önceki ürün. Tema tercihiniz.',
  ],
  [
    'Neden işlenir?',
    'Yalnızca tarlanıza özel iklim, ürün, takvim ve sulama hesaplarını göstermek ve ayarlarınızı saklamak için. Reklam veya izleme amacıyla kullanılmaz.',
  ],
  [
    'Nerede saklanır?',
    'Misafir kullanımda yalnızca bu tarayıcıda. Hesap açarsanız veritabanı hizmeti sağlayıcısı Supabase üzerinde; sunucular yurt dışında olabilir. Kayıtlarınıza diğer kullanıcılar erişemez.',
  ],
  [
    'Kimlerle paylaşılır?',
    'Hava durumu ve konum bulma için koordinatınız ile yazdığınız il/ilçe Open-Meteo servisine gönderilir. Bu servis her web isteğinde olduğu gibi IP adresinizi de görür. Adınız ve e-postanız gönderilmez.',
  ],
  [
    'Haklarınız',
    'KVKK 11. madde uyarınca verilerinize erişme, düzeltme ve silme hakkınız vardır. Tarlalarınızı uygulamadan düzenleyebilir, "Hesabım" bölümünden hesabınızı ve kayıtlı verilerinizi kalıcı olarak silebilirsiniz. Misafir verilerini tarayıcınızın site verilerini temizleyerek silebilirsiniz.',
  ],
];

export const PrivacyModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Modal title="Kişisel Verilerin Korunması" onClose={onClose}>
    <div className="space-y-4 text-sm text-stone-700 dark:text-stone-300">
      {SECTIONS.map(([title, text]) => (
        <section key={title}>
          <h3 className="font-semibold text-stone-900 dark:text-stone-100">{title}</h3>
          <p className="mt-1">{text}</p>
        </section>
      ))}
    </div>
  </Modal>
);
