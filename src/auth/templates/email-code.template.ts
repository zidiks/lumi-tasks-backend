/**
 * Brand tokens mirrored from the app design system (lib/app/theme/app_tokens.dart).
 * Keep these in sync with the Flutter onboarding screens.
 */
const BRAND = {
  name: 'Arqe',
  tagline: 'Focus, finally.',
  accent: '#FC8A4D', // AppSemanticTokens.accentPrimary
  accentSoft: '#FFF0E6', // accent @ ~12% over white, for soft fills
  ink: '#141413', // textPrimary
  muted: '#9E9E9E', // textSecondary
  surface: '#FCFCFC', // backgroundPrimary
  cell: '#F5F5F5', // backgroundTertiary
  background: '#F0F0F0', // backgroundSecondary
  border: '#EBEBEB', // strokeDefault
};

const FONT = "'PT Root UI','Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const CODE_TTL_HINT = '10 minutes';

/**
 * Renders the branded verification-email body. Returns both an HTML version and
 * a plain-text fallback so clients without HTML still receive the code.
 */
export function renderEmailCodeTemplate(code: string): {
  html: string;
  text: string;
} {
  const digits = code
    .split('')
    .map(
      (digit) => `<td style="
        width:56px;height:56px;
        text-align:center;vertical-align:middle;
        font-family:${FONT};
        font-size:24px;font-weight:500;letter-spacing:-0.6px;
        color:${BRAND.ink};
        background:${BRAND.cell};
        border-radius:56px;
      ">${digit}</td>`,
    )
    .join('<td style="width:8px"></td>');

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light only" />
    <title>${BRAND.name} verification code</title>
  </head>
  <body style="margin:0;padding:0;background:${BRAND.background};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.background};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:420px;width:100%;">
            <tr>
              <td style="padding:0 4px 20px;">
                <span style="
                  display:inline-block;
                  font-family:${FONT};
                  font-size:22px;font-weight:700;letter-spacing:-0.7px;
                  color:${BRAND.ink};
                ">${BRAND.name}</span>
              </td>
            </tr>
            <tr>
              <td style="
                background:${BRAND.surface};
                border:1px solid ${BRAND.border};
                border-radius:24px;
                padding:40px 32px;
              ">
                <h1 style="
                  margin:0 0 8px;
                  font-family:${FONT};
                  font-size:20px;font-weight:700;letter-spacing:-0.7px;
                  color:${BRAND.ink};
                ">Go check your inbox — oh, you're here.</h1>
                <p style="
                  margin:0 0 28px;
                  font-family:${FONT};
                  font-size:16px;line-height:20px;letter-spacing:-0.8px;
                  color:${BRAND.muted};
                ">
                  Enter this 5-digit code to get in. It expires in
                  ${CODE_TTL_HINT}.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
                  <tr>${digits}</tr>
                </table>
                <p style="
                  margin:0;
                  font-family:${FONT};
                  font-size:14px;line-height:18px;letter-spacing:-0.5px;
                  color:${BRAND.muted};
                ">
                  Didn't request this? You can safely ignore this email — no one
                  can get in without the code.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 8px 0;text-align:center;">
                <p style="
                  margin:0;
                  font-family:${FONT};
                  font-size:13px;line-height:18px;letter-spacing:-0.3px;
                  color:${BRAND.muted};
                ">
                  ${BRAND.name} · ${BRAND.tagline}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `${BRAND.name} — ${BRAND.tagline}`,
    '',
    `Your code is: ${code}`,
    `It expires in ${CODE_TTL_HINT}.`,
    '',
    "Didn't request this? You can safely ignore this email.",
  ].join('\n');

  return { html, text };
}
