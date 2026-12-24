# Arayüz sistemi

Angular Material kullanılır. Mavi ve gri tonlar, üst gezinme ve geniş haftalık takvim.

## Tema sınırı

src/theme.scss içindeki mat.theme Sass API’si.

- Bileşen renkleri, tipografisi ve durumları kütüphanenin açık tema API’sinden yönetilir.
- `src/styles.css` yalnızca yerleşimi ve haftalık takvim ile randevu kartlarının geometrisini tanımlar.
- Kütüphanenin ürettiği iç sınıflara bağlanan seçiciler, `::ng-deep` ve `!important` kullanılmaz.
- Takvimdeki randevu kartı kendi başına bir düğmedir; standart aksiyon butonunun sabit yüksekliğine zorlanmaz.

## Kontrol

- Masaüstü: 1440 × 1000; telefon: 390 × 844.
- Gerçek API ve PostgreSQL ile arayüzden kayıt oluşturma doğrulandı.
- Form açma/kapatma ve dar ekran taşmaları kontrol edildi.

[Bileşen kütüphanesi belgeleri](https://material.angular.dev)
