import { CreateOrganizationForm } from "@/components/super-admin/create-organization-form"

export default function CreateOrganizationPage() {
  return (
    <div className="container max-w-4xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Create New Organization</h1>
        <p className="text-muted-foreground mt-2">
          Set up a new organization with custom modules, subscription plan, and admin account.
        </p>
      </div>

      <CreateOrganizationForm />
    </div>
  )
}
