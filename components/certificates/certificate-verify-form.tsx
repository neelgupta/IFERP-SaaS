"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search } from "lucide-react"

export function CertificateVerifyForm({ initialCode }: { initialCode?: string }) {
  const router = useRouter()
  const [code, setCode] = useState(initialCode || "")

  const handleVerify = () => {
    if (code.trim()) {
      router.push(`/verify?code=${encodeURIComponent(code.trim())}`)
    }
  }

  return (
    <div className="flex gap-2">
      <Input
        placeholder="e.g., ABCD-1234-EFGH"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        onKeyDown={(e) => e.key === "Enter" && handleVerify()}
        className="font-mono"
      />
      <Button onClick={handleVerify}>
        <Search className="h-4 w-4 mr-2" />
        Verify
      </Button>
    </div>
  )
}
