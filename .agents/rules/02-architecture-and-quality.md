---
trigger: always_on
description: "Enforces software architecture boundaries, AI engineering reliability, and honest test verification."
---

# Architecture, AI Reliability & Verification Rules

- **Mimari Uyumluluk:** Projenin mevcut katman sınırlarına, bağımlılık yönüne, tip güvenliğine ve hata yönetimi desenlerine sadık kal.
- **AI Güvenilirliği:** LLM/AI çağrılarında yapılandırılmış çıktı şeması (structured output validation), timeout/fallback mekanizması ve prompt-injection sınırlarını koru.
- **Kanıta Dayalı Teslimat:** Her değişikliği tekrar üretilebilir test, build ve regresyon kontrolüyle doğrula; çalıştırılmamış hiçbir kontrolü "geçti" olarak raporlama.
- **İzlenebilirlik:** Kararları `docs/03_ARCHITECTURE_AND_DECISIONS.md`, izlenebilirliği `docs/04_EXECUTION_AND_TRACEABILITY.md` ve doğrulama sonuçlarını `docs/05_VERIFICATION_AND_CLOSURE.md` ile senkron tut.
