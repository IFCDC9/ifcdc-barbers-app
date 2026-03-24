import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { theme } from "@/theme";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat/quick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage }),
      });

      if (!response.ok) throw new Error("Failed to send message");

      const data = await response.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I couldn't process that. Please try again." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-20 right-4 z-50 w-[350px] max-w-[calc(100vw-2rem)]"
          >
            <Card 
              className="shadow-2xl border-2"
              style={{ 
                backgroundColor: theme.colors.bgSecondary,
                borderColor: theme.colors.gold 
              }}
            >
              <CardHeader 
                className="flex flex-row items-center justify-between py-3 px-4"
                style={{ backgroundColor: theme.colors.bgPrimary }}
              >
                <CardTitle 
                  className="text-base font-semibold flex items-center gap-2"
                  style={{ color: theme.colors.gold }}
                >
                  <MessageCircle className="w-5 h-5" />
                  IFCDC Barbers Assistant
                </CardTitle>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setIsOpen(false)}
                  className="h-8 w-8"
                  data-testid="button-close-chat"
                >
                  <X className="w-4 h-4" style={{ color: theme.colors.textSecondary }} />
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea 
                  className="h-[300px] p-4" 
                  ref={scrollRef}
                >
                  {messages.length === 0 ? (
                    <div className="text-center py-8" style={{ color: theme.colors.textSecondary }}>
                      <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">Hi! Ask me anything about our services, booking, or hours.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {messages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className="max-w-[80%] rounded-lg px-3 py-2 text-sm"
                            style={{
                              backgroundColor: msg.role === "user" ? theme.colors.gold : theme.colors.bgPrimary,
                              color: msg.role === "user" ? theme.colors.bgPrimary : theme.colors.textPrimary,
                            }}
                          >
                            {msg.content}
                          </div>
                        </div>
                      ))}
                      {isLoading && (
                        <div className="flex justify-start">
                          <div
                            className="rounded-lg px-3 py-2"
                            style={{ backgroundColor: theme.colors.bgPrimary }}
                          >
                            <Loader2 className="w-4 h-4 animate-spin" style={{ color: theme.colors.gold }} />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </ScrollArea>
                <div 
                  className="flex gap-2 p-3 border-t"
                  style={{ borderColor: theme.colors.bgPrimary }}
                >
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Type a message..."
                    disabled={isLoading}
                    className="flex-1"
                    style={{ 
                      backgroundColor: theme.colors.bgPrimary,
                      color: theme.colors.textPrimary,
                      borderColor: theme.colors.gold + "40"
                    }}
                    data-testid="input-chat-message"
                  />
                  <Button
                    size="icon"
                    onClick={sendMessage}
                    disabled={!input.trim() || isLoading}
                    style={{ backgroundColor: theme.colors.gold, color: theme.colors.bgPrimary }}
                    data-testid="button-send-message"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 right-4 z-50 w-14 h-14 rounded-full shadow-lg flex items-center justify-center"
        style={{ backgroundColor: theme.colors.gold }}
        data-testid="button-open-chat"
      >
        {isOpen ? (
          <X className="w-6 h-6" style={{ color: theme.colors.bgPrimary }} />
        ) : (
          <MessageCircle className="w-6 h-6" style={{ color: theme.colors.bgPrimary }} />
        )}
      </motion.button>
    </>
  );
}
