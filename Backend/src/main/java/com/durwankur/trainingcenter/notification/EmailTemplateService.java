package com.durwankur.trainingcenter.notification;

import org.springframework.stereotype.Service;

/**
 * Builds professional HTML email templates with the Durwankur brand identity.
 * All transactional emails (welcome, OTP, password reset, contact, reply, invoice notice)
 * go through this service for a consistent, polished look.
 */
@Service
public class EmailTemplateService {

    private static final String BRAND_NAME  = "Durwankur Mobile Training Center";
    private static final String BRAND_COLOR = "#186adc";
    private static final String ACCENT_COLOR = "#f97316";
    private static final String LOGO_EMOJI  = "📱";
    private static final String PHONE_1     = "90287 70001";
    private static final String PHONE_2     = "98232 77619";
    private static final String ADDRESS     = "Pune, Maharashtra, India";

    /**
     * Wraps body content in the standard branded HTML shell.
     */
    public String wrap(String previewText, String bodyHtml) {
        return """
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>%s</title>
            </head>
            <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
              <!-- Preview text (hidden) -->
              <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">%s</div>

              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:32px 12px;">
                <tr>
                  <td align="center">
                    <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">

                      <!-- Header -->
                      <tr>
                        <td style="background:linear-gradient(135deg,%s,#0b4599);padding:28px 32px;text-align:center;">
                          <div style="font-size:28px;line-height:1;margin-bottom:8px;">%s</div>
                          <div style="color:#ffffff;font-size:18px;font-weight:800;font-family:Georgia,serif;letter-spacing:.3px;">%s</div>
                          <div style="color:rgba(255,255,255,.65);font-size:11px;margin-top:4px;letter-spacing:1px;text-transform:uppercase;">Repair &middot; Train &middot; Shop</div>
                        </td>
                      </tr>

                      <!-- Body -->
                      <tr>
                        <td style="padding:32px;">
                          %s
                        </td>
                      </tr>

                      <!-- Footer -->
                      <tr>
                        <td style="background:#f8fafc;padding:24px 32px;border-top:1px solid #e2e8f0;">
                          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="font-size:12px;color:#94a3b8;line-height:1.6;">
                                <strong style="color:#475569;">%s</strong><br>
                                %s<br>
                                📞 %s &nbsp;|&nbsp; %s
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-top:14px;font-size:11px;color:#cbd5e1;">
                                This is an automated message. Please do not reply directly to this email.<br>
                                If you have questions, contact us using the details above.
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>

                    </table>
                    <div style="font-size:11px;color:#cbd5e1;margin-top:16px;">
                      &copy; %d %s. All rights reserved.
                    </div>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """.formatted(
                BRAND_NAME, previewText,
                BRAND_COLOR, LOGO_EMOJI, BRAND_NAME,
                bodyHtml,
                BRAND_NAME, ADDRESS, PHONE_1, PHONE_2,
                java.time.Year.now().getValue(), BRAND_NAME
            );
    }

    /** Generic heading + paragraph layout */
    public String heading(String text) {
        return "<h2 style=\"margin:0 0 16px;font-size:20px;font-weight:800;color:#0f172a;\">" + esc(text) + "</h2>";
    }

    public String paragraph(String text) {
        return "<p style=\"margin:0 0 16px;font-size:14px;line-height:1.7;color:#475569;\">" + escNl(text) + "</p>";
    }

    public String greeting(String name) {
        return "<p style=\"margin:0 0 16px;font-size:14px;color:#0f172a;\">Hi <strong>" + esc(name) + "</strong>,</p>";
    }

    /** Large highlighted OTP code box */
    public String otpBox(String code) {
        return """
            <div style="text-align:center;margin:24px 0;">
              <div style="display:inline-block;background:linear-gradient(135deg,#eaf3ff,#f5f3ff);border:2px dashed %s;border-radius:12px;padding:18px 36px;">
                <div style="font-size:11px;color:#64748b;letter-spacing:2px;text-transform:uppercase;margin-bottom:6px;">Your Verification Code</div>
                <div style="font-size:34px;font-weight:900;letter-spacing:8px;color:#0f172a;font-family:Georgia,serif;">%s</div>
              </div>
            </div>
            <p style="text-align:center;font-size:12px;color:#94a3b8;margin:0 0 16px;">
              ⏱ This code expires in <strong>10 minutes</strong>. Do not share it with anyone.
            </p>
            """.formatted(BRAND_COLOR, esc(code));
    }

    /** Call-to-action button */
    public String button(String label, String url) {
        return """
            <div style="text-align:center;margin:24px 0;">
              <a href="%s" style="display:inline-block;background:linear-gradient(135deg,%s,#0b4599);color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 32px;border-radius:10px;box-shadow:0 4px 12px rgba(24,106,220,0.3);">
                %s →
              </a>
            </div>
            """.formatted(esc(url), BRAND_COLOR, esc(label));
    }

    /** Info box (light blue) */
    public String infoBox(String text) {
        return """
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:14px 16px;margin:0 0 16px;font-size:13px;color:#1d4ed8;line-height:1.6;">
              ℹ️ %s
            </div>
            """.formatted(escNl(text));
    }

    /** Success box (green) */
    public String successBox(String text) {
        return """
            <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:14px 16px;margin:0 0 16px;font-size:13px;color:#166534;line-height:1.6;">
              ✅ %s
            </div>
            """.formatted(escNl(text));
    }

    /** Warning box (orange) */
    public String warningBox(String text) {
        return """
            <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:14px 16px;margin:0 0 16px;font-size:13px;color:#c2410c;line-height:1.6;">
              ⚠️ %s
            </div>
            """.formatted(escNl(text));
    }

    /** Key-value detail table (for order/repair summaries) */
    public String detailsTable(java.util.Map<String,String> rows) {
        StringBuilder sb = new StringBuilder();
        sb.append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:0 0 16px;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;\">");
        boolean alt = false;
        for (var e : rows.entrySet()) {
            String bg = alt ? "#f8fafc" : "#ffffff";
            sb.append("<tr style=\"background:").append(bg).append(";\">");
            sb.append("<td style=\"padding:10px 14px;font-size:12px;color:#64748b;font-weight:600;width:40%;border-bottom:1px solid #f1f5f9;\">").append(esc(e.getKey())).append("</td>");
            sb.append("<td style=\"padding:10px 14px;font-size:13px;color:#0f172a;font-weight:700;border-bottom:1px solid #f1f5f9;\">").append(esc(e.getValue())).append("</td>");
            sb.append("</tr>");
            alt = !alt;
        }
        sb.append("</table>");
        return sb.toString();
    }

    /** A styled blockquote for displaying the original user message (contact form, replies) */
    public String quoteBlock(String text) {
        return """
            <div style="border-left:4px solid %s;background:#f8fafc;border-radius:0 8px 8px 0;padding:14px 16px;margin:0 0 16px;font-size:13px;color:#475569;line-height:1.7;font-style:italic;">
              %s
            </div>
            """.formatted(BRAND_COLOR, escNl(text));
    }

    /** Signature block */
    public String signature() {
        return """
            <p style="margin:24px 0 0;font-size:14px;color:#475569;">
              Best regards,<br>
              <strong style="color:#0f172a;">Team Durwankur</strong><br>
              <span style="font-size:12px;color:#94a3b8;">Mobile Repair &middot; Training &middot; Spare Parts</span>
            </p>
            """;
    }

    public String divider() {
        return "<hr style=\"border:none;border-top:1px solid #e2e8f0;margin:20px 0;\">";
    }

    private String esc(String s) {
        if (s == null) return "";
        return s.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;");
    }

    private String escNl(String s) {
        return esc(s).replace("\n", "<br>");
    }
}
