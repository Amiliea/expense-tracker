import { NavLink, Outlet } from 'react-router'
import { LogOut, Plus, Receipt, Tags, TrendingUp, Wallet } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { ThemeToggle } from '../components/ThemeToggle'
import {BarChart3} from "lucide-react";

type AppLayoutProps = {
  userEmail?: string
}

export function AppLayout({ userEmail }: AppLayoutProps) {
  return (
    <div className="app">
      <header>
        <p className="app-title">
          <span className="logo"><Wallet size={20} /></span>
          <span className="brand">Expense Tracker</span>
        </p>
        <nav aria-label="Основная навигация">
          <NavLink to="/transactions" end>
            <Receipt size={18} /><span className="nav-label">Операции</span>
          </NavLink>
          <NavLink to="/transactions/new">
            <Plus size={18} /><span className="nav-label">Создать</span>
          </NavLink>
          <NavLink to="/categories">
            <Tags size={18} /><span className="nav-label">Категории</span>
          </NavLink>
          <NavLink to="/summary">
            <TrendingUp size={18} /><span className="nav-label">Сводка</span>
          </NavLink>
          <div className="user-info">
            <span className="user-email">{userEmail}</span>
            <ThemeToggle />
            <NavLink to="/analytics"><BarChart3 size={18} /> Аналитика</NavLink>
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
    </div>
  )
}