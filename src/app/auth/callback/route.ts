import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * Route de callback OAuth, vérification d'email et réinitialisation de mot de passe Supabase Auth.
 * Supporte à la fois le flux PKCE (?code=...) et le flux token_hash (?token_hash=...&type=recovery).
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const rawNext = searchParams.get('next') ?? '/';
  // Protection contre les redirections externes arbitraires (Open Redirect)
  const safeNext = (rawNext.startsWith('/') && !rawNext.startsWith('//')) ? rawNext : '/';

  const supabase = await createServerSupabaseClient();
  let authSucceeded = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      authSucceeded = true;
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      authSucceeded = true;
    }
  }

  if (authSucceeded) {
    // Si réinitialisation de mot de passe, rediriger directement vers l'écran de nouveau mot de passe
    if (type === 'recovery' || safeNext.startsWith('/auth/reinitialiser-mot-de-passe')) {
      return NextResponse.redirect(`${origin}/auth/reinitialiser-mot-de-passe`);
    }

    // Garantir l'attribution immédiate du crédit de bienvenue (1 simulation offerte)
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // 1. Tenter la RPC dédiée
        await supabase.rpc('get_or_create_user_credits', { p_user_id: user.id });

        // 2. Vérifier si la ligne existe dans user_credits
        const { data: creditRow } = await supabase
          .from('user_credits')
          .select('balance')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!creditRow) {
          await supabase.from('user_credits').insert({
            user_id: user.id,
            balance: 1,
          });
        }
      }
    } catch (err) {
      console.warn('[Auth Callback] Erreur initialisation crédits offerts:', err);
    }

    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  if (type === 'recovery' || safeNext.startsWith('/auth/reinitialiser-mot-de-passe')) {
    return NextResponse.redirect(`${origin}/auth/mot-de-passe-oublie?error=link_expired`);
  }

  return NextResponse.redirect(`${origin}/auth/connexion?error=auth_callback_failed`);
}
