export function Skeleton(props: { height?: number; width?: string; radius?: number }) {
  return (
    <div
      className="skeleton"
      style={{
        height: props.height ?? 16,
        width: props.width ?? '100%',
        borderRadius: props.radius ?? 10,
      }}
    />
  )
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Загрузка">
      {Array.from({ length: rows }, (_, i) => (
        <div className="skeleton-row" key={i}>
          <Skeleton height={44} width="44px" radius={14} />
          <div className="skeleton-col">
            <Skeleton height={14} width="55%" />
            <Skeleton height={12} width="30%" />
          </div>
          <Skeleton height={18} width="72px" />
        </div>
      ))}
    </div>
  )
}

export function AnalyticsSkeleton() {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Загрузка">
      <div className="stat-grid">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={92} radius={18} />
        ))}
      </div>
      <Skeleton height={260} radius={20} />
    </div>
  )
}