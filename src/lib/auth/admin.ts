import type { SupabaseClient, User } from '@supabase/supabase-js';

/**
 * Vérifie si un e-mail est autorisé via la variable d'environnement serveur ADMIN_EMAILS.
 */
export function isEnvAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const rawList = process.env.ADMIN_EMAILS || '';
  if (!rawList.trim()) return false;

  const normalized = email.trim().toLowerCase();
  const allowed = rawList
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(normalized);
}

/**
 * Vérifie l'accès administrateur côté serveur en combinant :
 * 1. La table PostgreSQL `public.app_admins` via RPC `is_app_admin()`
 * 2. La variable d'environnement serveur `ADMIN_EMAILS` (optionnelle)
 */
export async function checkAdminStatus(
  supabase: SupabaseClient,
  user: User | null
): Promise<{ isAdmin: boolean; schemaReady: boolean }> {
  if (!user || !user.email) {
    return { isAdmin: false, schemaReady: true };
  }

  try {
    const { data, error } = await supabase.rpc('is_app_admin');
    if (error) {
      const msg = error.message || '';
      const isMissingSchema =
        msg.includes('Could not find the function') ||
        msg.includes('does not exist') ||
        error.code === 'PGRST202' ||
        error.code === '42883';

      if (isMissingSchema) {
        return { isAdmin: isEnvAdminEmail(user.email), schemaReady: false };
      }

      return { isAdmin: isEnvAdminEmail(user.email), schemaReady: true };
    }

    return {
      isAdmin: Boolean(data) || isEnvAdminEmail(user.email),
      schemaReady: true,
    };
  } catch {
    return { isAdmin: isEnvAdminEmail(user.email), schemaReady: true };
  }
}

const FREE_TEST_WHITELIST_EMAILS = ['fatou442@gmail.com'];

/**
 * Vérifie si l'utilisateur est autorisé à utiliser les recharges gratuites de test
 * (compte administrateur ou e-mail de test autorisé explicitement).
 */
export async function checkFreeTestAccess(
  supabase: SupabaseClient,
  user: User | null
): Promise<boolean> {
  if (!user || !user.email) {
    return false;
  }

  const normalizedEmail = user.email.trim().toLowerCase();
  if (FREE_TEST_WHITELIST_EMAILS.includes(normalizedEmail)) {
    return true;
  }

  const { isAdmin } = await checkAdminStatus(supabase, user);
  return isAdmin;
}
