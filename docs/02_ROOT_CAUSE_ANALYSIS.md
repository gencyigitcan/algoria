# 02 — Kök Neden Analizi (Root Cause Analysis - RCA) · PLK-412

**Durum:** Tamamlandı (Tüm Hipotezler Kod ve Log Kanıtlarıyla Doğrulandı)  
**Sorumlu Rol:** `root-cause-investigator`

---

## Özet Tablo: Şikâyetler ve Kanıtlanmış Kök Nedenler

| ID | Müşteri Şikâyeti / Belirti | Gerçek Kök Neden (`dosya:satır`) | Üretim Logu / Test Kanıtı |
| :--- | :--- | :--- | :--- |
| **RCA-1** | Yönetici ekranında olup Hasat CRM'de hiç olmayan (kayıp) talepler | `hasat-client.ts:56-62` yalnız `status >= 500` kontrol ediyor; `429` (ve `4xx`) yanıtlarını `ok({ crmId: null, status })` döndürüyor. `sync-worker.ts:24-25` ise bunu başarılı sanıp `markSent` ile `crm_status = 'sent'` yapıyor ve bir daha hiç denemiyor. Hız sınırı (`Retry-After`) hiç uygulanmıyor. | `logs/ornek.log:25,31,39,46` (`status=429 crm_id=-` alan 4 talep bir daha denenmemiş; sabah 10:00 ERP aktarımıyla aynı API anahtarı kotası dolmuş). |
| **RCA-2** | Aynı talebin Hasat CRM'de iki kez açılması (çift temsilci araması) | `hasat-client.ts:48` her denemede `'idempotency-key': randomUUID()` gönderiyor ve `REQUEST_TIMEOUT_MS = 2000` (`hasat-client.ts:10`) Hasat'ın %5'lik 3 sn gecikmesinden kısa. İstek 2 sn'de timeout aldığında kayıt Hasat'ta oluşuyor; sonraki deneme yeni UUID ile ikinci kaydı açıyor. | `logs/ornek.log:55,58,60,62` (`ld_8e3a7c05b1d9` önce timeout almış, sonra tekrar gönderilmiş; `hl_10449` ve `hl_10450` olarak iki kayıt oluşmuş). |
| **RCA-3** | Aynı kişinin büyük/küçük harf veya boşluk farkıyla hem yerelde hem CRM'de iki ayrı talep açması | `intake.ts:36-43` (`parseLeadInput`) e-postayı doğrularken `.trim()` kullansa da döndürdüğü nesneye ham `email` değerini küçük harfe çevirmeden ve kırpmadan yazıyor (`findRecentByEmail` eşleşemiyor). | `logs/ornek.log:9,33` (`Hakan.Ozturk@...` ve `hakan.ozturk@...` 21 sn arayla iki ayrı talep açmış) + `tests/leads.test.ts:32` mevcut kırık test. |
| **RCA-4** | Tekrarlanan (duplicate) Hasat webhook'larının gönderilmiş talebi `failed` yapması ve HTTP 500 dönmesi | Hasat en-az-bir-kez teslim yapıyor (`hasat-crm-api.md:58`). `webhook.ts:36-40` aynı `event.id` ikinci kez geldiğinde `crm_events` `PRIMARY KEY` hatasını (`SQLITE_CONSTRAINT`) yakalayıp **hatalı biçimde `markFailed` çağırarak** `sent` talebi `failed` durumuna düşürüyor ve `500` dönüyor. | `logs/ornek.log:48,53-54` (`evt_7788` ikinci gelişinde `SQLITE_CONSTRAINT` ile `ld_f6b1d39e8a20` kaydını bozmuş). |
| **RCA-5** | Cuma 18:30 acil talebinin yanıt süresinin 20:30 görünmesi ve mesai dışında «Süresi geçti» olması | `business-hours.ts:8-39` mesai saatlerini (`09:00–18:00`) İstanbul (`UTC+3`) yerine **UTC** (`getUTCHours`, `setUTCHours`, `getUTCDay`) üzerinden hesaplıyor. Cuma `18:30 İstanbul` (`15:30 UTC`) mesai içi sanılıp +2 saat ile `17:30 UTC` (`20:30 İstanbul`) veriliyor. | `TICKET.md:16` birebir senaryo + `logs/ornek.log:10` (`07:00Z` = `10:00 İstanbul` acil talebine `09:00Z` yerine `11:00Z` verilmiş). |
| **RCA-6** | Almanya'daki bayiye Pazartesi 17:00 CET'de (İstanbul 19:00) «mesai saatlerimiz içindeyiz» denmesi | `apps/web/public/chatbot.js:86-97` (`closingMessage`) `now.getDay()` ve `now.getHours()` ile **tarayıcının yerel saat dilimini** kullanıyor; iş kuralına göre her ziyaretçi için `Europe/Istanbul` (`UTC+3`) baz alınmalı. | `TICKET.md:17` + `docs/is-kurallari.md:11` + `docs/sozlesme.md:59`. |
| **RCA-7** | KVKK ve Ev Kuralı #3 İhlali: Telefon numarasının uygulama log'una açık yazılması | `intake.ts:56` `log.info('lead.received', input)` ile `phone` dahil tüm ham girdiyi stdout log'una basıyor. | `logs/ornek.log:2,6,9,15...` (`phone="+90 555 ..."` açıkça loglanmış). |
| **RCA-8** | Saat başı yedekleme sırasında `SQLITE_BUSY` («database is locked») hataları | `db.ts:45` `new DatabaseSync(path)` açılışında `PRAGMA busy_timeout` (varsayılan 0 ms) ve dosya tabanlı DB için `PRAGMA journal_mode = WAL` tanımlanmamış; birkaç saniyelik kilit anında hata veriyor. | `TICKET.md:27` (Murat Kaya notu) + `logs/ornek.log:8` (`WARN sync.tick_skipped code=SQLITE_BUSY`). |
| **RCA-9** | (Son gözden geçirme bulgusu) İlk `429`'dan sonra senkron kuyruğunun bir daha hiç ilerlememesi — yalnız saat `NEXTREACH_NOW` ile sabitken | `sync-worker.ts` `setWait`/`waitLeft` bekleme bitişini yalnız uygulama saatiyle (`now()`) ölçüyordu; saat sabitken (`tests/crm-sync.test.ts` `beforeEach` ve sabit saatle başlatılan süreç) `until` hiç geçmiyor, `syncPendingLeads` hep `ok(0)` dönüyordu. Ayrıca `Retry-After: 0` 5 sn sayılıyordu (`hasat-client.ts` `parseResponse`). Üretimde (gerçek saat) belirti yok; kabul testlerinde «eksik kayıt» olarak görünürdü. | Geçici deney testleri (sabit saat + gerçek bekleme; 5/5 kaldı, düzeltmeden sonra 5/5 geçti) + `tests/crm-sync.test.ts` içindeki «saat sabitken» adımı (düzeltmesiz `3 ≠ 4` ile kalıyor). |

---

## Etki Alanı Haritası (Blast Radius & Contract Check)

- **Dokunulmaz Sözleşmeler (`docs/sozlesme.md`):**
  - `POST /api/leads`, `GET /api/leads`, `POST /api/crm/webhook`, `GET /api/health` uçları ve hata zarfı `{ error: { code, message } }`.
  - Yeni eklenecek T1 uçları: `POST /api/leads/:id/retry` ve `POST /api/crm/reconcile`.
  - Ön yüz modül exportları: `chatbot.js` (`closingMessage`, `startConversation`, `nextReply`) ve `admin-sort.js` (`sortLeads`).
  - Ev kuralları: Modül sınırında `throw` yerine `Result<T>`, zaman okuması yalnız `clock.ts` (`now()`), log'da telefon numarası sıfır sızıntı.
