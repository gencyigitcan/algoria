# Security, Stability & Non-Regression Guardrails — Algoria

## 1. Stabilite ve "Bir Yerleri Ezmeme" Kuralları
- **Cerrahi Müdahale (Surgical Edits):** Yalnızca kök neden analizinde kanıtlanmış ve `docs/04_EXECUTION_AND_TRACEABILITY.md` içinde onaylanmış dosyalara müdahale et.
- **Sözleşme Koruması:** Mevcut fonksiyon imzalarını, HTTP endpoint yanıt yapılarını, veritabanı sütunlarını ve event şemalarını zorunlu olmadıkça kırma; genişletme gerekiyorsa geriye dönük uyumlu (additive / expand-and-contract) ilerle.
- **Kapsam Dışı Dokunulmazlık:** Çalışan komşu modüllerde "hazır girmişken" refactor, linter formatlaması veya paket güncellemesi yapma.
- **Mevcut Konvansiyona Sadakat:** Projenin mevcut dil, framework, klasörleme, hata yönetimi ve isimlendirme standartlarını koru; yabancı bir pattern dayatma.

## 2. Güvenlik İlkeleri
- Hiçbir koşulda API anahtarı, parola, JWT secret, bağlantı cümlesi veya kişisel veri (PII) kod tabanına veya dokümanlara yazılmaz.
- Dış girdiler (HTTP payload, dosya, DB kaydı ve **LLM çıktıları**) güvenilmez (untrusted) kabul edilir; sınırda şema ve tip doğrulamasından geçirilir.
- Yetkilendirme (AuthZ) ve kiracı/kullanıcı izolasyonu yalnızca UI'da değil servis/veri katmanında doğrulanır.
- Yıkıcı komutlar (`DROP`, toplu `DELETE`, `git reset --hard`, `rm -rf`) açık kullanıcı onayı olmadan çalıştırılmaz.

## 3. Yapay Zeka (AI / LLM) Güvenilirlik İlkeleri
- **Yapılandırılmış Çıktı (Structured Output):** Uygulama içi akışı yönlendiren LLM yanıtları katı JSON/şema doğrulamasına tabi tutulur.
- **Hata Toleransı:** Timeout, rate-limit (429), bozuk model yanıtı ve servis kesintilerine karşı kontrollü retry/backoff ve güvenli fallback davranışı tanımlanır.
- **Prompt Injection Savunması:** Kullanıcı girdisi ile sistem talimatları net biçimde ayrıştırılır; model çıktısı doğrudan çalıştırılabilir kod/SQL/HTML olarak kullanılmaz.
- **Gözlemlenebilirlik:** Hassas içerik sızdırmadan hata kodları, gecikme, token kullanımı ve karar izleri takip edilebilir tutulur.
