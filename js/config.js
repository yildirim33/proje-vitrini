// ============================================================
//  SİTE AYARLARI — sadece bu dosyayı düzenlemen yeterli
// ============================================================
//  1) Supabase panelinde: Project Settings → API Keys
//     "Publishable key" (sb_publishable_... ile başlar) değerini kopyala.
//     Eski projelerde bunun adı "anon public" key olabilir, o da çalışır.
//  2) Project URL: Supabase panelinin üstündeki "Connect" butonunda
//     ya da Project Settings → Data API sayfasında yazar.
//     Şuna benzer: https://abcdefghijkl.supabase.co
//
//  Bu iki değer herkese açık olabilir (tarayıcıda zaten görünür).
//  Güvenliği veritabanındaki RLS kuralları sağlar.
//  "secret" ya da "service_role" anahtarını ASLA buraya yazma.
// ============================================================

export const CONFIG = {
  // Sitenin adı: logo, sekme başlığı ve alt bilgide görünür
  SITE_NAME: 'ProjeVitrini',

  // Supabase proje adresi
  SUPABASE_URL: 'https://lccoxnitvbnfxxvwqtau.supabase.co',

  // Supabase publishable (anon) anahtarı
  SUPABASE_KEY: 'sb_publishable_IxiJNn926qiw8b60Hwzwhw_QaqZz32n',

  // Dosyaların yükleneceği depolama alanı (SQL dosyasıyla aynı olmalı)
  BUCKET: 'project-files',
};
