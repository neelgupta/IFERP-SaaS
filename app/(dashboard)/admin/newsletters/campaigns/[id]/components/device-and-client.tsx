"use client"

import {
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface DeviceStats {
  type: string
  opens: number
  percentage: number
}

interface ClientStats {
  name: string
  opens: number
  percentage: number
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"]

export function DeviceAndClient({ devices, clients }: { devices: DeviceStats[]; clients: ClientStats[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Device & Client Performance</CardTitle>
        <CardDescription>Where subscribers opened your email</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="device">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="device">Devices</TabsTrigger>
            <TabsTrigger value="client">Email Clients</TabsTrigger>
          </TabsList>

          <TabsContent value="device" className="space-y-4">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={devices} dataKey="opens" nameKey="type" cx="50%" cy="50%" outerRadius={80} label>
                  {devices.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-1 gap-2">
              {devices.map((device, idx) => (
                <div key={idx} className="flex justify-between items-center p-2 border rounded">
                  <span className="text-sm">{device.type}</span>
                  <span className="text-sm font-medium">{device.percentage.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="client" className="space-y-4">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={clients}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="opens" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-1 gap-2">
              {clients.map((client, idx) => (
                <div key={idx} className="flex justify-between items-center p-2 border rounded">
                  <span className="text-sm">{client.name}</span>
                  <span className="text-sm font-medium">{client.percentage.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
