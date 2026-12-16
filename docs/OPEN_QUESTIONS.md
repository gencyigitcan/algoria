# Açık Sorular ve Varsayımlar (Open Questions & Assumptions)

Müşteriye (`TESLIM.md` «4. Sorular ve varsayımlar» bölümüne de yansıtılacak şekilde) yöneltilecek açık noktalar ve saha çözümünde kullanılan güvenli varsayımlar:

| ID | Müşteriye Sorulacak Soru | Uygulanan Güvenli Varsayım |
| :--- | :--- | :--- |
| `OQ-01` | 24 saat içinde aynı kişiden gelen ikinci mesaj zaten CRM'e aktarılmış (`sent`) bir talebe eklendiğinde, Hasat API v1'de kayıt güncelleme (`PATCH`) ucu bulunmadığından bu ek mesaj satış ekibine nasıl bildirilmeli? | Yeni CRM kaydı açmak çift kayda yol açacağından ek mesaj yalnızca yerel yönetici ekranında talebe eklendi; Hasat'ta yeni kayıt açılmadı. |
| `OQ-02` | Sabah 10:00'daki ERP aktarımıyla aynı Hasat API anahtarı (60 istek/dk) paylaşılmaya devam edecek mi, yoksa sohbet botuna ayrı bir API anahtarı tanımlanabilir mi? | Aynı anahtar paylaşılıyor varsayımıyla `429` ve `Retry-After` başlığına tam uyumlu bekleme ve kayıpsız kuyruk korundu. |
| `OQ-03` | İlk mesajda rıza vermeyip (`consent=false`) 24 saat içindeki ikinci mesajda rıza veren (veya acil işaretleyen) ziyaretçinin mevcut talebi güncellenmeli mi? | İş kurallarında yalnızca mesajın ekleneceği belirtildiğinden ilk talebin `consent` ve `urgent` değerleri korundu. |
| `OQ-04` | Pazarlama ajansı için kişisel veri içermeyen, anonimleştirilmiş/toplulaştırılmış (günlük talep sayısı vb.) ve kimlik doğrulamalı bir rapor formatı yeterli olur mu? | Ham telefon/e-posta içeren herkese açık CSV (`T4`) KVKK nedeniyle uygulanmadı. |
| `OQ-05` | Saat başı yedekleme betiği SQLite dosyasını nasıl kopyalıyor (`sqlite3 .backup` mı, dosya kopyası mı)? | WAL modunda dosya kopyası `-wal` dosyasını da almalıdır; `sqlite3 .backup` kullanıldığı varsayıldı. `TESLIM.md` bölüm 4'e yansıtıldı. |

Not: `OQ-04` `TESLIM.md`'de soru olarak değil, Karar 1 ve müşteri notundaki öneri olarak yer alır (paket boyutu sınırı).
