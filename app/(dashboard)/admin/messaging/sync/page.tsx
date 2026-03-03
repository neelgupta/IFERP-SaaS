import { SyncStatusDashboard } from "@/components/admin/sync-status-dashboard"

export default function SyncPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Data Sync</h2>
          <p className="text-gray-500">Monitor and manage contact synchronization from external sources</p>
        </div>
      </div>

      <SyncStatusDashboard />
    </div>
  )
}
