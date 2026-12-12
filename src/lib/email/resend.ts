const RESEND_API_URL = 'https://api.resend.com/emails';
const DEFAULT_FROM_EMAIL = 'PrépaCampus <onboarding@resend.dev>';
const PREPARATION_CTA_URL = 'https://prepas-campus.vercel.app/entretien/preparation';
const WHATSAPP_DISPLAY = '+221 76 484 40 51';
const WHATSAPP_URL = 'https://wa.me/221764844051';

export interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export interface SendEmailResult {
  sent: boolean;
  skipped: boolean;
  id?: string;
  reason?: 'RESEND_NOT_CONFIGURED';
  error?: string;
}

/**
 * Indique si la clé API Resend est configurée côté serveur.
 */
export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim().length > 0);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapEmailLayout(params: {
  preheader: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const ctaLabel = escapeHtml(params.ctaLabel || 'Lancer ma simulation Campus France');
  const ctaUrl = params.ctaUrl || PREPARATION_CTA_URL;

  return `<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(params.heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f6fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(params.preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f6fb;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 4px 24px rgba(15,23,42,0.06);">
            <tr>
              <td style="background-color:#05070E;padding:24px 32px;border-bottom:3px solid #0066FF;">
                <span style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">Prépa<span style="color:#38BDF8;">Campus</span></span>
                <p style="margin:6px 0 0;font-size:12px;color:#94a3b8;">Simulateur IA d'entretien Campus France</p>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:700;color:#0f172a;">${escapeHtml(params.heading)}</h1>
                ${params.bodyHtml}
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0 12px;">
                  <tr>
                    <td align="center" style="border-radius:10px;background-color:#0066FF;">
                      <a href="${ctaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">${ctaLabel}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background-color:#f8fafc;padding:20px 32px;border-top:1px solid #e2e8f0;">
                <p style="margin:0 0 6px;font-size:13px;color:#475569;">
                  Besoin d'aide ou d'un accompagnement ? Contactez notre équipe sur WhatsApp :
                  <a href="${WHATSAPP_URL}" target="_blank" rel="noopener noreferrer" style="color:#0066FF;font-weight:600;text-decoration:none;">${WHATSAPP_DISPLAY}</a>
                </p>
                <p style="margin:0;font-size:12px;color:#94a3b8;">
                  PrépaCampus — Outil pédagogique indépendant de préparation à l'entretien Campus France.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * Envoie un e-mail transactionnel via l'API HTTP Resend (sans dépendance npm supplémentaire).
 * Retourne proprement `{ sent: false, skipped: true, reason: 'RESEND_NOT_CONFIGURED' }` si `RESEND_API_KEY` est absente.
 */
export async function sendEmail(params: SendEmailParams): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      skipped: true,
      reason: 'RESEND_NOT_CONFIGURED',
    };
  }

  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;

  try {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(params.to) ? params.to : [params.to],
        subject: params.subject,
        html: params.html,
        ...(params.text ? { text: params.text } : {}),
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      error?: { message?: string };
    };

    if (!response.ok) {
      return {
        sent: false,
        skipped: false,
        error:
          payload.message ||
          payload.error?.message ||
          `Erreur Resend HTTP ${response.status}`,
      };
    }

    return {
      sent: true,
      skipped: false,
      id: payload.id,
    };
  } catch (err: unknown) {
    return {
      sent: false,
      skipped: false,
      error: err instanceof Error ? err.message : "Erreur réseau lors de l'envoi Resend.",
    };
  }
}

export async function sendWelcomeEmail({
  to,
  fullName,
}: {
  to: string;
  fullName?: string | null;
}): Promise<SendEmailResult> {
  const greeting = fullName?.trim()
    ? `Bonjour ${escapeHtml(fullName.trim())},`
    : 'Bonjour,';

  const html = wrapEmailLayout({
    preheader: 'Bienvenue sur PrépaCampus ! Votre simulation d’essai vous attend.',
    heading: 'Bienvenue sur PrépaCampus',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">${greeting}</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
        Votre compte <strong>PrépaCampus</strong> est prêt. Vous disposez d'une simulation d'essai offerte pour tester notre jury IA vocal dans les conditions réelles de l'entretien Campus France.
      </p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
        Préparez votre parcours académique, vos motivations et votre projet professionnel, puis recevez un bilan structuré pour corriger vos points faibles avant le jour J.
      </p>
    `,
    ctaLabel: 'Démarrer ma préparation',
  });

  return sendEmail({
    to,
    subject: 'Bienvenue sur PrépaCampus — Préparez votre entretien Campus France',
    html,
  });
}

export async function sendPackReceiptEmail({
  to,
  packName,
  creditsAdded,
  newBalance,
  reference,
  amountLabel,
}: {
  to: string;
  packName: string;
  creditsAdded: number;
  newBalance: number;
  reference: string;
  amountLabel?: string;
}): Promise<SendEmailResult> {
  const safePackName = escapeHtml(packName);
  const safeReference = escapeHtml(reference);
  const safeAmount = amountLabel ? escapeHtml(amountLabel) : null;

  const html = wrapEmailLayout({
    preheader: `Confirmation de votre recharge ${packName} (+${creditsAdded} simulations).`,
    heading: 'Confirmation de votre recharge PrépaCampus',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">Bonjour,</p>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#334155;">
        Votre pack a bien été activé sur votre compte PrépaCampus. Voici le récapitulatif de votre transaction :
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:0 0 18px;">
        <tr>
          <td style="padding:14px 18px;font-size:14px;color:#475569;border-bottom:1px solid #e2e8f0;">Pack activé</td>
          <td align="right" style="padding:14px 18px;font-size:14px;font-weight:600;color:#0f172a;border-bottom:1px solid #e2e8f0;">${safePackName}</td>
        </tr>
        ${
          safeAmount
            ? `<tr>
          <td style="padding:14px 18px;font-size:14px;color:#475569;border-bottom:1px solid #e2e8f0;">Montant</td>
          <td align="right" style="padding:14px 18px;font-size:14px;font-weight:600;color:#0f172a;border-bottom:1px solid #e2e8f0;">${safeAmount}</td>
        </tr>`
            : ''
        }
        <tr>
          <td style="padding:14px 18px;font-size:14px;color:#475569;border-bottom:1px solid #e2e8f0;">Simulations ajoutées</td>
          <td align="right" style="padding:14px 18px;font-size:14px;font-weight:600;color:#059669;border-bottom:1px solid #e2e8f0;">+${creditsAdded}</td>
        </tr>
        <tr>
          <td style="padding:14px 18px;font-size:14px;color:#475569;border-bottom:1px solid #e2e8f0;">Nouveau solde</td>
          <td align="right" style="padding:14px 18px;font-size:14px;font-weight:700;color:#0f172a;border-bottom:1px solid #e2e8f0;">${newBalance} simulation(s)</td>
        </tr>
        <tr>
          <td style="padding:14px 18px;font-size:14px;color:#475569;">Référence</td>
          <td align="right" style="padding:14px 18px;font-size:13px;font-family:monospace;color:#334155;">${safeReference}</td>
        </tr>
      </table>
    `,
    ctaLabel: 'Lancer une simulation maintenant',
  });

  return sendEmail({
    to,
    subject: `Reçu PrépaCampus — ${packName} (${reference})`,
    html,
  });
}

export async function sendFollowUpRelanceEmail({
  to,
  fullName,
  customSubject,
  customMessage,
}: {
  to: string;
  fullName?: string | null;
  customSubject?: string | null;
  customMessage?: string | null;
}): Promise<SendEmailResult> {
  const greeting = fullName?.trim()
    ? `Bonjour ${escapeHtml(fullName.trim())},`
    : 'Bonjour,';

  const messageParagraphs = customMessage?.trim()
    ? customMessage
        .trim()
        .split(/\n{2,}/)
        .map(
          (paragraph) =>
            `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">${escapeHtml(paragraph).replace(/\n/g, '<br />')}</p>`
        )
        .join('')
    : `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
        Votre entretien Campus France approche et une préparation régulière fait toute la différence face au conseiller.
      </p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
        Reprenez votre entraînement sur <strong>PrépaCampus</strong> pour tester votre discours à l'oral et obtenir des retours concrets sur la cohérence de votre projet d'études en France.
      </p>
    `;

  const resolvedSubject =
    customSubject?.trim() ||
    'PrépaCampus — Continuez votre préparation à l’entretien Campus France';

  const html = wrapEmailLayout({
    preheader: 'Votre préparation à l’entretien Campus France vous attend sur PrépaCampus.',
    heading: resolvedSubject,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">${greeting}</p>
      ${messageParagraphs}
    `,
    ctaLabel: 'Reprendre mon entraînement',
  });

  return sendEmail({
    to,
    subject: resolvedSubject,
    html,
  });
}
