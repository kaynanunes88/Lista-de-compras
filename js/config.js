// Configuração do Supabase (projeto "Compras").
//
// Aqui entra SOMENTE a chave pública (publishable). Ela pode ficar no navegador
// porque quem protege os dados são as políticas RLS do banco (supabase/schema.sql).
//
// NUNCA coloque neste arquivo a chave secreta (sb_secret_...) nem a service_role:
// elas ignoram o RLS e dariam acesso total ao banco para qualquer visitante.
window.APP_CONFIG = {
  SUPABASE_URL: 'https://rkdzgmrucxiixxmhekwi.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_VGsz4xfxwRhxFSMbv1HwOw_BygIZNQv'
};
