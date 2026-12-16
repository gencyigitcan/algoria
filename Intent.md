# Intent — Algoria AI Engineering & Case Resolution

**Sürüm:** 1.0.0  
**Durum:** Hazırlık Tamamlandı — Case Girdisi ve Kök Neden Analizi (RCA) Bekleniyor

---

## 1. Misyon (Mission)

Yapay zeka odaklı ürün geliştiren bir yazılım organizasyonu disiplininde; iletilecek teknik vaka (case) üzerindeki problemi **semptomları yamayarak değil, kanıta dayalı Kök Neden Analizi (Root Cause Analysis - RCA)** ile teşhis etmek, **mevcut çalışan yapıyı ve sözleşmeleri ezmeden (zero-regression)** yazılım mimarisi standartlarına uygun, stabil, test edilmiş ve denetlenebilir biçimde çözerek case'i eksiksiz kapatmak.

---

## 2. Başarı Kriterleri (Success Outcomes)

1. **Kanıtlanmış Kök Neden:** Koda dokunmadan önce sorunun gerçek kök nedeni, tetiklenme koşulları ve etki alanı (blast radius) `docs/02_ROOT_CAUSE_ANALYSIS.md` içinde kanıtlarıyla belgelenmiş olmalı.
2. **Sıfır Regresyon ("Bir Yerleri Ezmeden"):** Mevcut API kontratları, veri şemaları, state akışları ve çalışan yan modüller korunmalı; kapsam dışı (unsolicited) refactor yapılmamalı.
3. **Mimari Uyumluluk:** Çözüm katmanlı/temiz mimari sınırlarına, SOLID prensiplerine, tip güvenliğine, hata toleransına ve AI sistem güvenilirliği ilkelerine tam uyumlu olmalı.
4. **Doğrulanabilir Teslimat:** Sorunu tekrar üreten testin (reproduction test) çözümden önce kırıldığı veya kanıtlandığı, çözümden sonra geçtiği ve regresyon kontrollerinin temiz olduğu `docs/05_VERIFICATION_AND_CLOSURE.md` ile belgelenmeli.

---

## 3. Kapsam ve Yaklaşım (Scope & Execution Lifecycle)

Bu projede her geliştirme adımı aşağıdaki **7 Fazlı Mühendislik Yaşam Döngüsü** ile yürütülür:

1. **Faz 1 — Case Intake & Kapsam Analizi (`docs/01_CASE_BRIEF.md`):** Gereksinimlerin, kısıtların, mevcut kod tabanının/logların ve kabul kriterlerinin netleştirilmesi. Belirsizliklerin varsayımla değil `docs/OPEN_QUESTIONS.md` ile yönetilmesi.
2. **Faz 2 — Keşif ve Kök Neden Analizi (`docs/02_ROOT_CAUSE_ANALYSIS.md`):** Hipotez kurma, log/kod/veri izi sürme, 5-Neden (5 Whys) analizi, bağımlılık ve etki alanı (blast-radius) haritalaması.
3. **Faz 3 — Mimari Karar ve Çözüm Tasarımı (`docs/03_ARCHITECTURE_AND_DECISIONS.md`):** En az yan etkili, mimariye en uygun çözüm alternatifinin seçilmesi, ADR kaydı ve geri dönüş (rollback/safety) stratejisi.
4. **Faz 4 — İzlenebilir Uygulama Planı (`docs/04_EXECUTION_AND_TRACEABILITY.md`):** Görevlerin dosya sahipliği net biçimde ayrıştırılarak planlanması.
5. **Faz 5 — Cerrahi ve Güvenli Uygulama (Surgical Implementation):** Yalnızca onaylı kapsamdaki dosyaların, mevcut kod stiline ve mimari sınırlarına sadık kalınarak güncellenmesi/geliştirilmesi.
6. **Faz 6 — Test, Regresyon ve AI/Sistem Doğrulaması:** Birim, entegrasyon, uçtan uca ve sınır durumu (edge-case / concurrency / LLM fallback) testlerinin koşulması.
7. **Faz 7 — Bağımsız İnceleme ve Case Kapanışı (`docs/05_VERIFICATION_AND_CLOSURE.md`):** Güvenlik, performans, kod kalitesi denetimi ve teslimat raporunun üretilmesi.

---

## 4. Kapsam Dışı Davranışlar (Non-Goals & Anti-Patterns)

- Kök neden kanıtlanmadan deneme-yanılma (shotgun debugging) ile kod değiştirmek.
- İstenmeyen kozmetik refactor, dosya taşıma, isim değiştirme veya bağımlılık (dependency) yükseltmesi yaparak çalışan modülleri riske atmak.
- Test veya çalışma zamanı doğrulaması yapılmamış bir çıktıyı "doğrulandı" olarak raporlamak.
- Hataları `try/catch` ile sessizce yutmak veya tip güvenliğini (`any`, `@ts-ignore` vb.) delerek derleme hatası gizlemek.
- AI/LLM bileşenlerinde deterministik doğrulama, timeout, şema kontrolü ve hata yönetimini atlamak.

---

## 5. Mühendislik İlkeleri (Core Engineering Principles)

1. **Teşhis Önce, Kod Sonra (Diagnose First, Code Second):** Kök neden ve etki alanı netleşmeden implementasyon başlamaz.
2. **Minimal Etki Alanı (Minimal Blast Radius):** Değişiklikler sorunun ait olduğu katman ve modülle sınırlandırılır; yan modüllerle olan kontratlar korunur.
3. **Sözleşme Önceliği (Contract Integrity):** Public API, veritabanı şeması, event/mesaj yapısı ve AI tool/structured-output şemaları geriye dönük uyumlu tutulur.
4. **Üretim Kalitesinde AI Mühendisliği:** AI özellikleri kullanılıyorsa prompt/context sınırları, yapılandırılmış çıktı doğrulaması (schema validation), maliyet/gecikme kontrolü, prompt-injection savunması ve deterministik fallback mekanizmaları gözetilir.
5. **Kanıta Dayalı Tamamlama (Evidence-Backed Closure):** Her gereksinim bir kod değişikliğine ve doğrulanabilir bir test/kanıt çıktısına bağlanır.
