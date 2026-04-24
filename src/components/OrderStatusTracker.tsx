import { motion, AnimatePresence } from 'motion/react';
import { UtensilsCrossed, CheckCircle2, Clock, Truck, X } from 'lucide-react';
import { useState, useEffect } from 'react';

interface OrderStatusTrackerProps {
  status: string;
}

const OrderStatusTracker = ({ status }: OrderStatusTrackerProps) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    setIsVisible(true);
  }, [status]);

  const steps = [
    { id: 'pending', label: 'Принят', icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/20' },
    { id: 'preparing', label: 'Готовится', icon: UtensilsCrossed, color: 'text-blue-500', bg: 'bg-blue-500/20' },
    { id: 'ready', label: 'Готов', icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/20' },
    { id: 'serving', label: 'Несут', icon: Truck, color: 'text-purple-500', bg: 'bg-purple-500/20' },
  ];

  const getCurrentStepIndex = () => {
    if (status === 'pending') return 0;
    if (status === 'preparing') return 1;
    if (status === 'ready') return 2;
    if (status === 'serving' || status === 'delivered') return 3;
    return -1;
  };

  const currentIndex = getCurrentStepIndex();

  if (currentIndex === -1) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div 
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-24 left-4 right-4 md:left-auto md:right-8 md:w-80 z-40"
        >
          <div className="glass-card p-4 rounded-2xl border border-gold/30 shadow-2xl overflow-hidden relative">
            <button 
              onClick={() => setIsVisible(false)}
              className="absolute top-2 right-2 p-1 hover:bg-white/10 rounded-full text-gray-500 transition-colors z-10"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${((currentIndex + 1) / steps.length) * 100}%` }}
            className="h-full bg-gold shadow-[0_0_10px_rgba(212,175,55,0.5)]"
          />
        </div>
        
        <div className="flex items-center justify-between mb-4 mt-2">
          <h3 className="text-white font-bold text-sm uppercase tracking-wider">Статус заказа</h3>
          <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-0.5 rounded-full">В реальном времени</span>
        </div>

        <div className="space-y-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = index <= currentIndex;
            const isCurrent = index === currentIndex;

            return (
              <div key={step.id} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${isActive ? step.bg : 'bg-white/5'}`}>
                  <Icon className={`w-4 h-4 ${isActive ? step.color : 'text-gray-600'}`} />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <span className={`text-xs font-medium ${isActive ? 'text-white' : 'text-gray-600'}`}>
                      {step.label}
                    </span>
                    {isCurrent && (
                      <motion.div 
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className={`w-1.5 h-1.5 rounded-full ${step.bg.replace('/20', '')}`}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OrderStatusTracker;
