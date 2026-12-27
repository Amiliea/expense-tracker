import { Zap } from 'lucide-react'
import type { Template } from '../lib/templates'
import { rub } from '../lib/format'

type Props = {
  templates: Template[]
  onPick: (template: Template) => void
}

export function TemplateChips({ templates, onPick }: Props) {
  if (templates.length === 0) return null
  return (
    <div className="tpl-block">
      <div className="tpl-title">
        <Zap size={16} /> Быстрый ввод
      </div>
      <div className="chips-row">
        {templates.map((t) => (
          <button key={t.key} type="button" className="chip-btn" onClick={() => onPick(t)}>
            <i className={`tpl-dot ${t.type}`} />
            {t.title} · {rub(t.amount)}
          </button>
        ))}
      </div>
    </div>
  )
}