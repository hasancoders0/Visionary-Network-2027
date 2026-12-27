import { join } from "node:path";

type EmailDetail = { label: string; value: string };

type TransactionalEmail = {
  category: string;
  title: string;
  intro: string;
  details?: EmailDetail[];
  action?: { label: string; url: string };
  note: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}

function actionUrl(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
    throw new Error("Invalid email action URL.");
  }
  return escapeHtml(url.toString());
}

/** Table-based layout and inline styles for email clients, including Outlook. */
export function transactionalEmail({ category, title, intro, details = [], action, note }: TransactionalEmail) {
  const e = escapeHtml;
  const rows = details.map(({ label, value }) => `
    <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-size:13px;color:#475569;">${e(label)}</td>
    <td align="right" style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:600;color:#172033;">${e(value)}</td></tr>`).join("");
  const button = action ? `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr>
      <td bgcolor="#2563eb" style="border-radius:7px;">
        <a href="${actionUrl(action.url)}" style="display:inline-block;padding:14px 22px;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;">${e(action.label)}</a>
      </td>
    </tr></table>
    <p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#64748b;overflow-wrap:anywhere;">If the button does not work, copy this link into your browser.<br>
    <a href="${actionUrl(action.url)}" style="color:#1d4ed8;word-break:break-all;">${e(action.url)}</a></p>` : "";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#172033;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${e(title)} · Visionary Network</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f1f5f9"><tr><td align="center" style="padding:32px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #dbe3ef;border-radius:12px;">
      <tr><td bgcolor="#102647" style="padding:24px 28px;background-color:#102647;border-radius:12px 12px 0 0;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td bgcolor="#ffffff" style="width:42px;height:42px;text-align:center;border-radius:8px;">
            <img src="cid:visionary-favicon@vnet-it.com" width="36" height="36" alt="Visionary Network" style="display:block;margin:3px;border:0;outline:none;" />
          </td>
          <td style="padding-left:12px;color:#ffffff;font-size:19px;font-weight:bold;line-height:1.3;">Visionary Network<br><span style="font-size:11px;letter-spacing:1px;color:#5eead4;font-weight:normal;">WORKSPACE</span></td>
        </tr></table>
      </td></tr>
      <tr><td height="3" bgcolor="#14b8a6" style="height:3px;font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr><td style="padding:28px;">
        <p style="margin:0 0 9px;color:#1d4ed8;font-size:11px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;">${e(category)}</p>
        <h1 style="margin:0 0 14px;color:#102647;font-size:26px;line-height:1.25;">${e(title)}</h1>
        <p style="margin:0;color:#334155;font-size:15px;line-height:1.7;">${e(intro)}</p>
        ${details.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;">${rows}</table>` : ""}
        ${button}
      </td></tr>
      <tr><td style="padding:18px 28px 22px;border-top:1px solid #e2e8f0;background-color:#f8fafc;border-radius:0 0 12px 12px;">
        <p style="margin:0;color:#475569;font-size:12px;line-height:1.6;">${e(note)}</p>
        <p style="margin:8px 0 0;color:#64748b;font-size:12px;">Visionary Network · <a href="https://vnet-it.com" style="color:#1d4ed8;text-decoration:none;">vnet-it.com</a></p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  const text = [title, intro, ...details.map(({ label, value }) => `${label}: ${value}`),
    ...(action ? [`${action.label}: ${action.url}`] : []), note, "Visionary Network · https://vnet-it.com"].join("\n\n");
  return {
    html, text,
    attachments: [{
      filename: "visionary-favicon.png",
      path: join(process.cwd(), "public", "assets", "favicon-email.png"),
      cid: "visionary-favicon@vnet-it.com",
      contentType: "image/png",
    }],
  };
}
