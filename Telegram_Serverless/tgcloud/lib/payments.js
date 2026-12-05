/**
 * MiroNime — Telegram Stars payment helpers.
 */

import { db } from 'sdk';
import { createInvoiceLink } from './telegram.js';

export async function createVipInvoice({ userTgId, starsAmount, payload }) {
  return createInvoiceLink({
    title: 'مشترک ویژه میرونیمه',
    description: 'دسترسی به قابلیت‌های ویژه و رای اضافی',
    payload,
    providerToken: '',
    startParameter: 'vip',
    prices: [{ label: 'VIP', amount: starsAmount }],
  });
}

export async function createTranslatorTipInvoice({ userTgId, translatorId, starsAmount, payload }) {
  return createInvoiceLink({
    title: 'کاپی به مترجم',
    description: 'پشتیبانی مستقیم از مترجم میرونیمه',
    payload,
    providerToken: '',
    startParameter: 'tip',
    prices: [{ label: 'کاپی', amount: starsAmount }],
  });
}

export async function recordPayment({ userTgId, purpose, targetTranslatorId, starsAmount, chargeId }) {
  const now = Date.now();
  const [row] = await db
    .insert({
      user_tg_id: userTgId,
      purpose,
      target_translator_id: targetTranslatorId || null,
      stars_amount: starsAmount,
      telegram_payment_charge_id: chargeId,
      status: 'pending',
      created_at: now,
    })
    .into('payments')
    .returning('id');
  return row;
}

export async function markPaymentPaid(chargeId) {
  await db.update({ status: 'paid' }).from('payments').where('telegram_payment_charge_id', chargeId);
}
