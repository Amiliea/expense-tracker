import {
  Baby, Banknote, Briefcase, Bus, Car, Coffee, Dumbbell, Film, Gamepad2, Gift,
  GraduationCap, HeartPulse, Home, Music, PawPrint, PiggyBank, Plane, Receipt,
  Shirt, ShoppingCart, Smartphone, Tag, Utensils, Wrench,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Category } from '../types/category'

export const CATEGORY_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#f59e0b',
  '#84cc16', '#10b981', '#14b8a6', '#06b6d4', '#3b82f6', '#64748b',
]

export const CATEGORY_ICONS: Record<string, { label: string; Icon: LucideIcon }> = {
  tag: { label: 'Метка', Icon: Tag },
  food: { label: 'Еда', Icon: Utensils },
  coffee: { label: 'Кофе', Icon: Coffee },
  shop: { label: 'Покупки', Icon: ShoppingCart },
  car: { label: 'Авто', Icon: Car },
  bus: { label: 'Транспорт', Icon: Bus },
  home: { label: 'Дом', Icon: Home },
  health: { label: 'Здоровье', Icon: HeartPulse },
  gift: { label: 'Подарки', Icon: Gift },
  travel: { label: 'Поездки', Icon: Plane },
  games: { label: 'Игры', Icon: Gamepad2 },
  clothes: { label: 'Одежда', Icon: Shirt },
  study: { label: 'Учёба', Icon: GraduationCap },
  phone: { label: 'Связь', Icon: Smartphone },
  pets: { label: 'Питомцы', Icon: PawPrint },
  sport: { label: 'Спорт', Icon: Dumbbell },
  work: { label: 'Работа', Icon: Briefcase },
  salary: { label: 'Доход', Icon: Banknote },
  savings: { label: 'Накопления', Icon: PiggyBank },
  bills: { label: 'Счета', Icon: Receipt },
  music: { label: 'Музыка', Icon: Music },
  movies: { label: 'Кино', Icon: Film },
  kids: { label: 'Дети', Icon: Baby },
  repair: { label: 'Ремонт', Icon: Wrench },
}

export const DEFAULT_ICON = 'tag'

const ICON_COLORS: Record<string, string> = {
  food: '#f97316', coffee: '#b45309', shop: '#ec4899', car: '#3b82f6',
  bus: '#06b6d4', home: '#8b5cf6', health: '#f43f5e', gift: '#d946ef',
  travel: '#0ea5e9', games: '#8b5cf6', clothes: '#d946ef', study: '#6366f1',
  phone: '#14b8a6', pets: '#f59e0b', sport: '#10b981', work: '#64748b',
  salary: '#10b981', savings: '#84cc16', bills: '#f97316', music: '#a855f7',
  movies: '#ef4444', kids: '#fb7185', repair: '#78716c',
}

const GUESS: [string, string[]][] = [
  ['salary', ['зарплат', 'подработ', 'доход', 'премия', 'стипенд', 'аванс']],
  ['savings', ['накоплен', 'сбережен', 'копилк']],
  ['coffee', ['кофе', 'кафе']],
  ['food', ['еда', 'продукт', 'ресторан', 'обед', 'питани']],
  ['shop', ['покупк', 'магазин', 'маркет', 'шопинг']],
  ['car', ['авто', 'бензин', 'машин', 'парковк']],
  ['bus', ['транспорт', 'такси', 'проезд', 'метро']],
  ['home', ['дом', 'жиль', 'аренд', 'квартир', 'коммунал']],
  ['health', ['здоров', 'аптек', 'врач', 'медиц', 'лекарств']],
  ['gift', ['подар']],
  ['travel', ['путешеств', 'поездк', 'отпуск', 'отель', 'билет']],
  ['games', ['игр', 'развлеч']],
  ['clothes', ['одежд', 'обув']],
  ['study', ['учёб', 'учеб', 'образован', 'курс', 'книг']],
  ['phone', ['связь', 'интернет', 'телефон', 'мобил']],
  ['pets', ['питом', 'животн', 'кошк', 'собак']],
  ['sport', ['спорт', 'фитнес', 'трениров']],
  ['work', ['работ', 'бизнес']],
  ['bills', ['счет', 'счёт', 'налог', 'платеж', 'платёж']],
  ['music', ['музык']],
  ['movies', ['кино', 'фильм']],
  ['kids', ['дет', 'ребен', 'ребён']],
  ['repair', ['ремонт']],
]

export function guessIconKey(name: string): string {
  const n = name.toLowerCase()
  for (const [key, words] of GUESS) {
    if (words.some((w) => n.includes(w))) return key
  }
  return DEFAULT_ICON
}

function hash(text: string): number {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}

type StyleSource = Pick<Category, 'id' | 'name' | 'color' | 'icon'>

export function categoryIconKey(category?: Pick<Category, 'name' | 'icon'>): string {
  if (!category) return DEFAULT_ICON
  if (category.icon && CATEGORY_ICONS[category.icon]) return category.icon
  return guessIconKey(category.name)
}

export function categoryColor(category?: StyleSource): string {
  if (!category) return '#94a3b8'
  if (category.color) return category.color
  const byIcon = ICON_COLORS[categoryIconKey(category)]
  return byIcon ?? CATEGORY_COLORS[hash(category.id) % CATEGORY_COLORS.length]
}

export function categoryIcon(category?: Pick<Category, 'name' | 'icon'>): LucideIcon {
  return CATEGORY_ICONS[categoryIconKey(category)].Icon
}

export function CategoryBadge({ category, size = 36 }: { category?: Category; size?: number }) {
  const color = categoryColor(category)
  const Icon = categoryIcon(category)
  return (
    <div
      className="cat-badge"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        color,
        background: `color-mix(in srgb, ${color} 18%, transparent)`,
      }}
    >
      <Icon size={Math.round(size * 0.55)} />
    </div>
  )
}