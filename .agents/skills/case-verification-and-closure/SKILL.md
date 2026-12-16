---
name: case-verification-and-closure
description: Final verification gate and executive closure checklist ensuring root cause resolution, zero regressions, architectural compliance, and full traceability.
---

# Case Verification & Closure Runbook

Case'i kapatmadan önce aşağıdaki kontrol listesini eksiksiz doğrula:

1. **Reproduction Kanıtı:** Kök nedendeki senaryo artık deterministik olarak doğru çalışıyor mu?
2. **Regresyon Kanıtı:** Build, lint, type-check ve mevcut birim/entegrasyon testleri hatasız geçiyor mu?
3. **Sınır Durumları (Edge Cases):** Boş/geçersiz girdi, eşzamanlılık, zaman aşımı ve AI model hata/fallback durumları kontrol edildi mi?
4. **Diff Denetimi:** Değişen tüm dosyalar incelendi mi; unutulmuş debug kodu, geçici dosya veya secret/token kalmadığından emin olundu mu?
5. **İzlenebilirlik ve Raporlama:** `docs/04_EXECUTION_AND_TRACEABILITY.md` ve `docs/05_VERIFICATION_AND_CLOSURE.md` belgeleri gerçek test çıktılarıyla güncellendi mi?
