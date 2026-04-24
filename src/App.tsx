import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingCart, Plus, Minus, Send, X, UtensilsCrossed, Coffee, Beef, Soup, Instagram, Phone, MapPin, MessageCircle, Globe, Copy, Check, ExternalLink, Truck, Zap, DollarSign } from 'lucide-react';
import { translations, Language } from './translations';
import ChatBot from './components/ChatBot';
import AdminPanel from './components/AdminPanel';
import OrderStatusTracker from './components/OrderStatusTracker';

import { db, auth } from './firebase';
import { collection, addDoc, serverTimestamp, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';

interface Portion {
  label: string;
  price: number;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  description: string;
  category: string;
  image: string;
  proteins: number;
  fats: number;
  calories?: number;
  portions?: Portion[];
  isHeader?: boolean;
  stock?: number;
}

interface CartItem {
  id: string;
  name: string;
  price: number;
  description: string;
  category: string;
  image: string;
  proteins: number;
  fats: number;
  calories?: number;
  quantity: number;
  selectedPortion?: string;
  cartId: string; // Unique ID for cart entries (item.id + portion)
}

const MenuItemCard = ({ item, addToCart, t, stock }: { item: MenuItem; addToCart: (item: MenuItem, portion?: Portion) => void; t: any; stock?: number }) => {
  const [selectedPortion, setSelectedPortion] = useState<Portion | undefined>(item.portions?.[0]);

  if (item.isHeader) {
    return (
      <div className="col-span-full py-8 text-center border-b border-gold/20 mb-4 mt-8">
        <h2 className={`font-serif text-3xl tracking-widest uppercase ${item.name === 'Хлеб и дополнения' ? 'gold-gradient-text' : 'text-gold'}`}>{item.name}</h2>
      </div>
    );
  }

  const isOutOfStock = stock !== undefined && stock <= 0;
  let stockClass = "text-green-500";
  let stockText = `Осталось: ${stock}`;

  if (stock === 0) {
    stockClass = "text-red-500";
    stockText = "Нет в наличии";
  } else if (stock !== undefined && stock <= 2) {
    stockClass = "text-orange-500";
    stockText = `Осталось мало: ${stock}`;
  }

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.3 }}
      className={`item-card-new group h-full flex flex-col ${isOutOfStock ? 'opacity-75 grayscale-[0.5]' : ''}`}
    >
      <div className="relative">
        <img 
          src={item.image} 
          alt={item.name}
          className="transition-transform duration-700"
          referrerPolicy="no-referrer"
        />
        {item.portions && (
          <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg border border-white/10">
            <span className="text-gold text-[10px] uppercase font-bold tracking-widest">
              {item.portions.length} варианта
            </span>
          </div>
        )}
        {stock !== undefined && (
          <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg border border-white/10">
            <span className={`text-[9px] uppercase font-bold tracking-widest ${stockClass}`}>
              {stockText}
            </span>
          </div>
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col items-center text-center">
        <h3 className={`font-serif text-lg leading-tight mb-1 ${item.category === 'menu' ? 'gold-gradient-text' : ''}`}>{item.name}</h3>
        <span className="price-tag text-base mb-2">
          {selectedPortion ? selectedPortion.price : item.price} сом
        </span>
        
        <p className="text-white/50 text-[10px] mb-3 line-clamp-2 italic">{item.description}</p>
        
        {item.portions && (
          <div className="grid grid-cols-2 gap-1.5 w-full mb-4">
            {item.portions.map((portion) => (
              <button
                key={portion.label}
                disabled={isOutOfStock}
                onClick={() => setSelectedPortion(portion)}
                className={`py-1.5 px-0.5 rounded-lg text-[9px] uppercase font-bold tracking-tight whitespace-nowrap transition-all border ${
                  selectedPortion?.label === portion.label
                    ? 'bg-gold text-dark border-gold shadow-lg shadow-gold/20'
                    : 'bg-white/5 text-gray-400 border-white/10 hover:border-gold/30'
                } ${isOutOfStock ? 'opacity-50 pointer-events-none' : ''}`}
              >
                {portion.label}
              </button>
            ))}
          </div>
        )}

        <button 
          onClick={() => !isOutOfStock && addToCart(item, selectedPortion)}
          disabled={isOutOfStock}
          className={`w-full mt-auto py-2.5 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-gold/10 active:scale-95 border ${
            isOutOfStock 
              ? 'bg-gray-600/20 text-gray-500 border-white/10 cursor-not-allowed' 
              : 'bg-black/40 text-gold border-gold/30 hover:bg-gold/20 hover:border-gold hover:text-gold-light'
          }`}
        >
          {isOutOfStock ? (
            <span>Не осталось</span>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              <span className="gold-gradient-text">{t.addToCart || 'Добавить'}</span>
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
};

const MenuSheetItem = ({ item, addToCart, t, stock }: { item: MenuItem; addToCart: (item: MenuItem, portion?: Portion) => void; t: any; stock?: number }) => {
  const [selectedPortion, setSelectedPortion] = useState<Portion | undefined>(item.portions?.[0]);

  const isOutOfStock = stock !== undefined && stock <= 0;
  let stockClass = "text-green-500";
  let stockText = `Ост: ${stock}`;

  if (stock === 0) {
    stockClass = "text-red-500";
    stockText = "Нет";
  } else if (stock !== undefined && stock <= 2) {
    stockClass = "text-orange-500";
    stockText = `Мал: ${stock}`;
  }

  return (
    <motion.div 
      whileHover={!isOutOfStock ? { x: 3 } : {}}
      className={`group flex flex-col gap-1 pb-4 border-b border-white/5 last:border-0 ${isOutOfStock ? 'opacity-50' : ''}`}
    >
      <div className="flex justify-between items-baseline gap-2">
        <span className={`${item.category === 'menu' ? 'gold-gradient-text' : 'text-white'} text-[14px] font-medium transition-colors ${!isOutOfStock ? 'group-hover:text-gold' : ''}`}>{item.name}</span>
        <div className="flex-1 border-b border-dashed border-white/10 mx-2" />
        <span className="text-gold font-bold text-[14px] whitespace-nowrap">
          {selectedPortion ? selectedPortion.price : item.price} сом
        </span>
      </div>
      
      {item.portions && (
        <div className="flex flex-wrap gap-2 my-1">
          {item.portions.map((portion) => (
            <button
              key={portion.label}
              disabled={isOutOfStock}
              onClick={() => setSelectedPortion(portion)}
              className={`px-2.5 py-1 rounded-full text-[9px] uppercase font-bold tracking-wider transition-all border ${
                selectedPortion?.label === portion.label
                  ? 'bg-gold text-dark border-gold shadow-sm'
                  : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10'
              } ${isOutOfStock ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {portion.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex justify-between items-center mt-0.5">
        <div className="flex items-center gap-2 max-w-[70%]">
          <p className="text-gray-400 text-[11px] font-serif font-light italic opacity-80 leading-tight">{item.description}</p>
          {stock !== undefined && (
            <span className={`text-[8px] font-bold uppercase tracking-widest ${stockClass} shrink-0`}>
              ({stockText})
            </span>
          )}
        </div>
        <button 
          onClick={() => !isOutOfStock && addToCart(item, selectedPortion)}
          disabled={isOutOfStock}
          className={`px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest rounded-full border transition-all flex items-center gap-1.5 ${
            isOutOfStock 
              ? 'bg-gray-600/20 text-gray-500 border-gray-500/30 cursor-not-allowed'
              : 'bg-gold/10 text-gold border-gold/30 hover:bg-gold hover:text-dark'
          }`}
        >
          {isOutOfStock ? (
            t.outOfStock
          ) : (
            <>
              <Plus className="w-3 h-3" />
              <span className="gold-gradient-text">{t.addToOrder}</span>
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
};

const CATEGORIES = (t: any) => [
  { id: 'menu', name: t.categories.menu, icon: '🌟' },
  { id: 'first', name: t.categories.first, icon: '🍜' },
  { id: 'second', name: t.categories.second, icon: '🍖' },
  { id: 'sides', name: t.categories.sides, icon: '🍟' },
  { id: 'salads', name: t.categories.salads, icon: '🥗' },
  { id: 'breakfast', name: t.categories.breakfast, icon: '🍳' },
  { id: 'pizza', name: t.categories.pizza, icon: '🍕' },
  { id: 'burgers', name: t.categories.burgers, icon: '🍔' },
  { id: 'hotdog', name: t.categories.hotdog, icon: '🌭' },
  { id: 'sushi', name: t.categories.sushi, icon: '🍣' },
  { id: 'shawarma', name: t.categories.shawarma, icon: '🌯' },
  { id: 'drinks', name: t.categories.drinks, icon: '🥤' },
  { id: 'desserts', name: t.categories.desserts, icon: '🍰' },
  { id: 'sauces', name: t.categories.sauces, icon: '🍯' }
];

const MENU_ITEMS: MenuItem[] = [
  // НОВАЯ КАТЕГОРИЯ: МЕНЮ (из предоставленного списка)
  {
    id: 'h_bread_sugar',
    name: 'Хлеб и дополнения',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'm_bread',
    name: 'Хлеб',
    price: 30,
    description: 'Свежий горячий хлеб.',
    category: 'menu',
    image: 'https://i.ibb.co/hJV5pvG2/image.jpg',
    proteins: 7, fats: 1
  },
  {
    id: 'm_sugar',
    name: 'Сахар',
    price: 10,
    description: 'Порция сахара.',
    category: 'menu',
    image: 'https://i.ibb.co/WWcJw6CR/image.jpg',
    proteins: 0, fats: 0
  },
  {
    id: 'h_first_visual',
    name: '🍜 Первое блюдо',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'f1',
    name: 'Шорпо (мал эти)',
    price: 250,
    description: 'Традиционный суп с говядиной и овощами.',
    category: 'first',
    image: 'https://images.unsplash.com/photo-1603105037880-880cd4edfb0d?auto=format&fit=crop&q=80&w=800',
    proteins: 18,
    fats: 15,
    stock: 12,
    portions: [
      { label: 'Большая', price: 250 },
      { label: 'Средняя', price: 230 }
    ]
  },
  {
    id: 'f2',
    name: 'Шорпо (кой эти)',
    price: 250,
    description: 'Наваристый суп из нежной баранины с ароматными специями.',
    category: 'first',
    image: 'https://images.unsplash.com/photo-1547928576-a4a33237ce35?auto=format&fit=crop&q=80&w=800',
    proteins: 20,
    fats: 18
  },
  {
    id: 'f3',
    name: 'Шорпо (тоок эти)',
    price: 270,
    description: 'Легкий и питательный куриный суп с домашней лапшой.',
    category: 'first',
    image: 'https://images.unsplash.com/photo-1604908176997-431c0c8cdd6d?auto=format&fit=crop&q=80&w=800',
    proteins: 22,
    fats: 10
  },
  {
    id: 'f4',
    name: 'Казак шорпоcy',
    price: 250,
    description: 'Классический казахский мясной суп.',
    category: 'first',
    image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd',
    proteins: 19,
    fats: 16,
    portions: [
      { label: 'Большая', price: 250 },
      { label: 'Средняя', price: 230 }
    ]
  },
  {
    id: 'f5',
    name: 'Голубцы шорпо',
    price: 330,
    description: 'Сытный суп с домашними голубцами в наваристом бульоне.',
    category: 'first',
    image: 'https://i.ibb.co/1Yy9q2fr/image.jpg',
    proteins: 15,
    fats: 14
  },
  {
    id: 'f6',
    name: 'Козо шорпо',
    price: 255,
    description: 'Особый суп с кониной по традиционному рецепту.',
    category: 'first',
    image: 'https://i.ibb.co/f7WZmTt/image.jpg',
    proteins: 24,
    fats: 12
  },
  {
    id: 'f7',
    name: 'Мастава',
    price: 200,
    description: 'Густой рисовый суп с мясом и овощами.',
    category: 'first',
    image: 'https://i.ibb.co/TDVWMJdq/image.jpg',
    proteins: 12,
    fats: 10,
    portions: [
      { label: 'Большая', price: 200 },
      { label: 'Средняя', price: 180 }
    ]
  },
  {
    id: 'f8',
    name: 'Чучпара',
    price: 210,
    description: 'Домашние пельмени в прозрачном бульоне.',
    category: 'first',
    image: 'https://i.ibb.co/S7ZgnzdR/image.jpg',
    proteins: 14,
    fats: 12,
    stock: 5,
    portions: [
      { label: 'Большая', price: 210 },
      { label: 'Средняя', price: 190 }
    ]
  },
  {
    id: 'f9',
    name: 'Борщ',
    price: 155,
    description: 'Классический борщ со свеклой, капустой и мясом.',
    category: 'first',
    image: 'https://images.unsplash.com/photo-1604908176997-431c0c8cdd6d?auto=format&fit=crop&q=80',
    proteins: 8,
    fats: 9
  },
  {
    id: 'f10',
    name: 'Нохат',
    price: 185,
    description: 'Питательный суп с нутом и говядиной.',
    category: 'first',
    image: 'https://i.ibb.co/yn4HPbYD/image.jpg',
    proteins: 16,
    fats: 8,
    portions: [
      { label: 'Большая', price: 185 },
      { label: 'Средняя', price: 165 }
    ]
  },
  {
    id: 'f11',
    name: 'Делме',
    price: 260,
    description: 'Традиционное блюдо с томленым мясом и овощами.',
    category: 'first',
    image: 'https://i.ibb.co/qFyDjb4z/image.jpg',
    proteins: 21,
    fats: 17
  },
  {
    id: 'f12',
    name: 'Орус чучпарасы',
    price: 220,
    description: 'Крупные домашние пельмени по-русски.',
    category: 'first',
    image: 'https://i.ibb.co/S7ZgnzdR/image.jpg',
    proteins: 15,
    fats: 13
  },
  {
    id: 'f13',
    name: 'Уйгурский лагман',
    price: 250,
    description: 'Тянутая лапша с обжаренным мясом и овощами.',
    category: 'first',
    image: 'https://i.ibb.co/ns703R4H/image.jpg',
    proteins: 18,
    fats: 14,
    stock: 0,
    portions: [
      { label: 'Большая', price: 250 },
      { label: 'Средняя', price: 230 }
    ]
  },
  {
    id: 'f14',
    name: 'Улуттук лагман',
    price: 220,
    description: 'Национальный лагман с домашней лапшой и густым соусом.',
    category: 'first',
    image: 'https://i.ibb.co/ns703R4H/image.jpg',
    proteins: 16,
    fats: 12
  },
  // Второе блюдо
  {
    id: 'h_second_visual',
    name: '🍖 Второе блюдо',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 's1_new',
    name: 'Ассорти (фирмалык тамак)',
    price: 480,
    description: 'Фирменное ассорти из лучших мясных деликатесов.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1544124499-58912cbddada?auto=format&fit=crop&q=80&w=800',
    proteins: 30,
    fats: 25
  },
  {
    id: 's2_new',
    name: 'Айрим сей лагман',
    price: 270,
    description: 'Особый вид лагмана с уникальным набором специй и овощей.',
    category: 'second',
    image: 'https://i.ibb.co/5dVTGJb/image.jpg',
    proteins: 18,
    fats: 14
  },
  {
    id: 's3_new',
    name: 'Куурма лагман',
    price: 260,
    description: 'Жареный лагман с сочным мясом и хрустящими овощами.',
    category: 'second',
    image: 'https://i.ibb.co/8LtLV8Dc/image.jpg',
    proteins: 19,
    fats: 15
  },
  {
    id: 's4_new',
    name: 'Бифштекс',
    price: 230,
    description: 'Классический рубленый бифштекс из отборной говядины.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1558030006-450675393462',
    proteins: 22,
    fats: 18
  },
  {
    id: 's5_new',
    name: 'Гуляш',
    price: 240,
    description: 'Нежное мясо, тушенное в ароматном соусе.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?auto=format&fit=crop&q=80&w=800',
    proteins: 20,
    fats: 16,
    portions: [
      { label: 'Большая', price: 240 },
      { label: 'Средняя', price: 220 }
    ]
  },
  {
    id: 's6_new',
    name: 'Ган-Фан',
    price: 230,
    description: 'Традиционное блюдо с рисом and мясной подливой.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1512058560366-cd2427ff5a63?auto=format&fit=crop&q=80&w=800',
    proteins: 15,
    fats: 12,
    portions: [
      { label: 'Большая', price: 230 },
      { label: 'Средняя', price: 210 }
    ]
  },
  {
    id: 's7_new',
    name: 'Бефстроган',
    price: 230,
    description: 'Тонкие ломтики говядины в нежном сливочном соусе.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1534939561126-855b8675edd7?auto=format&fit=crop&q=80&w=800',
    proteins: 21,
    fats: 19,
    portions: [
      { label: 'Большая', price: 230 },
      { label: 'Средняя', price: 210 }
    ]
  },
  {
    id: 's8_new',
    name: 'Лангет',
    price: 390,
    description: 'Обжаренные ломтики говяжьей вырезки.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&q=80&w=800',
    proteins: 25,
    fats: 20
  },
  {
    id: 's9_new',
    name: 'Куурма чучпара',
    price: 230,
    description: 'Хрустящие жареные пельмени с мясной начинкой.',
    category: 'second',
    image: 'https://i.ibb.co/S7ZgnzdR/image.jpg',
    proteins: 14,
    fats: 16
  },
  {
    id: 's10_new',
    name: 'Карчыга (картошкасы м-н)',
    price: 320,
    description: 'Сочное мясо, запеченное с картофелем.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&q=80&w=800',
    proteins: 22,
    fats: 18
  },
  {
    id: 's11_new',
    name: 'Ачуу эт',
    price: 420,
    description: 'Острое мясо, приготовленное по особому рецепту.',
    category: 'second',
    image: 'https://i.ibb.co/tpG4nqm5/image.jpg',
    proteins: 26,
    fats: 22
  },
  {
    id: 's12_new',
    name: 'Ташкент ашы',
    price: 380,
    description: 'Знаменитый ташкентский плов.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1512058560366-cd2427ff5a63?auto=format&fit=crop&q=80&w=800',
    proteins: 18,
    fats: 20,
    portions: [
      { label: 'Большая', price: 380 },
      { label: 'Средняя', price: 280 }
    ]
  },
  {
    id: 's13_new',
    name: 'Казан кебаб',
    price: 450,
    description: 'Мясо, томленное в казане с картофелем.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&q=80&w=800',
    proteins: 28,
    fats: 24
  },
  {
    id: 's14_new',
    name: 'Баранина (гарнир м-н)',
    price: 350,
    description: 'Нежная баранина, подаваемая с гарниром на выбор.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1512058560366-cd2427ff5a63?auto=format&fit=crop&q=80&w=800',
    proteins: 24,
    fats: 22
  },
  {
    id: 's15_new',
    name: 'Эт манты',
    price: 200,
    description: 'Традиционные манты с сочной мясной начинкой.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1533777324565-a040eb52facd?auto=format&fit=crop&q=80&w=800',
    proteins: 16,
    fats: 14
  },
  {
    id: 's16_new',
    name: 'Манты (картошка эт аралаш)',
    price: 120,
    description: 'Манты with начинкой из мяса и картофеля.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1533777324565-a040eb52facd?auto=format&fit=crop&q=80&w=800',
    proteins: 10,
    fats: 8
  },
  {
    id: 's17_new',
    name: 'Ашкабак манты',
    price: 110,
    description: 'Манты с нежной тыквенной начинкой.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1533777324565-a040eb52facd?auto=format&fit=crop&q=80&w=800',
    proteins: 6,
    fats: 4
  },
  {
    id: 's18_new',
    name: 'Тандыр самса',
    price: 105,
    description: 'Хрустящая самса, приготовленная в тандыре.',
    category: 'second',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 10
  },
  // Гарниры
  {
    id: 'h_sides_visual',
    name: '🍚 Гарниры',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'g1_new',
    name: 'Гречка',
    price: 105,
    description: 'Рассыпчатая гречневая каша.',
    category: 'sides',
    image: 'https://i.ibb.co/wm0tjqf/image.jpg',
    proteins: 4,
    fats: 2,
    portions: [
      { label: 'Порция', price: 105 },
      { label: '0.5 порции', price: 85 }
    ]
  },
  {
    id: 'g2_new',
    name: 'Картошка фри',
    price: 105,
    description: 'Золотистый хрустящий картофель.',
    category: 'sides',
    image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&q=80&w=800',
    proteins: 3,
    fats: 15
  },
  {
    id: 'g3_new',
    name: 'Гуруч',
    price: 105,
    description: 'Отварной рис.',
    category: 'sides',
    image: 'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&q=80&w=800',
    proteins: 3,
    fats: 1,
    portions: [
      { label: 'Порция', price: 105 },
      { label: '0.5 порции', price: 85 }
    ]
  },
  {
    id: 'g4_new',
    name: 'Картошка пюре',
    price: 105,
    description: 'Нежное картофельное пюре на молоке.',
    category: 'sides',
    image: 'https://i.ibb.co/S4C06dC3/image.jpg',
    proteins: 2,
    fats: 4
  },
  {
    id: 'g5_new',
    name: 'Макарон',
    price: 105,
    description: 'Отварные макароны.',
    category: 'sides',
    image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&q=80&w=800',
    proteins: 5,
    fats: 2,
    portions: [
      { label: 'Порция', price: 105 },
      { label: '0.5 порции', price: 85 }
    ]
  },
  // Салаты
  {
    id: 'h_salads_visual',
    name: '🥗 Салаты',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'sl1',
    name: 'Свежий (нарезка)',
    price: 165,
    description: 'Классический салат из свежих огурцов и помидоров.',
    category: 'salads',
    image: 'https://i.ibb.co/7tJ6yv52/image.jpg',
    proteins: 1,
    fats: 0
  },
  {
    id: 'sl2',
    name: 'Оливье (нарезка)',
    price: 165,
    description: 'Традиционный праздничный салат с овощами и мясом.',
    category: 'salads',
    image: 'https://i.ibb.co/Z6c5dbLN/image.jpg',
    proteins: 8,
    fats: 12
  },
  {
    id: 'sl3',
    name: 'Капуста салаты (нарезка)',
    price: 215,
    description: 'Витаминный салат из свежей капусты.',
    category: 'salads',
    image: 'https://i.ibb.co/6cHzQpmF/image.jpg',
    proteins: 2,
    fats: 1
  },
  {
    id: 'sl4',
    name: 'Колхозный',
    price: 165,
    description: 'Сытный домашний салат.',
    category: 'salads',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=800',
    proteins: 4,
    fats: 6
  },
  {
    id: 'sl5',
    name: 'Сабиз салаты (нарезка)',
    price: 115,
    description: 'Полезный салат из свежей моркови.',
    category: 'salads',
    image: 'https://i.ibb.co/VWNwJq6w/image.jpg',
    proteins: 1,
    fats: 0
  },
  {
    id: 'sl6',
    name: 'Винегрет (нарезка)',
    price: 115,
    description: 'Классический салат из отварных овощей.',
    category: 'salads',
    image: 'https://i.ibb.co/5hV9RhSP/image.jpg',
    proteins: 2,
    fats: 4
  },
  {
    id: 'sl7',
    name: 'Сузмо́ салат (нарезка)',
    price: 75,
    description: 'Традиционный салат на основе сузмо.',
    category: 'salads',
    image: 'https://i.ibb.co/HvGLfdd/image.jpg',
    proteins: 6,
    fats: 8
  },
  // Завтраки (Дополнительно)
  {
    id: 'h_additional_visual',
    name: '🍳 Дополнительно',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'zf1',
    name: 'Яичница (1-штук)',
    price: 35,
    description: 'Классическая яичница из одного яйца.',
    category: 'breakfast',
    image: 'https://i.ibb.co/Q7cPxYBz/image.jpg',
    proteins: 7,
    fats: 6
  },
  {
    id: 'zf2',
    name: 'Блинчик (1-штук со сметаной)',
    price: 25,
    description: 'Домашний блинчик с нежной сметаной.',
    category: 'breakfast',
    image: 'https://i.ibb.co/ksDXTZfT/image.jpg',
    proteins: 3,
    fats: 4
  },
  {
    id: 'zf3',
    name: 'Блинчик (1-штук с творогом)',
    price: 40,
    description: 'Блинчик с начинкой из свежего творога.',
    category: 'breakfast',
    image: 'https://i.ibb.co/d003HxXS/image.jpg',
    proteins: 6,
    fats: 5
  },
  {
    id: 'zf4',
    name: 'Блинчик (1-штук с мясом)',
    price: 40,
    description: 'Сытный блинчик с мясным фаршем.',
    category: 'breakfast',
    image: 'https://i.ibb.co/s4skMWQ/image.jpg',
    proteins: 8,
    fats: 7
  },
  {
    id: 'zf5',
    name: 'Блинчик (1-штук с картошкой)',
    price: 35,
    description: 'Блинчик с картофельным пюре.',
    category: 'breakfast',
    image: 'https://i.ibb.co/0RggsKdP/image.jpg',
    proteins: 4,
    fats: 4
  },
  {
    id: 'zf6',
    name: 'Тамчы самса',
    price: 105,
    description: 'Маленькая сочная самса.',
    category: 'breakfast',
    image: 'https://i.ibb.co/8DzqnSjx/image.jpg',
    proteins: 10,
    fats: 12
  },
  {
    id: 'zf7',
    name: 'Боорсок 350гр',
    price: 105,
    description: 'Традиционные жареные кусочки теста (350г).',
    category: 'breakfast',
    image: 'https://i.ibb.co/KcRddG7W/image.jpg',
    proteins: 8,
    fats: 15
  },
  {
    id: 'zf8',
    name: 'Боорсок 1кг',
    price: 305,
    description: 'Традиционные жареные кусочки теста (1кг).',
    category: 'breakfast',
    image: 'https://i.ibb.co/KcRddG7W/image.jpg',
    proteins: 24,
    fats: 45
  },
  {
    id: 'zf9',
    name: 'Ширин гуруч',
    price: 105,
    description: 'Сладкий рис с сухофруктами.',
    category: 'breakfast',
    image: 'https://i.ibb.co/204f9fxL/image.jpg',
    proteins: 3,
    fats: 2
  },
  // Пицца
  {
    id: 'h_pizza_visual',
    name: '🍕 Пицца',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'pf1',
    name: 'Маргарита',
    price: 340,
    description: 'Классическая пицца с томатами и моцареллой.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1574071318508-1cdbad80ad38?auto=format&fit=crop&q=80&w=800',
    proteins: 10,
    fats: 12,
    portions: [
      { label: 'Средняя', price: 340 },
      { label: 'Большая', price: 440 }
    ]
  },
  {
    id: 'pf2',
    name: 'Цезарь',
    price: 410,
    description: 'Пицца по мотивам знаменитого салата.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800',
    proteins: 14,
    fats: 16,
    portions: [
      { label: 'Средняя', price: 410 },
      { label: 'Большая', price: 520 }
    ]
  },
  {
    id: 'pf3',
    name: 'Пепперони',
    price: 420,
    description: 'Пицца с острыми колбасками пепперони.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&q=80&w=800',
    proteins: 15,
    fats: 22,
    portions: [
      { label: 'Средняя', price: 420 },
      { label: 'Большая', price: 530 }
    ]
  },
  {
    id: 'pf4',
    name: 'Мясная',
    price: 470,
    description: 'Пицца с несколькими видами мяса.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800',
    proteins: 18,
    fats: 24,
    portions: [
      { label: 'Средняя', price: 470 },
      { label: 'Большая', price: 590 }
    ]
  },
  {
    id: 'pf5',
    name: 'Четыре сыра',
    price: 420,
    description: 'Сочетание четырех изысканных сыров.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 18,
    portions: [
      { label: 'Средняя', price: 420 },
      { label: 'Большая', price: 530 }
    ]
  },
  {
    id: 'pf6',
    name: 'Шашлычный',
    price: 470,
    description: 'Пицца с кусочками сочного шашлыка.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800',
    proteins: 20,
    fats: 22,
    portions: [
      { label: 'Средняя', price: 470 },
      { label: 'Большая', price: 600 }
    ]
  },
  {
    id: 'pf7',
    name: 'Ассорти',
    price: 460,
    description: 'Пицца со всеми популярными ингредиентами.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800',
    proteins: 16,
    fats: 20,
    portions: [
      { label: 'Средняя', price: 460 },
      { label: 'Большая', price: 570 }
    ]
  },
  {
    id: 'pf8',
    name: 'Чикен',
    price: 410,
    description: 'Пицца с нежным куриным филе.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800',
    proteins: 18,
    fats: 14,
    portions: [
      { label: 'Средняя', price: 410 },
      { label: 'Большая', price: 520 }
    ]
  },
  {
    id: 'pf9',
    name: 'Феридей',
    price: 450,
    description: 'Особая фирменная пицца.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800',
    proteins: 16,
    fats: 18,
    portions: [
      { label: 'Средняя', price: 450 },
      { label: 'Большая', price: 560 }
    ]
  },
  {
    id: 'pf10',
    name: 'Жульен',
    price: 440,
    description: 'Пицца с грибами и сливочным соусом.',
    category: 'pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 16,
    portions: [
      { label: 'Средняя', price: 440 },
      { label: 'Большая', price: 550 }
    ]
  },
  // Бургеры
  {
    id: 'h_burgers_visual',
    name: '🍔 Бургеры',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'bf1',
    name: 'Бургер',
    price: 120,
    description: 'Классический бургер с сочной котлетой.',
    category: 'burgers',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=800',
    proteins: 18,
    fats: 14
  },
  {
    id: 'bf2',
    name: 'Чизбургер',
    price: 150,
    description: 'Бургер с плавленым сыром чеддер.',
    category: 'burgers',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=800',
    proteins: 20,
    fats: 18
  },
  {
    id: 'bf3',
    name: 'Чилибургер',
    price: 160,
    description: 'Острый бургер с соусом чили.',
    category: 'burgers',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=800',
    proteins: 19,
    fats: 16
  },
  {
    id: 'bf4',
    name: 'Мраморный бургер',
    price: 250,
    description: 'Премиальный бургер с котлетой из мраморной говядины.',
    category: 'burgers',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=800',
    proteins: 25,
    fats: 22
  },
  // Хот-дог
  {
    id: 'h_hotdog_visual',
    name: '🌭 Хот-дог',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'h1',
    name: 'Хот-Дог',
    price: 80,
    description: 'Классический хот-дог с сосиской и соусами.',
    category: 'hotdog',
    image: 'https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&q=80&w=800',
    proteins: 8,
    fats: 12
  },
  {
    id: 'h2',
    name: 'Хот-Дог двойной',
    price: 100,
    description: 'Хот-дог с двумя сосисками для двойного удовольствия.',
    category: 'hotdog',
    image: 'https://images.unsplash.com/photo-1612392062631-94dd858cba88?auto=format&fit=crop&q=80&w=800',
    proteins: 14,
    fats: 20
  },
  {
    id: 'h3',
    name: 'Французский хот-дог',
    price: 130,
    description: 'Хрустящая булочка, сосиска гриль и горчичный соус.',
    category: 'hotdog',
    image: 'https://i.ibb.co/jkPdZZDQ/image.jpg',
    proteins: 10,
    fats: 18
  },
  // Суши
  {
    id: 'h_sushi_visual',
    name: '🍣 Суши',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'su1',
    name: 'Роллы Филадельфия',
    price: 850,
    description: 'Лосось, сливочный сыр, огурец и рис.',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 10
  },
  // ХОЛОДНЫЕ РОЛЛЫ
  {
    id: 'su_cal_kunjut',
    name: 'КАЛИФОРНИЯ КУНЖУТ',
    price: 280,
    description: 'Крабовый микс, огурец, кунжут (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 8,
    fats: 6
  },
  {
    id: 'su_phil_prem',
    name: 'ФИЛАДЕЛЬФИЯ ПРЕМИУМ',
    price: 395,
    description: 'Лосось, сливочный сыр, огурец (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 10
  },
  {
    id: 'su_salmon_grill',
    name: 'ЛОСОСЬ ГРИЛЬ',
    price: 410,
    description: 'Лосось, омлет, угорь, сливочный сыр (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 14,
    fats: 12
  },
  {
    id: 'su_phil_avo',
    name: 'ФИЛАДЕЛЬФИЯ С АВОКАДО',
    price: 360,
    description: 'Лосось, сливочный сыр, авокадо (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 11,
    fats: 13
  },
  {
    id: 'su_phil_class',
    name: 'ФИЛАДЕЛЬФИЯ КЛАССИКА',
    price: 350,
    description: 'Лосось, сливочный сыр, огурец (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 10
  },
  {
    id: 'su_amer_maki',
    name: 'АМЕРИКА МАКИ',
    price: 380,
    description: 'Копченный лосось, угорь, сливочный сыр, огурец (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 15,
    fats: 14
  },
  {
    id: 'su_phil_unagi_prem',
    name: 'ФИЛАДЕЛЬФИЯ В УГРЕ ПРЕМИУМ',
    price: 370,
    description: 'Угорь, сливочный сыр, такуан (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 13,
    fats: 15
  },
  {
    id: 'su_cal_class',
    name: 'КАЛИФОРНИЯ КЛАССИКА',
    price: 320,
    description: 'Крабовый микс, огурец, тобико (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 9,
    fats: 7
  },
  {
    id: 'su_phil_tobiko',
    name: 'ФИЛАДЕЛЬФИЯ ТОБИКО',
    price: 350,
    description: 'Икра тобико, лосось, сливочный сыр, огурец (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 11
  },
  {
    id: 'su_syake_bonito',
    name: 'СЯКЕ БОНИТО',
    price: 345,
    description: 'Жаренный лосось, Сливочный сыр, Огурец, стружка тунца (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 14,
    fats: 10
  },
  {
    id: 'su_henoki',
    name: 'ХЕНОКИ',
    price: 345,
    description: 'Тобико, жаренный лосось, огурец, сливочный сыр (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 13,
    fats: 11
  },
  {
    id: 'su_samurai',
    name: 'САМУРАЙ',
    price: 340,
    description: 'Лосось, крабовый микс, кунжут, сливочный сыр (8 шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 14,
    fats: 12
  },
  {
    id: 'su_creamy_salmon',
    name: 'СЛИВОЧНЫЙ ЛОСОСЬ',
    price: 330,
    description: 'Лосось, сливочный сыр, черно-белый кунжут (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 11
  },
  // ЗАПЕЧЁННЫЕ РОЛЛЫ
  {
    id: 'su_cheese_focus',
    name: 'СЫРНЫЙ ФОКУС',
    price: 380,
    description: 'Угорь, сливочный сыр, крабовый микс, сыр пармезан, тобико (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 15,
    fats: 16
  },
  {
    id: 'su_aramaki',
    name: 'АРАМАКИ',
    price: 365,
    description: 'Лосось, омлет, сливочный сыр, тобико (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 13,
    fats: 12
  },
  {
    id: 'su_ebi_roll',
    name: 'ЭБИ РОЛЛ',
    price: 330,
    description: 'Креветки, омлет, яки соус, сливочный сыр (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 10
  },
  {
    id: 'su_unagi_maki',
    name: 'УНАГИ МАКИ',
    price: 360,
    description: 'Угорь, сливочный сыр, авокадо, крабовый микс, майонезный соус (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 14,
    fats: 15
  },
  {
    id: 'su_chicken_hot',
    name: 'ЧИКЕН ХОТ',
    price: 320,
    description: 'Куриная грудка, омлет, кунжут, сливочный сыр (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 16,
    fats: 10
  },
  {
    id: 'su_ayashi',
    name: 'АЯШИ',
    price: 270,
    description: 'Сырный соус, омлет, крабовый микс, тобико (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 9,
    fats: 11
  },
  {
    id: 'su_unagi_hot',
    name: 'УНАГИ ХОТ',
    price: 345,
    description: 'Куриная грудка, угорь, омлет, сливочный сыр, кунжут (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 15,
    fats: 13
  },
  {
    id: 'su_florida',
    name: 'ФЛОРИДА',
    price: 325,
    description: 'Крабовый микс, омлет, сливочный сыр, тобико (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 10,
    fats: 11
  },
  {
    id: 'su_legenda',
    name: 'ЛЕГЕНДА',
    price: 350,
    description: 'Угорь, лосось, креветки, сливочный сыр, тобико (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 16,
    fats: 14
  },
  {
    id: 'su_tender',
    name: 'НЕЖНЫЙ',
    price: 330,
    description: 'Куриная грудка, сырный соус, айсберг, сливочный сыр (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 15,
    fats: 12
  },
  // РОЛЛ ТЕМПУРА
  {
    id: 'su_unagi_fry',
    name: 'УНАГИ ФРАЙ',
    price: 330,
    description: 'Угорь, сливочный сыр, тобико, огурец (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 14,
    fats: 16
  },
  {
    id: 'su_tempura_salmon',
    name: 'ТЕМПУРА С ЛОСОСЕМ',
    price: 350,
    description: 'Лосось, сливочный сыр (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 13,
    fats: 15
  },
  {
    id: 'su_tempura_ebi',
    name: 'ТЕМПУРА С КРЕВЕТКОЙ',
    price: 335,
    description: 'Креветки, омлет, яки соус, сливочный сыр (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 12,
    fats: 14
  },
  {
    id: 'su_salmon_fry',
    name: 'САЛЬМОН ФРАЙ',
    price: 345,
    description: 'Лосось, угорь, авокадо, сливочный сыр (8шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 15,
    fats: 16
  },
  // СЕТ НАБОРЫ
  {
    id: 'su_set_sahara',
    name: 'Сет Сахара',
    price: 950,
    description: 'Арамаки, Флорида, Аяши (21 шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 35,
    fats: 30
  },
  {
    id: 'su_set_super',
    name: 'СУПЕР СЕТ',
    price: 910,
    description: 'Самурай, Сяке бонито, Хиноки, ролл огурец (30 шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 40,
    fats: 35
  },
  {
    id: 'su_set_hit',
    name: 'СУПЕР ХИТ',
    price: 970,
    description: 'Унаги спайси, Хеноки, Калифорния в кунжуте, ролл огурец (30 шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 42,
    fats: 38
  },
  {
    id: 'su_set_trio',
    name: 'СЕТ НА ТРИО',
    price: 1250,
    description: 'Темпура с угрем, темпура с креветкой, Чикен хот, Яки ролл, литр кола в подарок (32шт)',
    category: 'sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    proteins: 50,
    fats: 45
  },
  // Напитки
  {
    id: 'h_drinks_visual',
    name: '🥤 Напитки',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'dr_black_tea',
    name: 'Черный чай',
    price: 20,
    description: 'Классический черный чай.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1544787210-228394c3d3e0?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 2
  },
  {
    id: 'dr_green_tea',
    name: 'Зеленый чай',
    price: 20,
    description: 'Освежающий зеленый чай.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 2
  },
  {
    id: 'dr_cola_1l',
    name: 'Кола 1л',
    price: 100,
    description: 'Классическая Кока-Кола 1 литр.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 420
  },
  {
    id: 'dr_cola_15l',
    name: 'Кола 1.5л',
    price: 150,
    description: 'Классическая Кока-Кола 1.5 литра.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 630
  },
  {
    id: 'dr_cola_2l',
    name: 'Кола 2л',
    price: 180,
    description: 'Классическая Кока-Кола 2 литра.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 840
  },
  {
    id: 'dr_pepsi_1l',
    name: 'Пепси 1л',
    price: 100,
    description: 'Освежающий Пепси 1 литр.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1553456558-aff63285bdd1?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 420
  },
  {
    id: 'dr_pepsi_15l',
    name: 'Пепси 1.5л',
    price: 150,
    description: 'Освежающий Пепси 1.5 литра.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1553456558-aff63285bdd1?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 630
  },
  {
    id: 'dr_pepsi_2l',
    name: 'Пепси 2л',
    price: 180,
    description: 'Освежающий Пепси 2 литра.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1553456558-aff63285bdd1?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 840
  },
  {
    id: 'dr_piala_1l',
    name: 'Пиала 1л',
    price: 100,
    description: 'Большая порция напитка Пиала 1 литр.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 400
  },
  {
    id: 'dr_fanta_1l',
    name: 'Фанта 1л',
    price: 100,
    description: 'Апельсиновая Фанта 1 литр.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1624517452488-04869289c4ca?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 480
  },
  {
    id: 'dr_kompot',
    name: 'Компот',
    price: 100,
    description: 'Домашний ягодный компот.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 150
  },
  {
    id: 'dr_sherbet',
    name: 'Шербет',
    price: 100,
    description: 'Восточный прохладительный напиток.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 150
  },
  {
    id: 'dr2',
    name: 'Капучино',
    price: 300,
    description: 'Ароматный кофе с густой молочной пенкой.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&q=80&w=800',
    proteins: 4,
    fats: 5,
    calories: 120
  },
  {
    id: 'dr1',
    name: 'Лимонад Домашний',
    price: 250,
    description: 'Освежающий напиток из натуральных лимонов и мяты.',
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=800',
    proteins: 0,
    fats: 0,
    calories: 100
  },
  // Шаурма
  {
    id: 'h_shawarma_visual',
    name: '🌯 Шаурма',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'sh_trad',
    name: 'Шаурма традиционная',
    price: 180,
    description: 'Классическая шаурма с сочным мясом и свежими овощами.',
    category: 'shawarma',
    image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&q=80&w=800',
    proteins: 15,
    fats: 12
  },
  {
    id: 'sh_fries',
    name: 'Шаурма с картошкой фри',
    price: 200,
    description: 'Сытная шаурма с добавлением хрустящего картофеля фри.',
    category: 'shawarma',
    image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&q=80&w=800',
    proteins: 16,
    fats: 18
  },
  {
    id: 'sh_mex',
    name: 'Шаурма мексиканская',
    price: 200,
    description: 'Пикантная шаурма с острыми нотками мексиканской кухни.',
    category: 'shawarma',
    image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&q=80&w=800',
    proteins: 15,
    fats: 14
  },
  {
    id: 'sh_royal',
    name: 'Шаурма королевская',
    price: 250,
    description: 'Большая порция с двойной начинкой для истинных ценителей.',
    category: 'shawarma',
    image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&q=80&w=800',
    proteins: 22,
    fats: 20
  },
  {
    id: 'sh_pineapple',
    name: 'Шаурма с ананасом',
    price: 250,
    description: 'Экзотическое сочетание нежного мяса и сладкого ананаса.',
    category: 'shawarma',
    image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&q=80&w=800',
    proteins: 14,
    fats: 11
  },
  {
    id: 'sh_cheese_new',
    name: 'Шаурма сырная',
    price: 250,
    description: 'Максимум сыра для нежного и насыщенного вкуса.',
    category: 'shawarma',
    image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&q=80&w=800',
    proteins: 17,
    fats: 19
  },
  // Десерты
  {
    id: 'h_desserts_visual',
    name: '🍰 Десерты',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 'd1',
    name: 'Чизкейк',
    price: 180,
    description: 'Классический сливочный десерт на песочной основе.',
    category: 'desserts',
    image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&q=80&w=800',
    proteins: 6,
    fats: 18
  },
  {
    id: 'd_napoleon',
    name: 'Торт Наполеон',
    price: 100,
    description: 'Классический слоеный торт с нежным кремом.',
    category: 'desserts',
    image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&q=80&w=800',
    proteins: 4,
    fats: 12
  },
  {
    id: 'd_snickers',
    name: 'Сникерс',
    price: 100,
    description: 'Шоколадный торт с арахисом и карамелью.',
    category: 'desserts',
    image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&q=80&w=800',
    proteins: 5,
    fats: 15
  },
  {
    id: 'd_medovik',
    name: 'Медовик',
    price: 100,
    description: 'Традиционный медовый торт.',
    category: 'desserts',
    image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&q=80&w=800',
    proteins: 3,
    fats: 10
  },
  {
    id: 'd2',
    name: 'Тирамису',
    price: 220,
    description: 'Итальянский десерт с маскарпоне и кофейной пропиткой.',
    category: 'desserts',
    image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&q=80&w=800',
    proteins: 5,
    fats: 15
  },
  {
    id: 'd3',
    name: 'Мороженое ассорти',
    price: 120,
    description: 'Три шарика нежного мороженого разных вкусов.',
    category: 'desserts',
    image: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&q=80&w=800',
    proteins: 3,
    fats: 8
  },
  // Соусы
  {
    id: 'h_sauces_visual',
    name: '🥫 Соусы',
    isHeader: true,
    price: 0, proteins: 0, fats: 0, description: '', category: 'menu', image: ''
  },
  {
    id: 's1',
    name: 'Кетчуп',
    price: 30,
    description: 'Классический томатный кетчуп.',
    category: 'sauces',
    image: 'https://images.unsplash.com/photo-1585325701165-351af9ad665e?auto=format&fit=crop&q=80&w=800',
    proteins: 1,
    fats: 0
  },
  {
    id: 's2',
    name: 'Майонез',
    price: 30,
    description: 'Густой сливочный майонез.',
    category: 'sauces',
    image: 'https://images.unsplash.com/photo-1585325701165-351af9ad665e?auto=format&fit=crop&q=80&w=800',
    proteins: 1,
    fats: 20
  },
  {
    id: 's3',
    name: 'Чесночный соус',
    price: 40,
    description: 'Ароматный соус с чесноком и зеленью.',
    category: 'sauces',
    image: 'https://images.unsplash.com/photo-1585325701165-351af9ad665e?auto=format&fit=crop&q=80&w=800',
    proteins: 1,
    fats: 15
  },
  {
    id: 's4',
    name: 'Сырный соус',
    price: 40,
    description: 'Насыщенный соус со вкусом чеддера.',
    category: 'sauces',
    image: 'https://images.unsplash.com/photo-1585325701165-351af9ad665e?auto=format&fit=crop&q=80&w=800',
    proteins: 2,
    fats: 18
  }
];

const GUARANTEES = [
  "Мы гарантируем",
  "🍽 Качество блюд",
  "☕ Идеальный вкус",
  "🧼 Чистота и комфорт",
  "💎 Премиум обслуживание",
  "⏱ Быстрое обслуживание",
  "📸 Instagram-атмосфера",
  "🛡 Мы гарантируем безопасность"
];

export default function App() {
  const [lang, setLang] = useState<Language>('ru');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [stockState, setStockState] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem("menuStock");
    return saved ? JSON.parse(saved) : {};
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMbankModalOpen, setIsMbankModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('menu');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [customMenu, setCustomMenu] = useState<MenuItem[]>([]);
  const [deletedItemIds, setDeletedItemIds] = useState<string[]>([]);
  const [tableNumber, setTableNumber] = useState<string | null>(null);
  const [personCount, setPersonCount] = useState<number>(1);
  const [currentOrderStatus, setCurrentOrderStatus] = useState<string | null>(null);
  const [isOrdering, setIsOrdering] = useState(false);
  const [loadingType, setLoadingType] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showThankYou, setShowThankYou] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [checkoutMode, setCheckoutMode] = useState<'now' | 'delivery' | null>(null);

  useEffect(() => {
    console.log("showReceipt state changed:", showReceipt);
  }, [showReceipt]);

  useEffect(() => {
    if (!isCartOpen) {
      setCheckoutMode(null);
    }
  }, [isCartOpen]);

  const t = translations[lang];

  useEffect(() => {
    const savedDeleted = localStorage.getItem("deletedItems");
    if (savedDeleted) {
      setDeletedItemIds(JSON.parse(savedDeleted));
    }
    
    const savedMenu = localStorage.getItem("menu");
    if (savedMenu) {
      const parsed = JSON.parse(savedMenu);
      const formatted: MenuItem[] = parsed.map((item: any, index: number) => ({
        id: `custom-${index}`,
        name: item.name,
        price: Number(item.price),
        description: 'Добавлено через админ панель',
        category: 'menu',
        image: item.image,
        proteins: 0,
        fats: 0
      }));
      setCustomMenu(formatted);
    }
  }, [showAdmin]);

  const allMenuItems = [...MENU_ITEMS, ...customMenu].filter(item => !deletedItemIds.includes(item.id));

  const addItem = (item: { name: string; price: string; image: string; stock: number }) => {
    const savedMenu = localStorage.getItem("menu");
    const currentMenu = savedMenu ? JSON.parse(savedMenu) : [];
    const updatedMenu = [...currentMenu, { name: item.name, price: item.price, image: item.image }];
    localStorage.setItem("menu", JSON.stringify(updatedMenu));
    
    // Save stock separately to keep standard logic
    const newStockState = { ...stockState, [`custom-${updatedMenu.length - 1}`]: item.stock };
    setStockState(newStockState);
    localStorage.setItem("menuStock", JSON.stringify(newStockState));

    // Trigger re-render by updating customMenu
    const formatted: MenuItem[] = updatedMenu.map((m: any, index: number) => ({
      id: `custom-${index}`,
      name: m.name,
      price: Number(m.price),
      description: 'Добавлено через админ панель',
      category: 'menu',
      image: m.image,
      proteins: 0,
      fats: 0,
      stock: stockState[`custom-${index}`]
    }));
    setCustomMenu(formatted);
  };
  
  const updateStock = (id: string, newStock: number) => {
    const updatedStock = { ...stockState, [id]: newStock };
    setStockState(updatedStock);
    localStorage.setItem("menuStock", JSON.stringify(updatedStock));
  };

  const deleteItem = (id: string) => {
    if (id.startsWith('custom-')) {
      const index = parseInt(id.split('-')[1]);
      const savedMenu = localStorage.getItem("menu");
      if (savedMenu) {
        const currentMenu = JSON.parse(savedMenu);
        const updatedMenu = currentMenu.filter((_: any, i: number) => i !== index);
        localStorage.setItem("menu", JSON.stringify(updatedMenu));
        
        const formatted: MenuItem[] = updatedMenu.map((m: any, idx: number) => ({
          id: `custom-${idx}`,
          name: m.name,
          price: Number(m.price),
          description: 'Добавлено через админ панель',
          category: 'menu',
          image: m.image,
          proteins: 0,
          fats: 0
        }));
        setCustomMenu(formatted);
      }
    } else {
      const updatedDeleted = [...deletedItemIds, id];
      setDeletedItemIds(updatedDeleted);
      localStorage.setItem("deletedItems", JSON.stringify(updatedDeleted));
    }
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const table = params.get('table');
    if (table) {
      setTableNumber(table);
    }
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    const q = query(
      collection(db, "orders"),
      where("userId", "==", auth.currentUser.uid),
      orderBy("createdAt", "desc"),
      limit(1)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const latestOrder = snapshot.docs[0].data();
        const createdAt = latestOrder.createdAt?.toDate?.() || new Date(latestOrder.createdAt);
        const now = new Date();
        const diffInHours = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);

        // Only show if the order is from the last 6 hours
        if (diffInHours < 6) {
          setCurrentOrderStatus(latestOrder.status);
        } else {
          setCurrentOrderStatus(null);
        }
      } else {
        setCurrentOrderStatus(null);
      }
    });

    return () => unsubscribe();
  }, [auth.currentUser]);

  const addToCart = (item: MenuItem, selectedPortion?: Portion) => {
    const currentStock = stockState[item.id] !== undefined ? stockState[item.id] : (item.stock !== undefined ? item.stock : 999);
    
    if (currentStock <= 0) return;

    // Decrease stock
    const newStock = Math.max(0, currentStock - 1);
    const updatedStock = { ...stockState, [item.id]: newStock };
    setStockState(updatedStock);
    localStorage.setItem("menuStock", JSON.stringify(updatedStock));

    setCart(prev => {
      const cartId = selectedPortion ? `${item.id}-${selectedPortion.label}` : item.id;
      const existing = prev.find(i => i.cartId === cartId);
      
      if (existing) {
        return prev.map(i => i.cartId === cartId ? { ...i, quantity: i.quantity + 1 } : i);
      }
      
      return [...prev, { 
        ...item, 
        cartId,
        quantity: 1, 
        price: selectedPortion ? selectedPortion.price : item.price,
        selectedPortion: selectedPortion?.label
      }];
    });
  };

  const removeFromCart = (cartId: string) => {
    setCart(prev => {
      const existing = prev.find(i => i.cartId === cartId);
      if (existing && existing.quantity > 1) {
        return prev.map(i => i.cartId === cartId ? { ...i, quantity: i.quantity - 1 } : i);
      }
      return prev.filter(i => i.cartId !== cartId);
    });
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const serviceCharge = personCount * 10;
  const total = subtotal + serviceCharge;

  const filteredItems = activeCategory === 'menu' 
    ? allMenuItems 
    : allMenuItems.filter(item => item.category === activeCategory);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (error: any) {
        // Silently handle auth errors to not disturb the user
        // The developer will see this in the console
        if (error.code === 'auth/admin-restricted-operation') {
          console.warn("⚠️ Anonymous Auth is disabled in Firebase Console. Order tracking will be limited.");
        } else {
          console.error("Auth initialization error:", error);
        }
      }
    };
    initAuth();
  }, []);

  const handleFirestoreError = (error: unknown, operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write', path: string | null) => {
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
      },
      operationType,
      path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  };

  const handleOrder = async (type: 'whatsapp' | 'delivery' | 'now' | 'cash' = 'whatsapp', isMbank = false) => {
    console.log("handleOrder called with:", { type, isMbank, cartLength: cart.length, isOrdering });
    if (cart.length === 0 || isOrdering) return;

    setIsOrdering(true);
    setLoadingType(type);
    const orderTime = new Date().toLocaleTimeString();
    const finalServiceCharge = (type === 'delivery' || type === 'whatsapp') ? 0 : personCount * 10;
    const finalTotal = subtotal + finalServiceCharge;
    
    // Generate Order ID for delivery
    const generateOrderId = () => Math.floor(100000 + Math.random() * 900000);
    const orderId = type === 'delivery' ? generateOrderId() : null;

    // For cash payments, show receipt immediately for best UX
    if (type === 'cash') {
      setShowReceipt(true);
      setTimeout(() => {
        setIsCartOpen(false);
      }, 100);
    }

    // Firebase Order Submission
    try {
      // Try to authenticate silently, but don't block if it fails
      if (!auth.currentUser) {
        signInAnonymously(auth).catch(e => console.warn("Silent auth failed, continuing as guest:", e));
      }

      const orderData = {
        userId: auth.currentUser?.uid || null,
        orderId: orderId, // Added generated order ID
        table: type === 'delivery' ? "Delivery" : (tableNumber ? `Table ${tableNumber}` : "Table 1"),
        items: cart.map(item => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          portion: item.selectedPortion || null
        })),
        time: orderTime,
        status: "pending",
        type: type === 'now' ? 'now' : (type === 'cash' ? 'cash' : (type === 'delivery' ? 'delivery' : 'whatsapp')),
        createdAt: serverTimestamp(),
        paymentMethod: isMbank ? 'mbank' : (type === 'cash' ? 'cash' : 'other'),
        personCount: type === 'delivery' ? 0 : personCount,
        serviceCharge: finalServiceCharge,
        subtotal: subtotal,
        total: finalTotal
      };

      try {
        console.log("Attempting to add order to Firebase...", orderData);
        await addDoc(collection(db, "orders"), orderData);
        console.log("Order added successfully!");
      } catch (error: any) {
        handleFirestoreError(error, 'create', 'orders');
      }
      
      setIsOrdering(false);
      setLoadingType(null);
      setCheckoutMode(null);
      
      if (type === 'cash') {
        // Receipt already shown above
        return;
      }

      if (type === 'now') {
        if (isMbank) {
          // Generate WhatsApp message for admin
          let text = `${lang === 'en' ? 'Hello' : 'Здравствуйте'}! `;
          text += `ОПЛАЧЕН ЗАКАЗ (В КАФЕ) из Наргиз:%0A`;
          text += `📍 ${tableNumber ? `Стол: ${tableNumber}` : "Стол: 1"}%0A%0A`;

          cart.forEach(item => {
            text += `• ${item.name} x${item.quantity} — ${item.price * item.quantity} сом%0A`;
          });
          text += `%0A*${t.total}: ${finalTotal} сом*`;
          text += `%0A%0A✅ *Оплачено через MBANK*`;

          const whatsappUrl = `https://wa.me/996553077077?text=${text}`;
          
          window.open('https://mbank.kg/qr/880345238471', '_blank');
          setTimeout(() => {
            window.open(whatsappUrl, '_blank');
          }, 1000);
          setIsMbankModalOpen(false);
        }
        setShowThankYou(true);
        setIsCartOpen(false);
        setCart([]); // Clear cart after successful order
        return;
      }

    } catch (error: any) {
      setIsOrdering(false);
      setLoadingType(null);
      console.error("Detailed Order Error: ", error);
      
      let friendlyMessage = "Не удалось отправить заказ. Пожалуйста, проверьте интернет-соединение.";
      try {
        const parsed = JSON.parse(error.message);
        if (parsed.error) {
          if (parsed.error.includes("timeout") || parsed.error.includes("время ожидания")) {
            friendlyMessage = "Сервер долго не отвечает. Пожалуйста, попробуйте еще раз через минуту.";
          } else if (parsed.error.includes("permission")) {
            friendlyMessage = "Ошибка доступа. Пожалуйста, войдите в систему или обратитесь к администратору.";
          } else {
            friendlyMessage = `Ошибка: ${parsed.error}`;
          }
        }
      } catch (e) {
        friendlyMessage = error.message || friendlyMessage;
      }
      
      setOrderError(friendlyMessage);
      return;
    }

    // Only Delivery uses WhatsApp
    if (type === 'delivery') {
      let text = `Здравствуйте! Я заказала:\n\n`;

      cart.forEach(item => {
        text += `${item.name} - ${item.price} сом\n`;
      });
      
      if (orderId) {
        text += `\n🧾 Номер заказа: ${orderId}`;
      }

      text += `\nТип: Доставка`;
      text += `\nАдрес: (напишите сюда)`;
      
      if (isMbank) {
        text += `\n\n✅ *Оплачено через MBANK*\n(Чек прикреплен ниже)`;
      }

      const encodedText = encodeURIComponent(text);
      const whatsappUrl = `https://wa.me/996553077077?text=${encodedText}`;
      
      if (isMbank) {
        window.open('https://mbank.kg/qr/880345238471', '_blank');
        setTimeout(() => {
          window.open(whatsappUrl, '_blank');
        }, 1000);
        setIsMbankModalOpen(false);
      } else {
        window.open(whatsappUrl, '_blank');
      }
      
      setCart([]);
      setIsCartOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white selection:bg-gold selection:text-dark flex justify-center">
      <div className="w-full max-w-[480px] min-h-screen bg-dark shadow-[0_0_100px_rgba(0,0,0,0.8)] flex flex-col relative border-x border-white/5">
            {/* Header */}
            <header className="relative h-screen flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat scale-105"
          style={{ 
            backgroundImage: 'linear-gradient(rgba(0,0,0,0.15), rgba(0,0,0,0.35)), url("https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=1600&q=80")',
          }}
        />
        
        {/* Language Switcher */}
        <div className="absolute top-6 left-6 z-20 flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
          <Globe className="w-4 h-4 text-gold" />
          {(['ru', 'ky', 'uz', 'en'] as Language[]).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`text-xs font-medium px-2 py-0.5 rounded-full transition-colors ${
                lang === l ? 'bg-gold text-dark' : 'text-gray-400 hover:text-white'
              }`}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="relative z-10 text-center px-4 translate-y-6">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-serif text-4xl md:text-6xl mb-3 tracking-tight header-title gold-gradient-text"
          >
            Welcome to Наргиз
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-gold text-sm md:text-base font-light tracking-[0.3em] uppercase mb-8 opacity-90"
          >
            {t.subtitle}
          </motion.p>

          {tableNumber && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-black/40 backdrop-blur-xl border border-gold/30 p-4 rounded-2xl inline-block mb-8 shadow-2xl"
            >
              <h2 className="text-gold text-xl font-serif flex items-center gap-2 justify-center">
                <UtensilsCrossed className="w-5 h-5" />
                {t.tableLabel}: {tableNumber}
              </h2>
              {currentOrderStatus && (
                <p className="text-white/80 text-sm mt-2 font-medium">
                  {t.statusLabel}: 
                  <span className="text-gold ml-2">{currentOrderStatus}</span>
                </p>
              )}
            </motion.div>
          )}
        </div>
      </header>

      {/* Scrolling Ticker */}
      <div className="py-8 overflow-hidden bg-white/5 border-y border-white/5">
        <motion.div 
          animate={{ x: [0, -1000] }}
          transition={{ 
            duration: 50, 
            repeat: Infinity, 
            ease: "linear" 
          }}
          className="flex whitespace-nowrap gap-12 items-center"
        >
          {[...GUARANTEES, ...GUARANTEES, ...GUARANTEES].map((item, index) => (
            <span 
              key={index} 
              className="text-gold/80 text-sm md:text-lg font-serif tracking-wider flex items-center gap-3"
            >
              {item}
              <span className="w-2 h-2 bg-gold/30 rounded-full" />
            </span>
          ))}
        </motion.div>
      </div>
      
      {/* About Us Button Section */}
      <section className="max-w-5xl mx-auto px-6 pt-12 text-center">
        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            setIsAboutModalOpen(true);
          }}
          className="px-8 py-3 bg-gold/10 text-gold border border-gold/30 rounded-full font-medium hover:bg-gold/20 transition-all flex items-center gap-2 mx-auto"
        >
          <UtensilsCrossed className="w-5 h-5" />
          {t.aboutTitle}
        </motion.button>
      </section>

      {/* Main Content */}
      <main className="flex-1 px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-serif text-4xl text-gold">{t.menuTitle}</h2>
          <button 
            onClick={() => setIsCartOpen(true)}
            className="relative p-3 bg-dark-card border border-gold/20 rounded-full hover:border-gold transition-colors"
          >
            <ShoppingCart className="w-6 h-6 text-gold" />
            {cart.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-gold text-dark text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </button>
        </div>

        {/* Categories Row */}
        <div className="flex overflow-x-auto pb-8 gap-3 no-scrollbar scroll-smooth">
          {CATEGORIES(t).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-6 py-2.5 rounded-full whitespace-nowrap transition-all border flex items-center gap-2 text-sm ${
                activeCategory === cat.id 
                  ? 'bg-gold text-dark border-gold font-bold shadow-lg shadow-gold/20' 
                  : 'bg-white/5 text-gray-400 border-white/10 hover:border-gold/50'
              }`}
            >
              <span>{cat.icon}</span>
              <span className={cat.id === 'menu' ? 'gold-gradient-text' : ''}>{cat.name}</span>
            </button>
          ))}
        </div>

        {activeCategory === 'menu' ? (
          <div className="relative p-7 rounded-[2.5rem] overflow-hidden border border-gold/30 bg-cover bg-center shadow-2xl" style={{ backgroundImage: 'url("https://ibb.co/zHXdFq70")' }}>
            <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-0" />
            <div className="relative z-10 flex flex-col gap-y-1">
              <div className="mb-6 text-center">
                <h3 className="font-serif text-4xl font-black tracking-[0.5em] uppercase sm:text-5xl bg-gradient-to-b from-[#FFFAD0] via-[#D4AF37] to-[#AA8A2E] bg-clip-text text-transparent drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">МЕНЮ</h3>
                <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mt-2" />
              </div>
              {filteredItems.map((item) => (
                <div key={item.id}>
                  {item.isHeader ? (
                    <div className="mt-10 mb-6 border-b border-gold/20 pb-2 text-center">
                      <h3 className="font-sans text-2xl text-gold font-bold uppercase tracking-[0.1em]">{item.name}</h3>
                    </div>
                  ) : (
                    <MenuSheetItem 
                      item={item} 
                      addToCart={addToCart} 
                      t={t} 
                      stock={stockState[item.id] !== undefined ? stockState[item.id] : item.stock}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <MenuItemCard 
                  key={item.id} 
                  item={item} 
                  addToCart={addToCart} 
                  t={t} 
                  stock={stockState[item.id] !== undefined ? stockState[item.id] : item.stock}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Service Section */}
      <section className="py-12 bg-dark/50 border-y border-white/5">
        <div className="px-4">
          <h2 className="font-serif text-3xl text-gold mb-8 text-center">{t.services.title}</h2>
          <div className="grid grid-cols-1 gap-6">
            <div className="glass-card p-8 rounded-2xl text-center space-y-4 border border-gold/10 hover:border-gold/30 transition-colors">
              <div className="w-16 h-16 bg-gold/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send className="w-8 h-8 text-gold" />
              </div>
              <h3 className="text-xl font-medium text-gold">{t.services.deliveryTitle}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{t.services.deliveryDesc}</p>
            </div>

            <div className="glass-card p-8 rounded-2xl text-center space-y-4 border border-gold/10 hover:border-gold/30 transition-colors">
              <div className="w-16 h-16 bg-gold/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <UtensilsCrossed className="w-8 h-8 text-gold" />
              </div>
              <h3 className="text-xl font-medium text-gold">{t.services.bookingTitle}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{t.services.bookingDesc}</p>
            </div>

            <div className="glass-card p-8 rounded-2xl text-center space-y-4 border border-gold/10 hover:border-gold/30 transition-colors">
              <div className="w-16 h-16 bg-gold/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Coffee className="w-8 h-8 text-gold" />
              </div>
              <h3 className="text-xl font-medium text-gold">{t.services.infoTitle}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{t.services.infoDesc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Contacts Section */}
      <section className="bg-dark-card border-b border-white/5 py-12 text-center">
        <div className="px-4">
          <h2 className="font-serif text-3xl text-gold mb-10">📍 {t.contactsTitle}</h2>
          <div className="grid grid-cols-1 gap-10">
            {/* Address */}
            <div className="text-center space-y-4">
              <div className="w-12 h-12 bg-gold/10 rounded-full flex items-center justify-center mx-auto">
                <MapPin className="w-6 h-6 text-gold" />
              </div>
              <h3 className="text-xl font-medium">{t.addressLabel}</h3>
              <p className="text-gray-400">{lang === 'en' ? 'Uzgen, Manas str. 160' : 'г. Узген, ул. Манас 160'}</p>
              <a 
                href="https://2gis.kg/bishkek/geo/70000001088778491" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-block text-gold hover:text-gold-light transition-colors text-sm font-medium"
              >
                {t.open2GIS} →
              </a>
            </div>

            {/* Phone & WhatsApp */}
            <div className="text-center space-y-4">
              <div className="w-12 h-12 bg-gold/10 rounded-full flex items-center justify-center mx-auto">
                <Phone className="w-6 h-6 text-gold" />
              </div>
              <h3 className="text-xl font-medium">{t.phoneLabel}</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <a href="tel:+996553077077" className="text-gray-400 hover:text-white transition-colors">+996 553 077 077</a>
                  <a href="https://wa.me/996553077077" target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="w-5 h-5 text-green-500 hover:scale-110 transition-transform" />
                  </a>
                </div>
                <div className="flex items-center justify-center gap-2">
                  <a href="tel:+996503077077" className="text-gray-400 hover:text-white transition-colors">+996 503 077 077</a>
                  <a href="https://wa.me/996503077077" target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="w-5 h-5 text-green-500 hover:scale-110 transition-transform" />
                  </a>
                </div>
              </div>
            </div>

            {/* Instagram */}
            <div className="text-center space-y-4">
              <div className="w-12 h-12 bg-gold/10 rounded-full flex items-center justify-center mx-auto">
                <Instagram className="w-6 h-6 text-gold" />
              </div>
              <h3 className="text-xl font-medium">{t.instagramLabel}</h3>
              <p className="text-gray-400">{lang === 'en' ? 'Follow our news' : 'Следите за нашими новостями'}</p>
              <a 
                href="https://www.instagram.com/nargiz_kafesi?igsh=dHM3eng5aTgxZHQz" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-block text-gold hover:text-gold-light transition-colors text-sm font-medium"
              >
                @nargiz_kafesi →
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-20 text-center text-gray-500 text-sm relative z-10">
        <p>© 2024 Наргиз. {t.footer}.</p>
        <button 
          onClick={() => setShowAdmin(true)}
          className="mt-12 text-gray-800 hover:text-gray-600 transition-colors text-[10px] uppercase tracking-[0.2em] font-medium"
        >
          Админ панель
        </button>
      </footer>
      </div>

      {/* About Modal */}
      <AnimatePresence>
        {isAboutModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAboutModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-dark-card border border-gold/30 p-6 rounded-3xl max-w-lg w-full shadow-2xl h-[85vh] flex flex-col"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-4 shrink-0">
                <h2 className="font-serif text-2xl text-gold uppercase tracking-widest">{t.aboutTitle}</h2>
                <button onClick={() => setIsAboutModalOpen(false)} className="p-2 hover:bg-white/5 rounded-full text-white/50">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto pr-2 space-y-8 py-4 custom-scrollbar">
                {/* Photo 1 & Experience */}
                <div className="space-y-4">
                  <div className="relative h-56 rounded-2xl overflow-hidden border border-white/10 shadow-lg">
                    <img 
                      src="https://ibb.co/gQh2T6H"
                      alt="Experience"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4">
                      <span className="text-gold text-xs uppercase tracking-[0.2em] font-bold">Наш опыт</span>
                    </div>
                  </div>
                  <p className="text-gray-300 leading-relaxed text-[15px] font-light italic px-1">
                    "{t.aboutDesc}"
                  </p>
                </div>

                {/* Achievements */}
                <div className="space-y-4">
                  <h4 className="text-gold text-xs uppercase tracking-[0.2em] font-bold border-l-2 border-gold pl-3">Наши достижения</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white/[0.03] p-4 rounded-2xl border border-white/5 text-center transition-colors hover:bg-white/[0.06]">
                      <span className="text-gold text-2xl font-serif block mb-1">12+</span>
                      <span className="text-gray-500 text-[9px] uppercase tracking-wider leading-tight block">Лет безупречной работы</span>
                    </div>
                    <div className="bg-white/[0.03] p-4 rounded-2xl border border-white/5 text-center transition-colors hover:bg-white/[0.06]">
                      <span className="text-gold text-2xl font-serif block mb-1">50к+</span>
                      <span className="text-gray-500 text-[9px] uppercase tracking-wider leading-tight block">Счастливых гостей</span>
                    </div>
                    <div className="bg-white/[0.03] p-4 rounded-2xl border border-white/5 text-center transition-colors hover:bg-white/[0.06]">
                      <span className="text-gold text-2xl font-serif block mb-1">100+</span>
                      <span className="text-gray-500 text-[9px] uppercase tracking-wider leading-tight block">Блюд в нашем меню</span>
                    </div>
                    <div className="bg-white/[0.03] p-4 rounded-2xl border border-white/5 text-center transition-colors hover:bg-white/[0.06]">
                      <span className="text-gold text-2xl font-serif block mb-1">№1</span>
                      <span className="text-gray-500 text-[9px] uppercase tracking-wider leading-tight block">В сердцах жителей Узгена</span>
                    </div>
                  </div>
                </div>

                {/* Photo 2 & "We" */}
                <div className="space-y-4">
                  <div className="relative h-56 rounded-2xl overflow-hidden border border-white/10 shadow-lg">
                    <img 
                      src="https://ibb.co/mrQRhF6G"
                      alt="Our Team"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4">
                      <h4 className="text-gold text-lg uppercase tracking-widest font-black">МЫ</h4>
                    </div>
                  </div>
                  <p className="text-gray-400 text-sm leading-relaxed px-1">
                    Наргиз — это больше, чем просто кафе. Это большая семья, которая каждый день трудится для того, чтобы вы чувствовали себя как дома. Мы ценим традиции Узгена и вкладываем душу в каждое блюдо.
                  </p>
                </div>
              </div>

              <div className="pt-6 shrink-0">
                <button 
                  onClick={() => setIsAboutModalOpen(false)}
                  className="w-full py-4 bg-gold text-dark font-black uppercase tracking-widest rounded-2xl hover:bg-gold-light transition-all active:scale-[0.98] shadow-lg shadow-gold/20 text-sm"
                >
                  Закрыть
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cart Sidebar */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-full max-w-sm bg-dark-card z-50 flex flex-col shadow-2xl border-l border-white/5"
            >
              <div className="p-4 border-b border-white/5 flex items-center justify-between">
                <h2 className="font-serif text-xl text-gold flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5" />
                  {t.cartTitle}
                </h2>
                <button onClick={() => setIsCartOpen(false)} className="p-1.5 hover:bg-white/5 rounded-full text-white/50">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-white/20 space-y-4">
                    <UtensilsCrossed className="w-12 h-12 opacity-20" />
                    <p>{t.emptyCart}</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.cartId} className="flex items-center gap-4">
                      <img 
                        src={item.image} 
                        alt={item.name} 
                        className="w-14 h-14 object-cover rounded-lg shadow-sm"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1">
                        <div className="flex flex-col">
                          <h4 className="font-bold text-sm leading-tight text-white">{item.name}</h4>
                          {item.selectedPortion && (
                            <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold mt-0.5">
                              {item.selectedPortion}
                            </span>
                          )}
                        </div>
                        <p className="text-gold text-xs mt-1">{item.price} сом</p>
                        <div className="flex items-center gap-3 mt-2">
                          <button 
                            onClick={() => removeFromCart(item.cartId)}
                            className="p-1.5 bg-white/5 rounded-lg hover:bg-white/10 transition-colors text-white/70"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-sm font-bold text-white min-w-[20px] text-center">{item.quantity}</span>
                          <button 
                            onClick={() => addToCart(item, item.selectedPortion ? { label: item.selectedPortion, price: item.price } : undefined)}
                            className="p-1.5 bg-white/5 rounded-lg hover:bg-white/10 transition-colors text-white/70"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gold">{item.price * item.quantity} сом</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 border-t border-white/5 bg-black/20 space-y-3">
                {/* Person Count Selector */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-white/40">
                      <UtensilsCrossed className="w-3.5 h-3.5" />
                      <span className="text-xs font-medium">Количество человек</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => setPersonCount(Math.max(1, personCount - 1))}
                        className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors text-white"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-black text-white text-base w-4 text-center">{personCount}</span>
                      <button 
                        onClick={() => setPersonCount(personCount + 1)}
                        className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors text-white"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[9px] text-white/30 uppercase tracking-widest text-center font-bold">
                    Сервис: 10 сом с человека (только в кафе)
                  </p>
                </div>

                <div className="space-y-1.5 mb-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/40">Сумма заказа:</span>
                    <span className="text-white font-bold">{subtotal} сом</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/40">Сервис (только в кафе):</span>
                    <span className="text-white font-bold">+{checkoutMode === 'delivery' ? 0 : serviceCharge} сом</span>
                  </div>
                  <div className="flex justify-between items-center pt-1.5 border-t border-white/5">
                    <span className="text-white font-black text-sm">{t.total}:</span>
                    <span className="text-xl font-serif text-gold font-bold">{subtotal + (checkoutMode === 'delivery' ? 0 : serviceCharge)} сом</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  {checkoutMode === null ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        type="button"
                        onClick={() => setCheckoutMode('delivery')}
                        disabled={cart.length === 0 || isOrdering}
                        className="w-full py-4 bg-gold text-dark rounded-xl hover:bg-gold-light transition-all flex flex-col items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95 shadow-md"
                      >
                        <Truck className="w-6 h-6 text-dark" />
                        <span className="text-xs font-bold uppercase tracking-wider">{t.delivery}</span>
                      </button>

                      <button 
                        type="button"
                        onClick={() => setCheckoutMode('now')}
                        disabled={cart.length === 0 || isOrdering}
                        className="w-full py-4 bg-white/10 text-white border border-white/10 rounded-xl hover:bg-white/20 transition-all flex flex-col items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95"
                      >
                        <Zap className="w-6 h-6 text-gold" />
                        <span className="text-xs font-bold uppercase tracking-wider">{t.orderNow}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between mb-1">
                        <button 
                          onClick={() => setCheckoutMode(null)}
                          className="text-[10px] text-white/30 hover:text-white flex items-center gap-1 transition-colors font-bold"
                        >
                          ← {lang === 'en' ? 'Back' : 'Назад'}
                        </button>
                        <span className="text-[10px] text-gold uppercase tracking-widest font-black">
                          {checkoutMode === 'now' ? t.orderNow : t.delivery}
                        </span>
                      </div>

                      <div className={`grid ${checkoutMode === 'now' ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                        <button 
                          type="button"
                          onClick={() => setIsMbankModalOpen(true)}
                          disabled={cart.length === 0 || isOrdering}
                          className="w-full py-3 bg-white/10 text-white font-bold rounded-lg hover:bg-white/20 transition-colors flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer active:scale-95 text-xs"
                        >
                          <img src="https://mbank.kg/favicon.ico" alt="MBANK" className="w-4 h-4 rounded-sm" />
                          {t.payMbank}
                        </button>

                        {checkoutMode === 'now' && (
                          <button 
                            type="button"
                            onClick={() => handleOrder('cash')}
                            disabled={cart.length === 0 || isOrdering}
                            className="w-full py-3 bg-green-700 text-white rounded-lg hover:bg-green-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95 text-xs font-bold"
                          >
                            <DollarSign className="w-4 h-4" />
                            {t.payCash}
                          </button>
                        )}
                      </div>

                      {checkoutMode === 'delivery' && (
                        <p className="text-[10px] text-gray-500 text-center italic mt-2">
                          * {lang === 'en' ? 'Delivery is paid only via MBANK' : 'Доставка оплачивается только через MBANK'}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Thank You Modal */}
      {/* Error Modal */}
      <AnimatePresence>
        {orderError && (
          <div className="fixed inset-0 z-[100001] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOrderError(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-dark-card border border-red-500/30 p-6 rounded-3xl max-w-sm w-full text-center space-y-4 shadow-2xl"
            >
              <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto">
                <X className="w-6 h-6 text-red-500" />
              </div>
              <h2 className="text-lg font-bold text-white">Ошибка заказа</h2>
              <p className="text-gray-400 text-sm">{orderError}</p>
              <button 
                onClick={() => setOrderError(null)}
                className="w-full py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors font-medium"
              >
                Понятно
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showThankYou && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowThankYou(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-dark-card border border-gold/30 p-8 rounded-3xl max-w-sm w-full text-center space-y-6 shadow-2xl"
            >
              <div className="w-20 h-20 bg-gold/10 rounded-full flex items-center justify-center mx-auto">
                <Check className="w-10 h-10 text-gold" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-serif text-gold">{t.thankYouTitle}</h2>
                <p className="text-gray-400 text-sm leading-relaxed">
                  {t.thankYouDesc}
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => setShowThankYou(false)}
                  className="w-full py-3 bg-gold text-dark font-bold rounded-xl hover:bg-gold-light transition-colors"
                >
                  OK
                </button>
                {currentOrderStatus && (
                  <button 
                    onClick={() => setShowThankYou(false)}
                    className="w-full py-3 bg-white/5 text-white border border-white/10 rounded-xl hover:bg-white/10 transition-colors text-sm font-medium"
                  >
                    {t.trackOrder}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Receipt Modal */}
      <AnimatePresence>
        {showReceipt && (
          <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/95 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white text-dark p-8 rounded-none w-full max-w-md shadow-2xl font-mono receipt-print"
            >
              <div className="text-center border-b-2 border-dashed border-dark/20 pb-4 mb-4">
                <h2 className="text-2xl font-bold uppercase tracking-tighter">Кафе Наргиз</h2>
                <p className="text-xs opacity-60">г. Узген, ул. Манас 160</p>
                <p className="text-xs opacity-60">+996 553 077 077</p>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between text-sm font-bold">
                  <span>{t.receiptTitle}</span>
                  <span>#{Math.floor(Math.random() * 10000)}</span>
                </div>
                
                <div className="border-y border-dashed border-dark/20 py-4 space-y-3">
                  {cart.map((item, idx) => (
                    <div key={idx} className="flex flex-col text-sm">
                      <div className="flex justify-between font-bold">
                        <span>{item.name} x{item.quantity}</span>
                        <span>{item.price * item.quantity}</span>
                      </div>
                      {item.selectedPortion && (
                        <span className="text-[10px] opacity-60 uppercase leading-none mt-0.5">{item.selectedPortion}</span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-1 text-sm">
                  <div className="flex justify-between font-bold text-lg">
                    <span>{t.receiptTotal}</span>
                    <span>{subtotal + ((loadingType === 'delivery' || loadingType === 'whatsapp') ? 0 : personCount * 10)} сом</span>
                  </div>
                  <div className="flex justify-between text-xs opacity-70">
                    <span>Сервисное обслуживание (10с x {personCount})</span>
                    <span>{(loadingType === 'delivery' || loadingType === 'whatsapp') ? 0 : personCount * 10} сом</span>
                  </div>
                  <div className="flex justify-between opacity-70">
                    <span>{t.receiptTable}</span>
                    <span>{tableNumber || "—"}</span>
                  </div>
                  <div className="flex justify-between opacity-70">
                    <span>{t.receiptTime}</span>
                    <span>{new Date().toLocaleTimeString()}</span>
                  </div>
                </div>

                <div className="pt-6 flex flex-col gap-3 no-print">
                  <button 
                    onClick={() => window.print()}
                    className="w-full py-3 bg-dark text-white font-bold rounded-lg flex items-center justify-center gap-2 hover:bg-dark/90 transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                    {t.receiptPrint}
                  </button>
                  <button 
                    onClick={() => {
                      setShowReceipt(false);
                      setShowThankYou(true);
                      setCart([]);
                    }}
                    className="w-full py-3 border-2 border-dark text-dark font-bold rounded-lg hover:bg-dark/5 transition-colors"
                  >
                    {t.receiptConfirm}
                  </button>
                </div>
              </div>

              <div className="mt-8 text-center opacity-40 text-[10px] uppercase tracking-widest">
                Благодарим за визит!
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isMbankModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMbankModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-dark-card border border-gold/30 p-6 rounded-3xl max-w-sm w-full text-center space-y-4 shadow-2xl overflow-y-auto max-h-[90vh] no-scrollbar"
            >
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-lg">
                <img src="https://mbank.kg/favicon.ico" alt="MBANK" className="w-10 h-10" />
              </div>
              
              <h2 className="text-xl font-serif text-gold">{t.mbankModalTitle}</h2>
              
              <p className="text-gray-300 text-xs leading-relaxed">
                {t.mbankInstruction}
              </p>
              
              <div className="space-y-2">
                <div className="bg-white/5 p-3 rounded-xl border border-white/10 flex items-center justify-between group">
                  <div className="text-left">
                    <p className="text-gray-500 text-[9px] uppercase tracking-widest mb-0.5">{t.phoneLabel}</p>
                    <p className="text-gold text-lg font-mono font-bold">+996 553 077 077</p>
                  </div>
                  <button 
                    onClick={() => copyToClipboard('+996553077077', 'phone')}
                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-gold"
                    title={t.mbankCopyNumber}
                  >
                    {copiedField === 'phone' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <div className="bg-white/5 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                  <div className="text-left">
                    <p className="text-gray-500 text-[9px] uppercase tracking-widest mb-0.5">{t.total}</p>
                    <p className="text-white text-lg font-mono font-bold">{total} сом</p>
                  </div>
                  <button 
                    onClick={() => copyToClipboard(total.toString(), 'amount')}
                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-gold"
                    title={t.mbankCopyAmount}
                  >
                    {copiedField === 'amount' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <a 
                  href="https://mbank.kg/app" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-full py-2.5 bg-white/5 text-white border border-white/10 rounded-xl hover:bg-white/10 transition-colors flex items-center justify-center gap-2 text-xs font-medium"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t.mbankOpenApp}
                </a>
              </div>
              
              <div className="bg-gold/10 p-2.5 rounded-xl border border-gold/20">
                <p className="text-[10px] text-gold font-medium leading-tight">
                  ℹ️ {t.mbankReceiptNote}
                </p>
              </div>

              <button 
                onClick={() => {
                  handleOrder(checkoutMode === 'delivery' ? 'delivery' : 'now', true);
                }}
                className="w-full py-3.5 bg-gold text-dark font-bold rounded-xl hover:bg-gold-light transition-colors flex items-center justify-center gap-2 shadow-lg shadow-gold/20 text-sm"
              >
                <Send className="w-4 h-4" />
                {t.mbankConfirm}
              </button>
              
              <button 
                onClick={() => setIsMbankModalOpen(false)}
                className="text-gray-500 hover:text-white transition-colors text-xs pt-1"
              >
                {lang === 'en' ? 'Cancel' : 'Отмена'}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ChatBot */}
      <ChatBot lang={lang} />

      {currentOrderStatus && cart.length === 0 && <OrderStatusTracker status={currentOrderStatus} />}

      <AnimatePresence>
        {showAdmin && (
          <AdminPanel 
            onClose={() => setShowAdmin(false)} 
            allMenuItems={allMenuItems.map(item => ({
              ...item,
              stock: stockState[item.id] !== undefined ? stockState[item.id] : item.stock
            }))}
            onDeleteItem={deleteItem}
            onAddItem={addItem}
            onUpdateStock={updateStock}
            handleFirestoreError={handleFirestoreError}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
