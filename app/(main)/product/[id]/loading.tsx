export default function ProductLoading() {
  return (
    <div className="container max-w-7xl mx-auto px-4 py-6 md:px-6 md:py-12 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 xl:gap-16">
        {/* Gallery Skeleton */}
        <div className="space-y-4">
          <div className="aspect-square w-full rounded-xl bg-muted" />
          <div className="flex gap-3 justify-center">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-16 h-16 md:w-20 md:h-20 rounded-md bg-muted" />
            ))}
          </div>
        </div>

        {/* Info Skeleton */}
        <div className="space-y-5">
          <div className="h-4 w-24 rounded bg-muted" />
          <div className="h-8 w-3/4 rounded bg-muted" />
          <div className="h-8 w-32 rounded bg-muted" />
          <div className="h-px w-full bg-muted" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-9 w-9 rounded-full bg-muted" />
            ))}
          </div>
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 w-14 rounded-md bg-muted" />
            ))}
          </div>
          <div className="h-12 w-full rounded-md bg-muted" />
          <div className="h-12 w-full rounded-md bg-muted" />
        </div>
      </div>
    </div>
  );
}
