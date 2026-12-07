import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, createContact, listContacts, updateContact, type Contact, type ContactInput } from './api'

const empty: ContactInput = { name: '', email: '', company: '', phone: '' }

export function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [form, setForm] = useState(empty)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [load, setLoad] = useState<'loading' | 'done' | 'failed'>('loading')

  useEffect(() => {
    listContacts()
      .then((list) => {
        setContacts(list)
        setLoad('done')
      })
      .catch(() => {
        setError('Could not reach the API')
        setLoad('failed')
      })
  }, [])

  function submit(e: FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    setError(null)
    const id = editingId
    setSaving(true)
    const request = id === null ? createContact(form) : updateContact(id, form)
    request
      .then((saved) => {
        setContacts((prev) => (id === null ? [...prev, saved] : prev.map((c) => (c.id === id ? saved : c))))
        setForm(empty)
        setEditingId(null)
      })
      .catch((err) => {
        if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) setFieldErrors(err.fieldErrors)
        else setError(err instanceof ApiError ? err.message : 'Could not reach the API')
      })
      .finally(() => setSaving(false))
  }

  function cancel() {
    setForm(empty)
    setEditingId(null)
    setFieldErrors({})
    setError(null)
  }

  const field = (key: keyof ContactInput, label: string, inputMode?: 'email' | 'tel') => (
    <p className="field">
      <label htmlFor={key}>{label}</label>
      <input
        id={key}
        inputMode={inputMode}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        aria-invalid={fieldErrors[key] ? true : undefined}
        aria-describedby={fieldErrors[key] ? `${key}-error` : undefined}
      />
      {fieldErrors[key] && <small id={`${key}-error`}>{fieldErrors[key]}</small>}
    </p>
  )

  const editing = contacts.find((c) => c.id === editingId)
  const notes = {
    loading: 'Loading contacts…',
    done: 'No contacts yet. Add the first one with the form.',
    failed: "Contacts didn't load. Reload the page to try again.",
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <form className="card" onSubmit={submit} aria-labelledby="form-title">
        <h2 id="form-title">{editing ? `Editing ${editing.name}` : 'New contact'}</h2>
        {field('name', 'Name')}
        {field('email', 'Email', 'email')}
        {field('company', 'Company')}
        {field('phone', 'Phone', 'tel')}
        <div className="actions">
          <button type="submit" disabled={saving}>{editingId === null ? 'Add' : 'Save'}</button>
          {editingId !== null && (
            <button type="button" onClick={cancel} disabled={saving}>
              Cancel
            </button>
          )}
        </div>
      </form>
      <div className="list">
        <p role="status" className="note">
          {contacts.length === 0 ? notes[load] : ''}
        </p>
        {contacts.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Company</th>
                <th>Phone</th>
                <th>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id} aria-current={c.id === editingId ? true : undefined}>
                  <td className="name">{c.name}</td>
                  <td>{c.email || '—'}</td>
                  <td>{c.company || '—'}</td>
                  <td>{c.phone || '—'}</td>
                  <td>
                    <button
                      type="button"
                      aria-label={`Edit ${c.name}`}
                      disabled={saving}
                      onClick={() => {
                        setEditingId(c.id)
                        setForm({ name: c.name, email: c.email ?? '', company: c.company ?? '', phone: c.phone ?? '' })
                        document.getElementById('name')?.focus() // also scrolls the form into view
                      }}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
