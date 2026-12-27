import { Link } from 'react-router'
import { ChevronRight, Landmark, Repeat, Tags, TrendingUp } from 'lucide-react'

const items = [
  { to: '/accounts', icon: Landmark, title: 'Счета', hint: 'Наличные, карты, балансы' },
  { to: '/recurring', icon: Repeat, title: 'Повторяющиеся', hint: 'Аренда, подписки, зарплата' },
  { to: '/categories', icon: Tags, title: 'Категории', hint: 'Цвета, иконки, свои категории' },
  { to: '/summary', icon: TrendingUp, title: 'Сводка', hint: 'Итоги с сервера (Node API)' },
]

export function MorePage() {
  return (
    <section>
      <h1>Ещё</h1>
      <ul className="more-list">
        {items.map(({ to, icon: Icon, title, hint }) => (
          <li key={to}>
            <Link to={to} className="more-link">
              <div className="more-icon"><Icon size={22} /></div>
              <div className="more-text">
                <div className="more-title">{title}</div>
                <div className="more-hint">{hint}</div>
              </div>
              <ChevronRight size={20} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}