import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { Contacts } from './Contacts'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

test('lists the contacts returned by the API', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const contacts = [
    { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical Engines', phone: '555-0100' },
    { id: 2, name: 'Grace Hopper', email: 'grace@example.com', company: 'US Navy', phone: '555-0101' },
  ]
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(contacts), { status: 200 })))

  render(<Contacts />)

  for (const c of contacts) {
    expect(await screen.findByText(c.name)).toBeTruthy()
    expect(screen.getByText(c.email)).toBeTruthy()
    expect(screen.getByText(c.company)).toBeTruthy()
    expect(screen.getByText(c.phone)).toBeTruthy()
  }
})

test('shows "Could not reach the API" when fetch rejects', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

  render(<Contacts />)

  expect((await screen.findByRole('alert')).textContent).toBe('Could not reach the API')
})

test('adding a contact POSTs it and shows it in the list', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const created = { id: 3, name: 'Alan Turing', email: 'alan@example.com', company: 'Bletchley Park', phone: '555-0102' }
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(new Response('[]', { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(created), { status: 201 }))
  vi.stubGlobal('fetch', fetchMock)
  const user = userEvent.setup()
  render(<Contacts />)

  await user.type(await screen.findByRole('textbox', { name: 'Name' }), created.name)
  await user.type(screen.getByRole('textbox', { name: 'Email' }), created.email)
  await user.type(screen.getByRole('textbox', { name: 'Company' }), created.company)
  await user.type(screen.getByRole('textbox', { name: 'Phone' }), created.phone)
  await user.click(screen.getByRole('button', { name: 'Add' }))

  expect(await screen.findByText('Alan Turing')).toBeTruthy()
  expect(fetchMock.mock.calls[1][1].method).toBe('POST')
})

test('shows the server message next to Name when the API answers 422', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const body = {
    detail: [
      { type: 'string_too_short', loc: ['body', 'name'], msg: 'String should have at least 1 character', ctx: { min_length: 1 } },
    ],
  }
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(new Response('[]', { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(body), { status: 422 })),
  )
  const user = userEvent.setup()
  render(<Contacts />)

  await user.type(await screen.findByRole('textbox', { name: 'Name' }), '   ')
  await user.click(screen.getByRole('button', { name: 'Add' }))

  expect(await screen.findByText('String should have at least 1 character')).toBeTruthy()
})

test('editing a contact fills the form and Save PUTs the change', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const ada = { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical Engines', phone: '555-0100' }
  const updated = { ...ada, name: 'Ada King' }
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(new Response(JSON.stringify([ada]), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(updated), { status: 200 }))
  vi.stubGlobal('fetch', fetchMock)
  const user = userEvent.setup()
  render(<Contacts />)

  await user.click(await screen.findByRole('button', { name: 'Edit Ada Lovelace' }))
  const name = screen.getByRole<HTMLInputElement>('textbox', { name: 'Name' })
  expect(name.value).toBe('Ada Lovelace')
  await user.clear(name)
  await user.type(name, 'Ada King')
  await user.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText('Ada King')).toBeTruthy()
  expect(screen.queryByText('Ada Lovelace')).toBeNull()
  expect(fetchMock.mock.calls[1][0]).toBe('http://localhost:8000/api/contacts/1')
  expect(fetchMock.mock.calls[1][1].method).toBe('PUT')
})

test('saving an edit for a contact that no longer exists shows "Contact not found"', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const ada = { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical Engines', phone: '555-0100' }
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([ada]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ detail: 'Contact not found' }), { status: 404 })),
  )
  const user = userEvent.setup()
  render(<Contacts />)

  await user.click(await screen.findByRole('button', { name: 'Edit Ada Lovelace' }))
  await user.click(screen.getByRole('button', { name: 'Save' }))

  expect((await screen.findByRole('alert')).textContent).toBe('Contact not found')
})

test('the form says whose contact is being edited', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const ada = { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical Engines', phone: '555-0100' }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([ada]), { status: 200 })))
  const user = userEvent.setup()
  render(<Contacts />)

  expect(screen.getByRole('heading', { name: 'New contact' })).toBeTruthy()
  await user.click(await screen.findByRole('button', { name: 'Edit Ada Lovelace' }))

  expect(screen.getByRole('heading', { name: 'Editing Ada Lovelace' })).toBeTruthy()
})

test('Cancel leaves edit mode and empties the form', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const ada = { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical Engines', phone: '555-0100' }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([ada]), { status: 200 })))
  const user = userEvent.setup()
  render(<Contacts />)

  expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
  await user.click(await screen.findByRole('button', { name: 'Edit Ada Lovelace' }))
  await user.click(screen.getByRole('button', { name: 'Cancel' }))

  expect(screen.getByRole('heading', { name: 'New contact' })).toBeTruthy()
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Name' }).value).toBe('')
  expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy()
})

test('while a save is in flight the form and Edit buttons are disabled, so it is sent once', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const ada = { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical Engines', phone: '555-0100' }
  let answer!: (res: Response) => void
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(new Response(JSON.stringify([ada]), { status: 200 }))
    .mockReturnValueOnce(new Promise<Response>((resolve) => (answer = resolve)))
  vi.stubGlobal('fetch', fetchMock)
  const user = userEvent.setup()
  render(<Contacts />)

  await user.click(await screen.findByRole('button', { name: 'Edit Ada Lovelace' }))
  const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Save' })
  await user.click(save)
  await user.click(save)

  expect(fetchMock).toHaveBeenCalledTimes(2) // the list, then one PUT
  expect(save.disabled).toBe(true)
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Cancel' }).disabled).toBe(true)
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Edit Ada Lovelace' }).disabled).toBe(true)

  answer(new Response(JSON.stringify({ detail: 'Contact not found' }), { status: 404 }))
  await screen.findByRole('alert')
  expect(save.disabled).toBe(false)
})

test('Edit moves focus to the Name field', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const ada = { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical Engines', phone: '555-0100' }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([ada]), { status: 200 })))
  const user = userEvent.setup()
  render(<Contacts />)

  await user.click(await screen.findByRole('button', { name: 'Edit Ada Lovelace' }))

  expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }))
})

test('says it is loading until the contacts arrive', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  let answer!: (res: Response) => void
  vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise<Response>((resolve) => (answer = resolve))))
  render(<Contacts />)

  expect(screen.getByRole('status').textContent).toBe('Loading contacts…')

  answer(new Response(JSON.stringify([{ id: 1, name: 'Ada Lovelace', email: null, company: null, phone: null }])))
  await screen.findByText('Ada Lovelace')
  expect(screen.getByRole('status').textContent).toBe('')
})

test('says there are no contacts yet when the list is empty', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })))
  render(<Contacts />)

  expect(await screen.findByText('No contacts yet. Add the first one with the form.')).toBeTruthy()
  expect(screen.queryByRole('table')).toBeNull()
})

test('a failed load says how to recover instead of claiming there are no contacts', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
  render(<Contacts />)

  await screen.findByRole('alert')

  expect(screen.getByRole('status').textContent).toBe("Contacts didn't load. Reload the page to try again.")
})

test('shows a dash for the details a contact does not have', async () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  const ada = { id: 1, name: 'Ada Lovelace', email: null, company: null, phone: null }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([ada]), { status: 200 })))
  render(<Contacts />)

  const row = (await screen.findByText('Ada Lovelace')).closest('tr')!

  expect(within(row).getAllByText('—')).toHaveLength(3)
})

test('Email and Phone ask for the matching on-screen keyboard', () => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
  vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})))
  render(<Contacts />)

  expect(screen.getByRole('textbox', { name: 'Email' }).getAttribute('inputmode')).toBe('email')
  expect(screen.getByRole('textbox', { name: 'Phone' }).getAttribute('inputmode')).toBe('tel')
})
