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

function hash(text: string): number {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}

export function categoryColor(category?: Pick<Category, 'id' | 'color'>): string {
  if (!category) return '#94a3b8'
  return category.color ?? CATEGORY_COLORS[hash(category.id) % CATEGORY_COLORS.length]
}

export function categoryIcon(category?: Pick<Category, 'icon'>): LucideIcon {
  return (category?.icon && CATEGORY_ICONS[category.icon]?.Icon) || Tag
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