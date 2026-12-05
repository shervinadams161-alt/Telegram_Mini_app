/**
 * MiroNime — handlers/pre_checkout_query.js
 * Telegram Stars verification: confirm pre-checkout before payment completes.
 */

import { api } from 'sdk';
import { verifiedUser } from '../lib/auth.js';

export default async function handlePreCheckoutQuery(query, ctx) {
  const user = verifiedUser(ctx);
  const payload = query.invoice_payload || '';
  const amount = query.total_amount; // in XTR (Stars)

  // Basic validation: only allow known purposes (vip / translator_tip).
  const allowed = payload.startsWith('vip:') || payload.startsWith('tip:');
  if (!allowed || !user) {
    await api.answerPreCheckoutQuery({ pre_checkout_query_id: query.id, ok: false, error_message: 'پرداخته نامعتبر است.' });
    return;
  }

  await api.answerPreCheckoutQuery({ pre_checkout_query_id: query.id, ok: true });
}
