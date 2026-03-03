import { Skeleton } from "@/components/ui/skeleton"

export default function SentLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-5 w-48 mt-2" />
      </div>
      <Skeleton className="h-10 w-full" />
      <div className="rounded-lg border bg-card divide-y">
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-4 space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
