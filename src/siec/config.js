// Połączenie z bazą Supabase – ten sam projekt „kulfony” i te same konta co w części 1.
// Klucz „publishable” jest z założenia publiczny (może leżeć w kodzie strony).
// Bezpieczeństwo zapewniają reguły RLS w bazie (supabase/k2_schema.sql), nie ukrycie klucza.
export const KONFIG = {
  url: 'https://wecliigtqwzvwgtnhzbn.supabase.co',
  klucz: 'sb_publishable_s-x8OBXvT87NM-uBo8voQA_vxpWNHim',
  domena: 'kulfony.gra',        // konto „franek” = franek@kulfony.gra
  kanal: 'kulfony2:swiat'       // osobny kanał części 2 (część 1 używa „kulfony:swiat”)
};
