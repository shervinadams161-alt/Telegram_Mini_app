/**
 * MiroNime — endpoints/createPayment.js
 * Telegram Stars createInvoiceLink (VIP / Translator tip).
 */

import { requireUser } from '../lib/auth.js';
import { createVipInvoice, createTranslatorTipInvoice, recordPayment } from '../lib/payments.js';

export default async function createPayment(input, ctx) {
  const user = requireUser(ctx);
  const purpose = (input && input.purpose) || 'vip';
  const starsAmount = Number(input && input.stars_amount);
  const targetTranslatorId = input && input.target_translator_id ? Number(input.target_translator_id) : null;

  if (!starsAmount || starsAmount <= 0) throw new Error('stars_amount required');
  if (purpose === 'translator_tip' && !targetTranslatorId) throw new Error('target_translator_id required');

  const payload = `${purpose}:${user.tg_id}:${Date.now()}`;

  let invoice;
  if (purpose === 'vip') {
    invoice = await createVipInvoice({ userTgId: user.tg_id, starsAmount, payload });
  } else {
    invoice = await createTranslatorTipInvoice({ userTgId: user.tg_id, translatorId: targetTranslatorId, starsAmount, payload });
  }

  await recordPayment({
    userTgId: user.tg_id,
    purpose,
    targetTranslatorId,
    starsAmount,
    chargeId: payload,
  });

  return { ok: true, invoice_link: invoice && invoice.link ? invoice.link : invoice, purpose, stars_amount: starsAmount };
}
