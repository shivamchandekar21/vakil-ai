import { ChatUI } from "@/components/ChatUI";

export default function ChatPage() {
  return (
    <div className="container mx-auto p-4 h-screen py-10">
      <h1 className="text-3xl font-bold mb-6 text-center">Vakil AI Chat</h1>
      <ChatUI />
    </div>
  );
}
