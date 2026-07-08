import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, hasValidAdminSession } from "@/lib/admin-session";
import { hasOpenAIEnv } from "@/lib/chatbot/openai";
import { ChatbotWidget } from "@/app/chatbot/chatbot-widget";

// Muestra el widget del chatbot solo cuando hay sesión de administrador válida.
// Así el botón aparece en todas las páginas protegidas pero no en /login.
export async function ChatbotGate() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (!(await hasValidAdminSession(token))) {
    return null;
  }

  // El widget se muestra siempre (con sesión); si falta OPENAI_API_KEY avisa en
  // vez de fallar.
  return <ChatbotWidget apiConfigurada={hasOpenAIEnv()} />;
}
