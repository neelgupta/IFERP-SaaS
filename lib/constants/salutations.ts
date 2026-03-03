// Salutation options for author profiles

export const SALUTATIONS = [
  { value: "Mr.", label: "Mr." },
  { value: "Mrs.", label: "Mrs." },
  { value: "Ms.", label: "Ms." },
  { value: "Dr.", label: "Dr." },
  { value: "Prof.", label: "Prof." },
] as const

export type Salutation = (typeof SALUTATIONS)[number]["value"]

export function getSalutationLabel(value: string): string {
  return SALUTATIONS.find((s) => s.value === value)?.label || value
}

export function isValidSalutation(value: string): boolean {
  return SALUTATIONS.some((s) => s.value === value)
}
