export type Contact = {
  id: number
  name: string
  email: string | null
  company: string | null
  phone: string | null
}

export type ContactInput = {
  name: string
  email: string
  company: string
  phone: string
}

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 422) {
    const body = await res.json()
    const fieldErrors: Record<string, string> = {}
    for (const e of body.detail) fieldErrors[e.loc[e.loc.length - 1]] = e.msg
    throw new ApiError(422, 'Validation failed', fieldErrors)
  }
  if (!res.ok) {
    const body = await res.json()
    throw new ApiError(res.status, body.detail)
  }
  return res.json()
}

function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_URL
  if (!base) throw new Error('VITE_API_URL is not set')
  return `${base}${path}`
}

function toBody(input: ContactInput): string {
  return JSON.stringify({
    name: input.name,
    email: input.email || null,
    company: input.company || null,
    phone: input.phone || null,
  })
}

export async function createContact(input: ContactInput): Promise<Contact> {
  const res = await fetch(apiUrl('/api/contacts'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: toBody(input),
  })
  return parse(res)
}

export async function updateContact(id: number, input: ContactInput): Promise<Contact> {
  const res = await fetch(apiUrl(`/api/contacts/${id}`), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: toBody(input),
  })
  return parse(res)
}

export async function listContacts(): Promise<Contact[]> {
  const res = await fetch(apiUrl('/api/contacts'))
  return parse(res)
}
