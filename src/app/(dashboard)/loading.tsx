// src/app/(dashboard)/loading.tsx
// Skeleton loading state for dashboard

import { SkeletonCard, SkeletonTable } from '@/components/ui/skeleton';

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      {/* Header skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <div className="h-4 w-48 bg-slate-200 rounded animate-pulse" />
      </div>

      {/* KPI Cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>

      {/* Content area skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Recent invoices - takes 3/5 */}
        <div className="lg:col-span-3">
          <SkeletonTable rows={5} columns={4} />
        </div>
        
        {/* Recent clients - takes 2/5 */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="p-4 border-b border-slate-200">
              <div className="h-6 w-40 bg-slate-200 rounded animate-pulse" />
            </div>
            <div className="p-4 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-slate-200 animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
                    <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick actions skeleton */}
      <div className="flex flex-wrap gap-3">
        <div className="h-10 w-32 bg-slate-200 rounded-lg animate-pulse" />
        <div className="h-10 w-32 bg-slate-200 rounded-lg animate-pulse" />
        <div className="h-10 w-32 bg-slate-200 rounded-lg animate-pulse" />
      </div>
    </div>
  );
}
