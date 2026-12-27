import { Check } from 'lucide-react'
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../lib/categoryStyle'

type Props = {
  color: string
  icon: string
  onColor: (color: string) => void
  onIcon: (icon: string) => void
  disabled?: boolean
}

export function CategoryPicker({ color, icon, onColor, onIcon, disabled }: Props) {
  return (
    <div className="cat-picker">
      <div className="swatches" role="group" aria-label="Цвет">
        {CATEGORY_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className="swatch"
            style={{ background: c }}
            aria-label={`Цвет ${c}`}
            aria-pressed={color === c}
            disabled={disabled}
            onClick={() => onColor(c)}
          >
            {color === c && <Check size={16} />}
          </button>
        ))}
      </div>

      <div className="icon-grid" role="group" aria-label="Иконка">
        {Object.entries(CATEGORY_ICONS).map(([key, { label, Icon }]) => (
          <button
            key={key}
            type="button"
            className={`icon-choice ${icon === key ? 'selected' : ''}`}
            style={icon === key ? { color, borderColor: color } : undefined}
            aria-label={label}
            title={label}
            aria-pressed={icon === key}
            disabled={disabled}
            onClick={() => onIcon(key)}
          >
            <Icon size={20} />
          </button>
        ))}
      </div>
    </div>
  )
}