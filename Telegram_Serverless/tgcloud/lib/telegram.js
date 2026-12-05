/**
 * MiroNime — Telegram Bot API wrappers used by tgcloud endpoints/handlers.
 *
 * Uses sdk.api (platform-provided, no token needed). All functions are async
 * and must be awaited.
 */

import { api } from 'sdk';

export async function copyMessage({ fromChatId, chatId, messageId }) {
  return api.copyMessage({
    chat_id: chatId,
    from_chat_id: fromChatId,
    message_id: messageId,
  });
}

export async function sendDocument({ chatId, fileId, caption, parseMode }) {
  return api.sendDocument({
    chat_id: chatId,
    document: fileId,
    caption,
    parse_mode: parseMode,
  });
}

export async function sendMessage({ chatId, text, parseMode, messageThreadId, replyMarkup }) {
  const payload = { chat_id: chatId, text };
  if (parseMode) payload.parse_mode = parseMode;
  if (messageThreadId !== undefined) payload.message_thread_id = messageThreadId;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return api.sendMessage(payload);
}

export async function getChatMember({ chatId, userId }) {
  return api.getChatMember({ chat_id: chatId, user_id: userId });
}

export async function getChat({ chatId }) {
  return api.getChat({ chat_id: chatId });
}

export async function getUserProfilePhotos({ userId, limit }) {
  return api.getUserProfilePhotos({ user_id: userId, limit });
}

export async function createInvoiceLink({ title, description, payload, providerToken, startParameter, prices }) {
  return api.createInvoiceLink({
    title,
    description,
    payload,
    provider_token: providerToken,
    start_parameter: startParameter,
    prices,
  });
}
