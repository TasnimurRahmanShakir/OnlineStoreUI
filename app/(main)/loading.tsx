export default function MainLoading() {
  return (
    <div className="container mx-auto px-4 py-8 space-y-10 animate-pulse">
      {/* Hero Skeleton */}
      <div className="h-64 sm:h-80 w-full rounded-xl bg-muted" />

      {/* Category Strip Skeleton */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 rounded-lg bg-muted" />
        ))}
      </div>

      {/* Product Grid Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-square w-full rounded-lg bg-muted" />
            <div className="h-4 w-3/4 rounded bg-muted" />
            <div className="h-4 w-1/2 rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
