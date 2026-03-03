import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

// Check if Supabase is configured
export function isSupabaseConfigured(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

export async function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    const mockResult = { data: null, error: { code: "NOT_CONFIGURED" } }
    const mockArrayResult = { data: [], error: null }

    // Create a chainable mock that supports all common patterns
    const createChainable = (isArray = false) => {
      const chainable: any = {
        eq: () => createChainable(isArray),
        neq: () => createChainable(isArray),
        gt: () => createChainable(isArray),
        gte: () => createChainable(isArray),
        lt: () => createChainable(isArray),
        lte: () => createChainable(isArray),
        like: () => createChainable(isArray),
        ilike: () => createChainable(isArray),
        is: () => createChainable(isArray),
        in: () => createChainable(isArray),
        contains: () => createChainable(isArray),
        containedBy: () => createChainable(isArray),
        range: () => createChainable(isArray),
        order: () => createChainable(isArray),
        limit: () => createChainable(isArray),
        offset: () => createChainable(isArray),
        single: async () => mockResult,
        maybeSingle: async () => mockResult,
        then: (resolve: any) => resolve(isArray ? mockArrayResult : mockResult),
      }
      return chainable
    }

    return {
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
        getSession: async () => ({ data: { session: null }, error: null }),
      },
      from: () => ({
        select: () => createChainable(true),
        insert: () => ({
          select: () => createChainable(false),
        }),
        update: () => createChainable(false),
        delete: () => createChainable(false),
        upsert: () => createChainable(false),
      }),
    } as any
  }

  const cookieStore = await cookies()

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing
          // user sessions.
        }
      },
    },
  })
}
