import { api as clientApi, ApiError as ClientApiError } from "@/api/client"

export const ApiError = ClientApiError

export const api = {
  ...clientApi,
  listChats: (offset = 0, limit = 20) => clientApi.getChats(limit, offset),
  listMessages: (chatId, beforeId, limit = 20) =>
    clientApi.getMessages(chatId, limit, beforeId),
  listDocuments: clientApi.getDocuments,
  updateChatTitle: clientApi.updateChat,
  ask: (chatId, { question, documentIds }, onToken, signal) =>
    clientApi.ask(chatId, question, documentIds, onToken, signal),
}
