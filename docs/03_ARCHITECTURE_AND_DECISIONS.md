# 03 — Mimari Tasarım ve Karar Kayıtları (Architecture & ADRs)

**Durum:** Uygulandı (T5 ve ekrandaki mutabakat düğmesi paket boyutu sınırı nedeniyle çıkarıldı; bkz. ADR-06)  
**Sorumlu Rol:** `software-architect`

---

## 1. Bölüm B (`TALEPLER.md`) Kapsam ve Önceliklendirme Kararı

| Talep | Karar | Mühendislik ve İş Gerekçesi |
| :--- | :--- | :--- |
| **T1 · CRM durumu, Retry ve Reconcile** | **YAPILACAK (Zorunlu)** | Kayıp talepleri görünür kılar, geçmiş `429` kaynaklı sahte `sent` kayıtlarını Hasat ile mutabakat (`reconcile`) kurarak kurtarır ve tekil yeniden göndermeyi açar. |
| **T2 · Acil ve mesai dışı talepler üstte** | **YAPILACAK** | Satış ekibinin sabah önceliklendirmesine doğrudan yüksek değer katar; `docs/sozlesme.md:64` öne çıkarma kuralıyla tam uyumludur (~15 satır, sıfır yan etki). |
| **T3 · Anlık aktarım** | **YAPILACAK (Outbox + Asenkron Tetikleme ile)** | Talep SQLite'a kaydedildikten hemen sonra (`201` cevabını bloklamadan) arka plan senkronu tetiklenecek; hız sınırı/kesinti anında ise yerel kuyruk (`pending`) veri kaybını önleyecek. |
| **T5 · Yönetici listesinde arama ve filtre** | **YAPILMADI (paket sınırı)** | Orta öncelikli ve zorunlu değil. Önce yapıldı, sonra `teslim.zip` alıntılı boyut sınırını (54.000) aşınca geri alındı; veri kaybı ve çift kayıt işleri önceliklidir. Süre kalsa ilk yapılacak iştir. |
| **T4 · Herkese açık şifresiz telefonlu CSV** | **REDDEDİLDİ (KVKK & Güvenlik)** | Kişisel verileri (telefon, e-posta, ad) ve açık rıza vermemiş (`consent=false`) kayıtları dış ajansa şifresiz açmak KVKK'ya ve onaylı iş kurallarına (`docs/is-kurallari.md`) doğrudan aykırıdır. |
| **T6 · Fiyat sorusunda temsilci adı/telefonu** | **YAPILMAYACAK (Belirsiz İş Kuralı)** | Ürün/bölge bazlı temsilci atama matrisi ve nöbet bilgisi tanımlı değildir; sabit isim/telefon vermek yanlış yönlendirme ve KVKK riski doğurur. |
| **T7 · Koyu tema** | **YAPILMAYACAK (Düşük Öncelik)** | Veri kaybı ve CRM senkron güvenilirliği yanında aciliyeti yoktur; diff bütçesini ve odak süresini korumak için kapsam dışı bırakılmıştır. |

---

## 2. Temel Mimari Kararlar (ADRs)

### ADR-01: Deterministik Idempotency ve Tek-Uçuş (Single-Flight) Kilidi
- **Karar:** Hasat `POST /v1/leads` çağrılarında `Idempotency-Key` olarak rastgele UUID yerine deterministik `lead:${lead.id}` (veya `lead.id`) gönderilecek; ayrıca aynı `DatabaseSync` örneği üzerinde aynı `lead.id` için eşzamanlı (`syncWorker` + paralel `POST /api/leads/:id/retry` + T3 anlık tetikleme) çağrıları tek bir uçuşta (single-flight `Map<string, Promise<...>>`) birleştirilecek.
- **Reddedilen Alternatif:** Yalnızca veritabanı `crm_status` kontrolüne güvenmek (asenkron `fetch` sürerken ikinci istek hala `pending` okuyup çift HTTP isteği atar ve hız sınırını tüketir).

### ADR-02: Hasat Hız Sınırı (`429 Retry-After`) ve Hata Sınıflandırması
- **Karar:**
  - `200`/`201` (geçerli `id` ile): `markSent`.
  - `429 Too Many Requests`: `Retry-After` saniyesi okunur; `crm_attempts` yakılarak kalıcı `failed` yapılmaz (`pending` kalır, `crm_last_error` güncellenir). Aktif soğuma penceresi (`Retry-After`) bitmeden yeni toplu senkron isteği atılmaz. `reconcile` sayfalama sırasında kısa süreli `429` alırsa `Retry-After` kadar bekleyip kaldığı sayfadan devam eder. Soğuma penceresi hem uygulama saatiyle (`now()`) hem de `unref`'li bir zamanlayıcıyla (gerçek süre) kapanır; böylece saat `NEXTREACH_NOW` ile sabitken kuyruk kilitlenmez ve ev kuralı #2 (saat yalnız `clock.ts`) korunur. `syncPendingLeads` 2 sn'ye kadar olan kalan beklemeyi içeride bekler, daha uzunsa `ok(0)` döner (RCA-9).
  - `400`/`401`/`422`: Kalıcı doğrulama/yetki hatası olarak `markFailed` ile anında görünür kılınır.
  - `5xx` ve ağ/timeout hataları: Geçici hata (`recordSyncFailure`) olarak `MAX_ATTEMPTS` (5) denemeye kadar `pending`, sonrasında `failed` olur. `REQUEST_TIMEOUT_MS` Hasat'ın 3 sn'lik yavaş yanıtlarını gereksiz kesmemek için `5000` ms yapılır.

### ADR-03: Zaman Dilimi Bağımsız İstanbul Mesai Hesabı (`UTC+3`)
- **Karar:** Hem sunucu (`business-hours.ts`) hem de tarayıcı/Node ortak modülü (`chatbot.js`, `admin-sort.js`) sunucu veya istemci yerel saat dilimine (`getHours()`, `getUTCHours()`) doğrudan güvenmek yerine zaman damgasını sabit `UTC+3` (`Europe/Istanbul`, yaz saati yok) ofsetiyle kaydırıp milisaniye hassasiyetinde hesaplayacak.

### ADR-04: SQLite Eşzamanlılık ve Yedekleme Dayanıklılığı
- **Karar:** `openDatabase` içinde `PRAGMA busy_timeout = 5000;` ve bellek dışı (`path !== ':memory:'`) veritabanlarında `PRAGMA journal_mode = WAL;` etkinleştirilecek.

### ADR-05: KVKK Log Koruması (Defense-in-Depth)
- **Karar:** `intake.ts` içindeki `lead.received` log'undan telefon ve ham PII çıkarılacak; ek güvenlik katmanı olarak `shared/log.ts` herhangi bir log çağrısında `phone` anahtarı geçilirse değeri yazmayacak (`[redacted]` veya alanı düşürme).

### ADR-06: Teslim Paketi Boyut Sınırı ve Kapsam Daraltma
- **Bağlam:** `scripts/teslim.ts` alıntılı boyutu (karakter + 2 × satır) 54.000 ile sınırlar; ilk uygulama 61.099'a ulaştı.
- **Karar:** Davranışı değiştirmeyen kesintiler (test tekrarları, sadeleştirme, kısa notlar) yapıldıktan sonra T5 (arama/filtre) ve yönetici ekranındaki «CRM mutabakatı» düğmesi çıkarıldı. `POST /api/crm/reconcile` uç noktası T1 kabul ölçütü olduğu için tamamen korundu.
- **Reddedilen Alternatif:** `teslim.ts` sınırını yükseltmek (değerlendirmenin okuma sınırını değiştirmez, ödev betiğine müdahale olur).
