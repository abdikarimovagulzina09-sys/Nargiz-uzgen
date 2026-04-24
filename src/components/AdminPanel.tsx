import React, { useState, useEffect } from 'react';
import { X, LogOut, Plus, Minus, Trash2, Lock, Eye, EyeOff, Bell, Image as ImageIcon, Link as LinkIcon, Upload, LogIn, User, Shield, ChefHat, BarChart3, Clock, DollarSign, UtensilsCrossed } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, query, orderBy, limit, doc, updateDoc, getDocs, where, deleteDoc, Timestamp } from 'firebase/firestore';
import { signInAnonymously, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

interface AdminItem {
  id: string;
  name: string;
  price: number;
  image: string;
  stock?: number;
}

interface AdminPanelProps {
  onClose: () => void;
  allMenuItems: AdminItem[];
  onDeleteItem: (id: string) => void;
  onAddItem: (item: { name: string; price: string; image: string; stock: number }) => void;
  onUpdateStock: (id: string, newStock: number) => void;
  handleFirestoreError: (error: unknown, operationType: any, path: string | null) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ onClose, allMenuItems, onDeleteItem, onAddItem, onUpdateStock, handleFirestoreError }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeRole, setActiveRole] = useState<'waiter' | 'admin' | 'chef' | null>(null);
  const [selectedRole, setSelectedRole] = useState<'waiter' | 'admin' | 'chef'>('waiter');
  const [newItem, setNewItem] = useState({ name: '', price: '', image: '', stock: '' });
  const [imageSource, setImageSource] = useState<'url' | 'upload'>('url');
  const [orders, setOrders] = useState<any[]>([]);
  const [firstLoad, setFirstLoad] = useState(true);

  const PASSWORDS = {
    waiter: "1111",
    admin: "2222",
    chef: "3333"
  };

  useEffect(() => {
    const checkAuth = async () => {
      const authStored = localStorage.getItem("auth_v2");
      const roleStored = localStorage.getItem("role") as any;
      if (authStored === "1" && roleStored) {
        if (!auth.currentUser) {
          try {
            await signInAnonymously(auth);
          } catch (e) {
            console.error("Silent admin auth failed:", e);
          }
        }
        setActiveRole(roleStored);
        setIsAuthenticated(true);
      }
    };
    checkAuth();
  }, []);

  const cleanupOldOrders = async () => {
    console.log("Starting daily cleanup of old orders...");
    try {
      // Calculate timestamp for 24 hours ago
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayTimestamp = Timestamp.fromDate(yesterday);

      // Query for orders older than yesterday
      const q = query(collection(db, "orders"), where("createdAt", "<", yesterdayTimestamp));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        console.log("No old orders to clean up.");
        return;
      }

      console.log(`Found ${snapshot.size} old orders. Deleting...`);
      
      const deletePromises = snapshot.docs.map(document => deleteDoc(doc(db, "orders", document.id)));
      await Promise.all(deletePromises);
      
      console.log("Old orders cleaned up successfully.");
    } catch (error) {
      console.error("Failed to cleanup old orders:", error);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      // cleanupOldOrders(); // Removed to preserve history for weekly/monthly/yearly stats
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && "Notification" in window) {
      if (Notification.permission !== "granted" && Notification.permission !== "denied") {
        Notification.requestPermission();
      }
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayTimestamp = Timestamp.fromDate(yesterday);

    const q = query(
      collection(db, "orders"), 
      where("createdAt", ">=", yesterdayTimestamp),
      orderBy("createdAt", "desc")
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newOrders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      const addedDocs = snapshot.docChanges().filter(change => change.type === "added");
      
      if (!firstLoad && addedDocs.length > 0) {
        // Sound alert
        const audio = document.getElementById("sound") as HTMLAudioElement;
        if (audio) {
          audio.play().catch(e => console.error("Audio play failed:", e));
        }

        // Desktop notification
        if ("Notification" in window && Notification.permission === "granted") {
          addedDocs.forEach(change => {
            const orderData = change.doc.data();
            new Notification("Новый заказ! 🔔", {
              body: `${orderData.table || 'Стол не указан'} — ${orderData.total || 0} сом`,
              icon: "https://mbank.kg/favicon.ico"
            });
          });
        }
      }
      
      setOrders(newOrders);
      setFirstLoad(false);
    });

    return () => unsubscribe();
  }, [isAuthenticated, firstLoad]);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (password.trim() === PASSWORDS[selectedRole]) {
      try {
        if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
        localStorage.setItem("auth_v2", "1");
        localStorage.setItem("role", selectedRole);
        setActiveRole(selectedRole);
        setIsAuthenticated(true);
      } catch (error) {
        console.error("Admin auth failed:", error);
      }
    } else {
      alert("❌ Неверный пароль");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("auth_v2");
    localStorage.removeItem("role");
    setIsAuthenticated(false);
    setActiveRole(null);
    setPassword('');
  };

  const addItem = () => {
    if (!newItem.name || !newItem.price || !newItem.image) {
      alert("Заполните все поля (включая фото)");
      return;
    }
    onAddItem({
      ...newItem,
      stock: Number(newItem.stock) || 0
    });
    setNewItem({ name: '', price: '', image: '', stock: '' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Файл слишком большой! Максимальный размер 2МБ");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewItem({ ...newItem, image: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const [historicalRevenue, setHistoricalRevenue] = useState<{
    week: number;
    month: number;
    year: number;
    topDishes: [string, number][];
  }>({ week: 0, month: 0, year: 0, topDishes: [] });
  const [loadingStats, setLoadingStats] = useState(false);

  useEffect(() => {
    if (isAuthenticated && activeRole === 'chef') {
      fetchHistoricalRevenue();
    }
  }, [isAuthenticated, activeRole]);

  const fetchHistoricalRevenue = async () => {
    setLoadingStats(true);
    try {
      const now = new Date();
      
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - 7);
      
      const startOfMonth = new Date(now);
      startOfMonth.setMonth(now.getMonth() - 1);
      
      const startOfYear = new Date(now);
      startOfYear.setFullYear(now.getFullYear() - 1);

      const fetchOrdersForPeriod = async (startDate: Date) => {
        const q = query(
          collection(db, "orders"),
          where("createdAt", ">=", Timestamp.fromDate(startDate))
        );
        const snapshot = await getDocs(q);
        
        let totalRev = 0;
        let dishCounts: Record<string, number> = {};

        snapshot.docs.forEach(doc => {
          const data = doc.data();
          totalRev += (data.total || 0);
          
          // Only collect dish counts for the monthly period (optional optimization)
          data.items?.forEach((item: any) => {
            dishCounts[item.name] = (dishCounts[item.name] || 0) + item.quantity;
          });
        });

        const topDishes = Object.entries(dishCounts)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 10);

        return { totalRev, topDishes };
      };

      const [weekStats, monthStats, yearStats] = await Promise.all([
        fetchOrdersForPeriod(startOfWeek),
        fetchOrdersForPeriod(startOfMonth),
        fetchOrdersForPeriod(startOfYear)
      ]);

      setHistoricalRevenue({ 
        week: weekStats.totalRev, 
        month: monthStats.totalRev, 
        year: yearStats.totalRev,
        topDishes: monthStats.topDishes
      });
    } catch (error) {
      console.error("Failed to fetch historical stats:", error);
    } finally {
      setLoadingStats(false);
    }
  };
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const updateStatus = async (id: string, newStatus: string) => {
    setUpdatingId(id + newStatus);
    console.log(`Updating order ${id} status to: ${newStatus}`);
    try {
      const orderRef = doc(db, "orders", id);
      await updateDoc(orderRef, { status: newStatus });
      console.log("Status updated successfully!");
    } catch (error) {
      handleFirestoreError(error, 'update', 'orders');
    } finally {
      setUpdatingId(null);
    }
  };

  // Calculate Statistics for Chef Panel
  const calculateStats = () => {
    let cash = 0;
    let mbank = 0;
    let dishCounts: Record<string, number> = {};

    orders.forEach(order => {
      const total = order.total || order.items?.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0) || 0;
      if (order.paymentMethod === 'cash') cash += total;
      if (order.paymentMethod === 'mbank') mbank += total;

      order.items?.forEach((item: any) => {
        dishCounts[item.name] = (dishCounts[item.name] || 0) + item.quantity;
      });
    });

    const topDishes = Object.entries(dishCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10);

    return { cash, mbank, total: cash + mbank, topDishes };
  };

  const stats = calculateStats();

  if (!isAuthenticated) {
    return (
      <div className="fixed inset-0 bg-black/98 z-[99999] flex items-center justify-center p-4 backdrop-blur-xl">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="bg-[#1c1c1c] p-10 rounded-[2.5rem] w-full max-w-md relative border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)]"
        >
          <button 
            type="button"
            onClick={onClose}
            className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
          
          <div className="flex flex-col items-center gap-6">
            <div className="w-20 h-20 bg-gold/20 rounded-full flex items-center justify-center border border-gold/30">
              <Lock size={36} className="text-gold" />
            </div>
            
            <div className="text-center">
              <h2 className="text-2xl font-bold text-white uppercase tracking-wider">🔐 Вход в систему</h2>
              <p className="text-gray-500 text-sm mt-1">Выберите роль и введите пароль</p>
            </div>

            <div className="grid grid-cols-3 gap-3 w-full mb-2">
              <button
                onClick={() => setSelectedRole('waiter')}
                className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${
                  selectedRole === 'waiter' ? 'bg-blue-600/20 border-blue-500 text-blue-500' : 'bg-white/5 border-white/10 text-gray-500'
                }`}
              >
                <ChefHat size={24} />
                <span className="text-[10px] font-bold uppercase">Официант</span>
              </button>
              <button
                onClick={() => setSelectedRole('admin')}
                className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${
                  selectedRole === 'admin' ? 'bg-purple-600/20 border-purple-500 text-purple-500' : 'bg-white/5 border-white/10 text-gray-500'
                }`}
              >
                <Shield size={24} />
                <span className="text-[10px] font-bold uppercase">Админ</span>
              </button>
              <button
                onClick={() => setSelectedRole('chef')}
                className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${
                  selectedRole === 'chef' ? 'bg-gold/20 border-gold text-gold' : 'bg-white/5 border-white/10 text-gray-500'
                }`}
              >
                <User size={24} />
                <span className="text-[10px] font-bold uppercase">Шеф</span>
              </button>
            </div>

            <form onSubmit={handleLogin} className="w-full space-y-4">
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Введите пароль"
                  autoFocus
                  className="w-full bg-[#2a2a2a] border border-white/10 rounded-2xl p-4 pr-12 text-white focus:outline-none focus:ring-2 focus:ring-gold transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              
              <button
                type="submit"
                className={`w-full font-bold py-4 rounded-2xl transition-all shadow-lg text-white ${
                  selectedRole === 'waiter' ? 'bg-blue-600 shadow-blue-500/20' : 
                  selectedRole === 'admin' ? 'bg-purple-600 shadow-purple-500/20' : 
                  'bg-gold text-dark shadow-gold/20'
                }`}
              >
                Войти
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/95 z-[9999] overflow-y-auto p-4 md:p-8 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        <div className="flex justify-between items-center mb-8 bg-[#1c1c1c] p-4 rounded-2xl border border-white/10">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              activeRole === 'waiter' ? 'bg-blue-600' : 
              activeRole === 'admin' ? 'bg-purple-600' : 
              'bg-gold'
            }`}>
              {activeRole === 'waiter' ? <ChefHat size={20} className="text-white" /> : 
               activeRole === 'admin' ? <Plus size={20} className="text-white" /> : 
               <User size={20} className="text-dark" />}
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white">
              {activeRole === 'waiter' ? 'Панель официанта' : 
               activeRole === 'admin' ? 'Панель администратора' : 
               'Панель владельца (Шефа)'}
            </h2>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 bg-red-600/10 text-red-500 hover:bg-red-600/20 px-4 py-2 rounded-xl transition-all text-sm font-medium"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Выйти</span>
            </button>
            <button
              onClick={onClose}
              className="bg-white/5 text-white hover:bg-white/10 p-2 rounded-xl transition-all"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* CHEF PANEL (Stats) */}
        {activeRole === 'chef' && (
          <div className="space-y-6">
            {/* Revenue Reports */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-2">
              <div className="bg-[#2a2a2a] p-5 rounded-2xl border border-white/5 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 opacity-10">
                  <BarChart3 size={40} />
                </div>
                <h4 className="text-gray-400 text-xs uppercase font-bold tracking-widest mb-1">За неделю</h4>
                <p className="text-xl font-bold text-blue-400">
                  {loadingStats ? "..." : historicalRevenue.week.toLocaleString()} сом
                </p>
              </div>
              <div className="bg-[#2a2a2a] p-5 rounded-2xl border border-white/5 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 opacity-10">
                  <BarChart3 size={40} />
                </div>
                <h4 className="text-gray-400 text-xs uppercase font-bold tracking-widest mb-1">За месяц</h4>
                <p className="text-xl font-bold text-purple-400">
                  {loadingStats ? "..." : historicalRevenue.month.toLocaleString()} сом
                </p>
              </div>
              <div className="bg-[#2a2a2a] p-5 rounded-2xl border border-white/5 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 opacity-10">
                  <BarChart3 size={40} />
                </div>
                <h4 className="text-gray-400 text-xs uppercase font-bold tracking-widest mb-1">За год</h4>
                <p className="text-xl font-bold text-gold">
                  {loadingStats ? "..." : historicalRevenue.year.toLocaleString()} сом
                </p>
              </div>
            </div>

            <div id="chefPanel" className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <motion.div 
                whileHover={{ y: -5 }}
                className="bg-[#1c1c1c] p-6 rounded-3xl border border-white/10 shadow-xl"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-green-500/10 rounded-full flex items-center justify-center">
                    <DollarSign className="text-green-500" size={20} />
                  </div>
                  <span className="text-gray-400 text-sm uppercase font-bold tracking-wider">Наличные</span>
                </div>
                <p className="text-3xl font-bold text-white"><span id="cash">{stats.cash}</span> сом</p>
              </motion.div>

              <motion.div 
                whileHover={{ y: -5 }}
                className="bg-[#1c1c1c] p-6 rounded-3xl border border-white/10 shadow-xl"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-full flex items-center justify-center">
                    <LogIn className="text-blue-500" size={20} />
                  </div>
                  <span className="text-gray-400 text-sm uppercase font-bold tracking-wider">MBank</span>
                </div>
                <p className="text-3xl font-bold text-white"><span id="mbank">{stats.mbank}</span> сом</p>
              </motion.div>

              <motion.div 
                whileHover={{ y: -5 }}
                className="bg-gold/10 p-6 rounded-3xl border border-gold/20 shadow-xl"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gold/20 rounded-full flex items-center justify-center">
                    <BarChart3 className="text-gold" size={20} />
                  </div>
                  <span className="text-gold/70 text-sm uppercase font-bold tracking-wider">Общий доход</span>
                </div>
                <p className="text-3xl font-bold text-gold"><span id="total">{stats.total}</span> сом</p>
              </motion.div>
            </div>

            <div className="bg-[#1c1c1c] p-8 rounded-3xl border border-white/10 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <UtensilsCrossed size={20} className="text-gold" />
                🍽️ Хиты блюд (за месяц)
              </h3>
              <div id="topDishes" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(loadingStats ? [] : historicalRevenue.topDishes).map(([name, count], index) => (
                  <div key={index} className="bg-white/5 p-4 rounded-2xl flex justify-between items-center border border-white/5">
                    <span className="text-white">🍽️ {name}</span>
                    <span className="bg-gold text-dark px-3 py-1 rounded-lg font-bold text-sm"><b>{count}</b> раз</span>
                  </div>
                ))}
                {!loadingStats && historicalRevenue.topDishes.length === 0 && <p className="text-gray-500">Пока нет статистики по блюдам</p>}
                {loadingStats && <p className="text-gray-500">Загрузка статистики...</p>}
              </div>
            </div>
            
            <div className="bg-[#1c1c1c] p-6 rounded-3xl border border-white/10">
              <p className="text-gray-500 text-xs text-center">Статистика обновляется автоматически в реальном времени на основе текущих заказов</p>
            </div>
          </div>
        )}

        {/* WAITER PANEL (Orders Only) */}
        {activeRole === 'waiter' && (
          <div className="bg-[#1c1c1c] p-6 rounded-3xl border border-white/10 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <Clock size={20} className="text-blue-500" />
              Активные заказы
            </h3>
            <audio id="sound" src="https://www.soundjay.com/buttons/sounds/button-3.mp3" preload="auto"></audio>
            
            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
              {orders.length === 0 ? (
                <p className="text-gray-500 text-center py-10 italic">Заказов пока нет</p>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="bg-[#2a2a2a] p-5 rounded-2xl border border-white/5 shadow-md">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-blue-400 font-bold text-lg">{order.table}</span>
                        <div className="flex items-center gap-2">
                          {order.paymentMethod && (
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                              order.paymentMethod === 'mbank' ? 'bg-gold/20 text-gold' : 
                              order.paymentMethod === 'cash' ? 'bg-green-500/20 text-green-500' : 
                              'bg-gray-500/20 text-gray-500'
                            }`}>
                              {order.paymentMethod === 'mbank' ? '💳 MBANK' : 
                               order.paymentMethod === 'cash' ? '💵 Наличные' : 
                               '📦 ' + order.type}
                            </span>
                          )}
                          <span className="text-[10px] text-gray-500 flex items-center gap-1">
                            <Clock size={10} />
                            {order.time}
                          </span>
                        </div>
                      </div>
                      <span className="font-bold text-white text-lg">
                        {order.total || order.items?.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0)} сом
                      </span>
                    </div>
                    
                    <div className="space-y-3 mb-5">
                      {order.items?.map((item: any, idx: number) => (
                        <div key={idx} className="bg-white/5 p-3 rounded-xl">
                          <div className="flex justify-between text-sm font-medium">
                            <span className="text-white">{item.name} <span className="text-gray-500 text-xs ml-1">x{item.quantity}</span></span>
                            <span className="text-gold">{item.price * item.quantity} сом</span>
                          </div>
                          {item.portion && (
                            <span className="text-[9px] text-blue-400 uppercase tracking-widest font-bold mt-1 block">
                              {item.portion}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button 
                        onClick={() => updateStatus(order.id, 'preparing')}
                        className={`text-xs font-bold py-3 rounded-xl transition-all border ${
                          order.status === 'preparing' 
                            ? 'bg-blue-600 border-blue-500 text-white' 
                            : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                        }`}
                      >
                        Готовится
                      </button>
                      <button 
                        onClick={() => updateStatus(order.id, 'ready')}
                        className={`text-xs font-bold py-3 rounded-xl transition-all border ${
                          order.status === 'ready' 
                            ? 'bg-green-600 border-green-500 text-white' 
                            : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                        }`}
                      >
                        Готов
                      </button>
                      <button 
                        onClick={() => updateStatus(order.id, 'serving')}
                        className={`text-xs font-bold py-3 rounded-xl transition-all border ${
                          order.status === 'serving' 
                            ? 'bg-purple-600 border-purple-500 text-white' 
                            : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                        }`}
                      >
                        Несут
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ADMIN PANEL (Menu Management + Orders) */}
        {activeRole === 'admin' && (
          <>
            <div className="bg-[#1c1c1c] p-6 rounded-3xl border border-white/10 mb-8 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <Bell size={20} className="text-purple-500" />
                Управление заказами
              </h3>
              <audio id="sound" src="https://www.soundjay.com/buttons/sounds/button-3.mp3" preload="auto"></audio>
              
              <div className="space-y-4 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                {orders.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">Заказов пока нет</p>
                ) : (
                  orders.map((order) => (
                    <div key={order.id} className="bg-[#2a2a2a] p-4 rounded-2xl border border-white/5 shadow-sm">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex flex-col">
                          <span className="text-purple-400 font-bold">{order.table}</span>
                          {order.paymentMethod && (
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${
                              order.paymentMethod === 'mbank' ? 'text-gold' : 
                              order.paymentMethod === 'cash' ? 'text-green-500' : 
                              'text-gray-500'
                            }`}>
                              {order.paymentMethod === 'mbank' ? '💳 MBANK' : 
                               order.paymentMethod === 'cash' ? '💵 Наличные' : 
                               '📦 ' + order.type}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-500">{order.time}</span>
                      </div>
                      <div className="space-y-2">
                        {order.items?.map((item: any, idx: number) => (
                          <div key={idx} className="text-sm text-gray-300 flex flex-col">
                            <div className="flex justify-between">
                              <span>{item.name} x{item.quantity}</span>
                              <span>{item.price * item.quantity} сом</span>
                            </div>
                            {item.portion && (
                              <span className="text-[10px] text-purple-400 uppercase tracking-widest font-bold">
                                {item.portion}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 pt-3 border-t border-white/5 flex flex-col gap-3">
                        <div className="flex justify-between items-center">
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            order.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' : 
                            order.status === 'preparing' ? 'bg-blue-500/20 text-blue-500' :
                            order.status === 'ready' ? 'bg-green-500/20 text-green-500' :
                            order.status === 'serving' ? 'bg-purple-500/20 text-purple-500' :
                            'bg-gray-500/20 text-gray-500'
                          }`}>
                            {order.status === 'pending' ? 'Принят' : 
                             order.status === 'preparing' ? 'Готовится' :
                             order.status === 'ready' ? 'Готов' :
                             order.status === 'serving' ? 'Несут' :
                             order.status === 'delivered' ? 'Доставлен' :
                             order.status}
                          </span>
                          <span className="font-bold text-white">
                            {order.total || order.items?.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0)} сом
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-4 gap-2">
                          <button 
                            onClick={() => updateStatus(order.id, 'preparing')}
                            className={`text-[10px] font-bold py-2 rounded-lg transition-all border ${
                              order.status === 'preparing' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                            }`}
                          >
                            Готовится
                          </button>
                          <button 
                            onClick={() => updateStatus(order.id, 'ready')}
                            className={`text-[10px] font-bold py-2 rounded-lg transition-all border ${
                              order.status === 'ready' ? 'bg-green-600 border-green-500 text-white' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                            }`}
                          >
                            Готов
                          </button>
                          <button 
                            onClick={() => updateStatus(order.id, 'serving')}
                            className={`text-[10px] font-bold py-2 rounded-lg transition-all border ${
                              order.status === 'serving' ? 'bg-purple-600 border-purple-500 text-white' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                            }`}
                          >
                            Несут
                          </button>
                          <button 
                            onClick={() => updateStatus(order.id, 'delivered')}
                            className={`text-[10px] font-bold py-2 rounded-lg transition-all border ${
                              order.status === 'delivered' ? 'bg-white text-dark border-white' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                            }`}
                          >
                            Завершить
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-[#1c1c1c] p-6 rounded-3xl border border-white/10 mb-8 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <ChefHat size={20} className="text-purple-500" />
                Добавить новое блюдо
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-xs text-gray-500 uppercase tracking-wider ml-1">Название</label>
              <input
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                placeholder="Например: Шаурма Сырная"
                className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-gray-500 uppercase tracking-wider ml-1">Цена (сом)</label>
              <input
                value={newItem.price}
                onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                placeholder="250"
                className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-gray-500 uppercase tracking-wider ml-1">Наличие (шт)</label>
              <input
                type="number"
                value={newItem.stock}
                onChange={(e) => setNewItem({ ...newItem, stock: e.target.value })}
                placeholder="10"
                className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-gray-500 uppercase tracking-wider ml-1">Источник фото</label>
              <div className="flex gap-2 p-1 bg-[#2a2a2a] rounded-xl border border-white/10">
                <button
                  onClick={() => setImageSource('url')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs transition-all ${
                    imageSource === 'url' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <LinkIcon size={14} />
                  Ссылка
                </button>
                <button
                  onClick={() => setImageSource('upload')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs transition-all ${
                    imageSource === 'upload' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <ImageIcon size={14} />
                  Галерея
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4">
            {imageSource === 'url' ? (
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase tracking-wider ml-1">Ссылка на фото</label>
                <input
                  value={newItem.image}
                  onChange={(e) => setNewItem({ ...newItem, image: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase tracking-wider ml-1">Загрузить файл</label>
                <div className="relative group">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="w-full bg-[#2a2a2a] border-2 border-dashed border-white/10 rounded-xl p-8 flex flex-col items-center justify-center gap-3 group-hover:border-purple-500/50 transition-all">
                    {newItem.image && newItem.image.startsWith('data:') ? (
                      <div className="relative w-32 h-20 rounded-lg overflow-hidden border border-white/10">
                        <img src={newItem.image} alt="Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Upload size={20} className="text-white" />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center">
                          <Upload size={24} className="text-gray-400" />
                        </div>
                        <p className="text-sm text-gray-400">Нажмите или перетащите фото</p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
          <button
            onClick={addItem}
            className="mt-6 w-full bg-purple-600 hover:bg-purple-700 active:scale-[0.99] text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-purple-500/20"
          >
            Добавить в меню
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {allMenuItems.map((item) => (
            <motion.div 
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              key={item.id} 
              className="bg-[#1c1c1c] rounded-3xl overflow-hidden border border-white/10 flex flex-col shadow-lg group"
            >
              <div className="relative h-48 overflow-hidden">
                <img src={item.image} alt={item.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="text-lg font-bold text-white mb-1">{item.name}</h4>
                  <p className="text-purple-400 font-bold text-xl mb-3">{item.price} сом</p>
                  
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Количество в наличии</label>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => onUpdateStock(item.id, Math.max(0, (item.stock || 0) - 1))}
                        className="p-1 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-white"
                      >
                        <Minus size={14} />
                      </button>
                      <input 
                        type="number"
                        value={item.stock || 0}
                        onChange={(e) => onUpdateStock(item.id, parseInt(e.target.value) || 0)}
                        className="bg-[#2a2a2a] border border-white/10 rounded-lg w-16 px-2 py-1 text-center text-sm font-bold text-white"
                      />
                      <button 
                        onClick={() => onUpdateStock(item.id, (item.stock || 0) + 1)}
                        className="p-1 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-white"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteItem(item.id)}
                  className="mt-5 flex items-center justify-center gap-2 bg-red-600/10 text-red-500 hover:bg-red-600/20 py-3 rounded-xl transition-all text-sm font-bold"
                >
                  <Trash2 size={18} />
                  Удалить
                </button>
              </div>
            </motion.div>
          ))}
        </div>
        
        {allMenuItems.length === 0 && (
          <div className="text-center py-20 bg-[#1c1c1c] rounded-3xl border border-dashed border-white/10">
            <p className="text-xl text-gray-400">Меню пока пусто</p>
            <p className="mt-2 text-gray-600">Добавьте первое блюдо, используя форму выше</p>
          </div>
        )}
      </>
    )}
</motion.div>
    </div>
  );
};

export default AdminPanel;
