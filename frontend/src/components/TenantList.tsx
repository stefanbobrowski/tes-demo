import { useState } from 'react';
import { api } from '../lib/api';
import { useList } from '../hooks/useList';

interface Tenant {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  created_at: string;
}

export default function TenantList() {
  const { data: tenants, loading, error, refetch } = useList<Tenant>('Tenant');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await api.entity('Tenant', {
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
      });
      setForm({ name: '', email: '', phone: '' });
      setShowForm(false);
      refetch();
    } catch (err: unknown) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this tenant?')) return;
    try {
      await api.task('Tenant', 'delete', { id });
      refetch();
    } catch (err: unknown) {
      alert((err as Error).message);
    }
  };

  return (
    <section className='entity-section'>
      <div className='section-header'>
        <h2>Tenants</h2>
        <button
          className='btn btn-primary'
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? 'Cancel' : '+ Add Tenant'}
        </button>
      </div>

      {showForm && (
        <form className='entity-form' onSubmit={handleSubmit}>
          <h3>New Tenant</h3>
          {formError && <p className='error'>{formError}</p>}
          <label>
            Name *
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder='Jane Smith'
            />
          </label>
          <label>
            Email *
            <input
              required
              type='email'
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder='jane@example.com'
            />
          </label>
          <label>
            Phone
            <input
              type='tel'
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder='+1 555 000 0000'
            />
          </label>
          <button type='submit' className='btn btn-primary' disabled={saving}>
            {saving ? 'Saving…' : 'Save via POST /entity'}
          </button>
        </form>
      )}

      {loading && <p className='muted'>Loading…</p>}
      {error && <p className='error'>{error}</p>}

      <table className='data-table'>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {tenants.map((t) => (
            <tr key={t.id}>
              <td>{t.name}</td>
              <td>{t.email}</td>
              <td>{t.phone ?? '—'}</td>
              <td className='actions'>
                <button
                  className='btn btn-sm btn-danger'
                  onClick={() => handleDelete(t.id)}
                  title='POST /task → delete'
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {!loading && tenants.length === 0 && (
            <tr>
              <td colSpan={4} className='empty'>
                No tenants yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
