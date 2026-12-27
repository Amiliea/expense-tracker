import { NavLink, Outlet, useLocation } from 'react-router'
import {
  BarChart3, Ellipsis, Landmark, LogOut, Plus, Receipt, Tags, Target, TrendingUp, Wallet, Repeat
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { ThemeToggle } from '../components/ThemeToggle'

type AppLayoutProps = {
  userEmail?: string
}

export function AppLayout({ userEmail }: AppLayoutProps) {
  const { pathname } = useLocation()
  const moreActive =
    pathname.startsWith('/categories') ||
    pathname.startsWith('/summary') ||
    pathname.startsWith('/accounts') ||
    pathname.startsWith('/recurring')

  return (
    <div className="app">
      <header>
        <p className="app-title">
          <span className="logo"><Wallet size={20} /></span>
          <span className="brand">Expense Tracker</span>
        </p>

        <nav aria-label="Основная навигация">
          <NavLink className="nav-link" to="/transactions" end>
            <Receipt size={18} /><span className="nav-label">Операции</span>
          </NavLink>
          <NavLink className="nav-link" to="/transactions/new">
            <Plus size={18} /><span className="nav-label">Создать</span>
          </NavLink>
          <NavLink className="nav-link" to="/analytics">
            <BarChart3 size={18} /><span className="nav-label">Аналитика</span>
          </NavLink>
          <NavLink className="nav-link" to="/goals">
            <Target size={18} /><span className="nav-label">Цели</span>
          </NavLink>
          <NavLink className="nav-link" to="/accounts">
            <Landmark size={18} /><span className="nav-label">Счета</span>
          </NavLink>
          <NavLink className="nav-link" to="/recurring">
  <Repeat size={18} /><span className="nav-label">Повторы</span>
</NavLink>
          <NavLink className="nav-link" to="/categories">
            <Tags size={18} /><span className="nav-label">Категории</span>
          </NavLink>
          <NavLink className="nav-link" to="/summary">
            <TrendingUp size={18} /><span className="nav-label">Сводка</span>
          </NavLink>

          <div className="user-info">
            <span className="user-email">{userEmail}</span>
            <ThemeToggle />
            <button
              type="button"
              className="icon-btn"
              onClick={() => supabase.auth.signOut()}
              aria-label="Выйти"
              title="Выйти"
            >
              <LogOut size={18} />
            </button>
          </div>
        </nav>

        <div className="app-notice">
          ✅ Данные сохраняются в Supabase. Изменения не пропадут после обновления страницы.
        </div>
      </header>

      <main>
        <Outlet />
      </main>


      <nav className="bottom-nav" aria-label="Нижняя навигация">
        <NavLink to="/transactions" end>
          <Receipt size={22} />
          <span>Операции</span>
        </NavLink>
        <NavLink to="/analytics">
          <BarChart3 size={22} />
          <span>Аналитика</span>
        </NavLink>
        <NavLink to="/transactions/new" className="fab">
          <span className="fab-icon"><Plus size={26} /></span>
          <span>Добавить</span>
        </NavLink>
        <NavLink to="/goals">
          <Target size={22} />
          <span>Цели</span>
        </NavLink>
        <NavLink to="/more" className={({ isActive }) => (isActive || moreActive ? 'active' : '')}>
          <Ellipsis size={22} />
          <span>Ещё</span>
        </NavLink>
      </nav>
    </div>
  )
}