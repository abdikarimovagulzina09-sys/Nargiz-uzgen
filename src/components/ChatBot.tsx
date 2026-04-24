import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, Loader2, Bot } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { Language, translations } from '../translations';

interface Message {
  role: 'user' | 'bot';
  text: string;
}

interface ChatBotProps {
  lang: Language;
}

export default function ChatBot({ lang }: ChatBotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const t = translations[lang].bot;

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{ role: 'bot', text: t.welcome }]);
    }
  }, [lang]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const systemInstruction = `
        You are a helpful assistant for "Наргиз" located in Uzgen, Manas street 160.
        We have been working for over 12 years.
        Menu includes:
        - First courses: Shorpo (350 som)
        - Second courses: Ribeye Steak (1500 som), Pasta Carbonara (900 som)
        - Sides: French Fries (200 som)
        - Salads: Caesar Salad (750 som)
        - Breakfast: English Breakfast (550 som)
        - Pizza: Margherita (650 som)
        - Burgers: Cheeseburger Deluxe (450 som)
        - Hot-dogs: French Hot-dog (250 som)
        - Sushi: Philadelphia Rolls (850 som)
        - Drinks: Cappuccino (300 som), Homemade Lemonade (250 som)
        
        Contacts: +996 553 077 077, +996 503 077 077.
        Instagram: @nargiz_kafesi.
        
        Service Info:
        - Delivery: Fast delivery within 45 minutes across the city. Free delivery for orders over 1000 som.
        - Booking: Table booking available via site or phone.
        - Working Hours: Daily from 07:00 to 00:00.
        - Service Charge: 10% service fee applies.
        
        Answer in ${lang === 'ru' ? 'Russian' : lang === 'ky' ? 'Kyrgyz' : lang === 'uz' ? 'Uzbek' : 'English'}.
        Be polite, professional, and concise.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash-exp",
        contents: [
          { role: 'user', parts: [{ text: `System context: ${systemInstruction}` }] },
          ...messages.map(m => ({ 
            role: m.role === 'user' ? 'user' : 'model', 
            parts: [{ text: m.text }] 
          })),
          { role: 'user', parts: [{ text: userMessage }] }
        ],
      });

      const botText = response.text || t.error;
      setMessages(prev => [...prev, { role: 'bot', text: botText }]);
    } catch (error) {
      console.error('ChatBot Error:', error);
      setMessages(prev => [...prev, { role: 'bot', text: t.error }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="absolute bottom-20 right-0 w-80 md:w-96 h-[500px] bg-dark-card border border-gold/20 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-white/10 bg-gold/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gold rounded-full flex items-center justify-center">
                  <Bot className="w-5 h-5 text-dark" />
                </div>
                <div>
                  <h3 className="font-medium text-gold text-sm">Наргиз Assistant</h3>
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest">Online</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/5 rounded-full">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                    msg.role === 'user' 
                      ? 'bg-gold text-dark rounded-tr-none' 
                      : 'bg-white/5 text-gray-200 rounded-tl-none border border-white/5'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white/5 p-3 rounded-2xl rounded-tl-none border border-white/5">
                    <Loader2 className="w-4 h-4 animate-spin text-gold" />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-white/10 bg-dark/50">
              <div className="relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={t.placeholder}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:border-gold/50 transition-colors"
                />
                <button 
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gold hover:text-gold-light disabled:text-gray-600 transition-colors"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-gold rounded-full flex items-center justify-center shadow-lg shadow-gold/20 hover:bg-gold-light transition-colors"
      >
        {isOpen ? <X className="w-6 h-6 text-dark" /> : <MessageSquare className="w-6 h-6 text-dark" />}
      </motion.button>
    </div>
  );
}
