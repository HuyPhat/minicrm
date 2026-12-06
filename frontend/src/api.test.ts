import { afterEach, expect, test, vi } from 'vitest'
import { ApiError, createContact, listContacts, updateContact } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

test('listContacts GETs /api/contacts and returns the array', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const contacts = [
    { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical Engines', phone: '555-0100' },
  ]
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(contacts), { status: 200 }))
  vi.stubGlobal('fetch', fetchMock)

  expect(await listContacts()).toEqual(contacts)
  expect(fetchMock).toHaveBeenCalledWith('http://localhost:8000/api/contacts')
})

test('createContact POSTs JSON, sends blank optional fields as null, returns the created contact', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const created = { id: 2, name: 'Ada Lovelace', email: 'ada@example.com', company: null, phone: null }
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(created), { status: 201 }))
  vi.stubGlobal('fetch', fetchMock)

  const result = await createContact({ name: 'Ada Lovelace', email: 'ada@example.com', company: '', phone: '' })

  expect(result).toEqual(created)
  expect(fetchMock).toHaveBeenCalledWith(
    'http://localhost:8000/api/contacts',
    expect.objectContaining({ method: 'POST', headers: { 'Content-Type': 'application/json' } }),
  )
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    company: null,
    phone: null,
  })
})

test('updateContact PUTs the full contact to /api/contacts/{id} and returns the updated contact', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const updated = { id: 2, name: 'Ada King', email: 'ada.king@example.com', company: 'Analytical Engines', phone: '555-0199' }
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(updated), { status: 200 }))
  vi.stubGlobal('fetch', fetchMock)

  const result = await updateContact(2, {
    name: 'Ada King',
    email: 'ada.king@example.com',
    company: 'Analytical Engines',
    phone: '555-0199',
  })

  expect(result).toEqual(updated)
  expect(fetchMock).toHaveBeenCalledWith(
    'http://localhost:8000/api/contacts/2',
    expect.objectContaining({ method: 'PUT', headers: { 'Content-Type': 'application/json' } }),
  )
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    name: 'Ada King',
    email: 'ada.king@example.com',
    company: 'Analytical Engines',
    phone: '555-0199',
  })
})

test('a 422 response rejects with an ApiError that maps each field to its message', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const body = {
    detail: [
      {
        type: 'string_too_short',
        loc: ['body', 'name'],
        msg: 'String should have at least 1 character',
        ctx: { min_length: 1 },
      },
    ],
  }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 422 })))

  const promise = createContact({ name: '   ', email: '', company: '', phone: '' })

  await expect(promise).rejects.toMatchObject({
    status: 422,
    fieldErrors: { name: 'String should have at least 1 character' },
  })
  await expect(promise).rejects.toBeInstanceOf(ApiError)
})

test('a 404 response rejects with an ApiError whose message is the detail from the server', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const body = { detail: 'Contact not found' }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 404 })))

  const promise = updateContact(999, { name: 'Ada Lovelace', email: '', company: '', phone: '' })

  await expect(promise).rejects.toMatchObject({ status: 404, message: 'Contact not found' })
  await expect(promise).rejects.toBeInstanceOf(ApiError)
})

test('a missing VITE_API_URL throws a clear error and never calls fetch', async () => {
  vi.stubEnv('VITE_API_URL', undefined)
  const fetchMock = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }))
  vi.stubGlobal('fetch', fetchMock)

  await expect(listContacts()).rejects.toThrow('VITE_API_URL is not set')
  expect(fetchMock).not.toHaveBeenCalled()
})
