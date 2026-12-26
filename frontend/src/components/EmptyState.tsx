import type { ReactNode } from 'react'

export function EmptyState(props: {
  icon: ReactNode
  title: string
  hint: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{props.icon}</div>
      <h3>{props.title}</h3>
      <p>{props.hint}</p>
      {props.action}
    </div>
  )
}