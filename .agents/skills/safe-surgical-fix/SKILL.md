---
name: safe-surgical-fix
description: Procedure for implementing bug fixes or case features cleanly within existing software architecture without breaking adjacent modules or contracts.
---

# Safe Surgical Fix Runbook ("Bir Yerleri Ezmeden Geliştirme")

1. **Ön Kontrol:** `docs/02_ROOT_CAUSE_ANALYSIS.md` ve `docs/03_ARCHITECTURE_AND_DECISIONS.md` onaylı mı kontrol et.
2. **Mevcut Durum Baseline'ı:** Değişiklikten önce mevcut build ve testlerin durumunu gözlemle.
3. **Sözleşme Koruması:** Değiştirilecek fonksiyon/endpoint/bileşenin dış arayüzünü (input/output contract) koru; genişletme gerekiyorsa opsiyonel veya geriye dönük uyumlu tasarla.
4. **Minimal Diff:** Yalnızca hedef sorunu çözen ve mimari katmanına ait olan satırları değiştir; komşu dosyalarda gereksiz düzenleme yapma.
5. **Savunmacı Sınırlar:** Sınır noktalarında tip doğrulaması, anlamlı hata fırlatma/yakalama ve kaynak temizliği ekle.
6. **Anlık Regresyon Kontrolü:** Değişiklik sonrası hem hedef modülün hem de bağımlı modüllerin derleme, tip ve test kontrollerini çalıştır.
