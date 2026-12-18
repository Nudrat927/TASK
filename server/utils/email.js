import nodemailer from 'nodemailer';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return '#';
}

export function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

function createTransporter() {
  if (isSmtpConfigured()) {
    const port = Number(process.env.SMTP_PORT || 587);
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return nodemailer.createTransport({ jsonTransport: true });
}

function wrapEmailLayout(title, bodyHtml) {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:20px 28px;border-bottom:1px solid #e2e8f0;background:#0f172a;color:#ffffff;">
        <span style="font-size:16px;font-weight:700;letter-spacing:-0.01em;">Kestrel Supply</span>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;border-top:1px solid #e2e8f0;background:#f8fafc;font-size:12px;color:#64748b;">
        Kestrel Supply Inventory &amp; Order Management System
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function dispatchEmail({ to, subject, html, text }) {
  const transporter = createTransporter();
  const from = process.env.SMTP_FROM || 'Kestrel Supply <noreply@kestrels.example>';
  const info = await transporter.sendMail({
    from,
    to,
    subject,
    html,
    text,
  });
  if (!isSmtpConfigured()) {
    console.info(`[Email Preview Transport] To: ${to} | Subject: ${subject}`);
  }
  return info;
}

// 1. User Signup Verification Email
export async function sendVerificationEmail(user, verifyUrl) {
  const safeUrl = sanitizeHttpUrl(verifyUrl);
  const safeName = escapeHtml(user.name);
  const html = wrapEmailLayout(
    'Verify your Kestrel Supply account',
    `<h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">Confirm your email address</h1>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Hello ${safeName},</p>
     <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">Thank you for registering with Kestrel Supply. Verify your email address to activate sign-in access and place orders.</p>
     <p style="margin:0 0 24px;">
       <a href="${escapeHtml(safeUrl)}" style="display:inline-block;padding:12px 22px;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;border-radius:8px;">Verify Email Address</a>
     </p>
     <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">If the button does not work, copy this link into your browser:<br />${escapeHtml(safeUrl)}</p>`
  );
  return dispatchEmail({
    to: user.email,
    subject: 'Verify your Kestrel Supply account',
    html,
    text: `Hello ${user.name}, verify your email address at: ${safeUrl}`,
  });
}

// 2. Email Verification Confirmed Email
export async function sendVerificationSuccessEmail(user) {
  const safeName = escapeHtml(user.name);
  const html = wrapEmailLayout(
    'Account verified',
    `<h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">Your account is verified</h1>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Hello ${safeName},</p>
     <p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Your email address has been verified. You can now sign in, browse inventory, and track orders in real time.</p>`
  );
  return dispatchEmail({
    to: user.email,
    subject: 'Kestrel Supply account verified',
    html,
    text: `Hello ${user.name}, your Kestrel Supply account is now verified.`,
  });
}

// 3. Forgot Password Email
export async function sendPasswordResetEmail(user, resetUrl) {
  const safeUrl = sanitizeHttpUrl(resetUrl);
  const safeName = escapeHtml(user.name);
  const html = wrapEmailLayout(
    'Reset your password',
    `<h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">Password reset request</h1>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Hello ${safeName},</p>
     <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">We received a request to reset your Kestrel Supply password. This link expires in 1 hour.</p>
     <p style="margin:0 0 24px;">
       <a href="${escapeHtml(safeUrl)}" style="display:inline-block;padding:12px 22px;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;border-radius:8px;">Reset Password</a>
     </p>
     <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">If you did not request a reset, you can safely ignore this email.</p>`
  );
  return dispatchEmail({
    to: user.email,
    subject: 'Reset your Kestrel Supply password (expires in 1 hour)',
    html,
    text: `Hello ${user.name}, reset your password within 1 hour: ${safeUrl}`,
  });
}

// 4. Password Reset / Update Confirmation Email
export async function sendPasswordResetSuccessEmail(user) {
  const safeName = escapeHtml(user.name);
  const html = wrapEmailLayout(
    'Password updated',
    `<h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">Password updated successfully</h1>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Hello ${safeName},</p>
     <p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Your Kestrel Supply account password has been updated. If you did not authorize this change, contact an administrator immediately.</p>`
  );
  return dispatchEmail({
    to: user.email,
    subject: 'Your Kestrel Supply password was updated',
    html,
    text: `Hello ${user.name}, your Kestrel Supply password was successfully updated.`,
  });
}

// 5. Order Placement Itemized Confirmation Email
export async function sendOrderConfirmationEmail(user, order) {
  const safeName = escapeHtml(user.name);
  const orderId = escapeHtml(String(order._id).slice(-8).toUpperCase());
  const rowsHtml = (order.items || [])
    .map(
      (item) => `<tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:14px;color:#0f172a;">${escapeHtml(item.name)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:14px;color:#334155;text-align:right;font-family:monospace;">${Number(item.quantity)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:14px;color:#0f172a;text-align:right;font-family:monospace;">$${(Number(item.price) * Number(item.quantity)).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const html = wrapEmailLayout(
    `Order #${orderId} Confirmed`,
    `<h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">Order #${orderId} Confirmed</h1>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Hello ${safeName}, thank you for your order. Inventory has been reserved and your order is currently <strong>${escapeHtml(order.status)}</strong>.</p>
     <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;border-collapse:collapse;">
       <thead>
         <tr>
           <th align="left" style="padding:8px;border-bottom:2px solid #e2e8f0;font-size:12px;color:#64748b;">Item</th>
           <th align="right" style="padding:8px;border-bottom:2px solid #e2e8f0;font-size:12px;color:#64748b;">Qty</th>
           <th align="right" style="padding:8px;border-bottom:2px solid #e2e8f0;font-size:12px;color:#64748b;">Line Total</th>
         </tr>
       </thead>
       <tbody>${rowsHtml}</tbody>
       <tfoot>
         <tr>
           <td colspan="2" style="padding:12px 8px;font-size:15px;font-weight:700;color:#0f172a;">Total Amount</td>
           <td align="right" style="padding:12px 8px;font-size:15px;font-weight:700;color:#0f172a;font-family:monospace;">$${Number(order.totalAmount).toFixed(2)}</td>
         </tr>
       </tfoot>
     </table>
     <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#475569;"><strong>Shipping Address:</strong><br />${escapeHtml(order.shippingAddress)}</p>`
  );

  return dispatchEmail({
    to: user.email,
    subject: `Order #${orderId} Confirmed — Kestrel Supply`,
    html,
    text: `Hello ${user.name}, your order #${orderId} ($${Number(order.totalAmount).toFixed(2)}) is confirmed.`,
  });
}

// 6. Order Status Update Email
export async function sendOrderStatusEmail(user, order, previousStatus) {
  const safeName = escapeHtml(user.name);
  const orderId = escapeHtml(String(order._id).slice(-8).toUpperCase());
  const nextStatus = escapeHtml(order.status);
  const prevStatus = escapeHtml(previousStatus);

  const extraNote =
    order.status === 'Cancelled'
      ? '<p style="margin:12px 0 0;font-size:14px;color:#b91c1c;">Reserved product quantities from this order have been restored to inventory.</p>'
      : '';

  const html = wrapEmailLayout(
    `Order #${orderId} Status: ${nextStatus}`,
    `<h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">Order Status Updated</h1>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Hello ${safeName},</p>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Your order <strong>#${orderId}</strong> has moved from <strong>${prevStatus}</strong> to <strong>${nextStatus}</strong>.</p>
     <p style="margin:0;font-size:14px;color:#475569;">Order Total: <strong>$${Number(order.totalAmount).toFixed(2)}</strong></p>
     ${extraNote}`
  );

  return dispatchEmail({
    to: user.email,
    subject: `Order #${orderId} is now ${order.status} — Kestrel Supply`,
    html,
    text: `Hello ${user.name}, your order #${orderId} status updated from ${previousStatus} to ${order.status}.`,
  });
}
