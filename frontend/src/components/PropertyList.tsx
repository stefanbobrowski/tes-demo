import { useState } from 'react';
import { api } from '../lib/api';
import { useList } from '../hooks/useList';

interface Property {
  id: string;
  address: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  status: string;
  approved_by: string | null;
  created_at: string;
}

export default function PropertyList() {
  const {
    data: properties,
    loading,
    error,
    refetch,
  } = useList<Property>('Property');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    address: '',
    price: '',
    bedrooms: '',
    bathrooms: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await api.entity('Property', {
        address: form.address,
        price: Number(form.price),
        bedrooms: form.bedrooms ? Number(form.bedrooms) : undefined,
        bathrooms: form.bathrooms ? Number(form.bathrooms) : undefined,
      });
      setForm({ address: '', price: '', bedrooms: '', bathrooms: '' });
      setShowForm(false);
      refetch();
    } catch (err: unknown) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.task('Property', 'approve', { id, approvedBy: 'admin' });
      refetch();
    } catch (err: unknown) {
      alert((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this property?')) return;
    try {
      await api.task('Property', 'delete', { id });
      refetch();
    } catch (err: unknown) {
      alert((err as Error).message);
    }
  };

  return (
    <section className='entity-section'>
      <div className='section-header'>
        <h2>Properties</h2>
        <button
          className='btn btn-primary'
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? 'Cancel' : '+ Add Property'}
        </button>
      </div>

      {showForm && (
        <form className='entity-form' onSubmit={handleSubmit}>
          <h3>New Property</h3>
          {formError && <p className='error'>{formError}</p>}
          <label>
            Address *
            <input
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder='123 Main St'
            />
          </label>
          <label>
            Price *
            <input
              required
              type='number'
              min='0'
              step='1000'
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder='500000'
            />
          </label>
          <div className='form-row'>
            <label>
              Bedrooms
              <input
                type='number'
                min='0'
                value={form.bedrooms}
                onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                placeholder='3'
              />
            </label>
            <label>
              Bathrooms
              <input
                type='number'
                min='0'
                value={form.bathrooms}
                onChange={(e) =>
                  setForm({ ...form, bathrooms: e.target.value })
                }
                placeholder='2'
              />
            </label>
          </div>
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
            <th>Address</th>
            <th>Price</th>
            <th>Beds</th>
            <th>Baths</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {properties.map((p) => (
            <tr key={p.id}>
              <td>{p.address}</td>
              <td>${Number(p.price).toLocaleString()}</td>
              <td>{p.bedrooms ?? '—'}</td>
              <td>{p.bathrooms ?? '—'}</td>
              <td>
                <span className={`badge badge-${p.status}`}>{p.status}</span>
              </td>
              <td className='actions'>
                {p.status === 'available' && (
                  <button
                    className='btn btn-sm btn-success'
                    onClick={() => handleApprove(p.id)}
                    title='POST /task → approve'
                  >
                    Approve
                  </button>
                )}
                <button
                  className='btn btn-sm btn-danger'
                  onClick={() => handleDelete(p.id)}
                  title='POST /task → delete'
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {!loading && properties.length === 0 && (
            <tr>
              <td colSpan={6} className='empty'>
                No properties yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
