import { api as clientApi } from "@/api/client"

export { ApiError, API_BASE_URL } from "@/api/client"

export const api = {
  ...clientApi,
  getChats: (offset = 0) => clientApi.getChats(20, offset),
  getMessages: (chatId, beforeId) => clientApi.getMessages(chatId, 20, beforeId),
}
