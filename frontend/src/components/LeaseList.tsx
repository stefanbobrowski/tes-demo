import { useState } from 'react';
import { api } from '../lib/api';
import { useList } from '../hooks/useList';
import { useList as useAllList } from '../hooks/useList';

interface Lease {
  id: string;
  property_id: string;
  tenant_id: string;
  property_address: string;
  tenant_name: string;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  status: string;
  created_at: string;
}

interface Property {
  id: string;
  address: string;
}

interface Tenant {
  id: string;
  name: string;
}

export default function LeaseList() {
  const { data: leases, loading, error, refetch } = useList<Lease>('Lease');
  const { data: properties } = useAllList<Property>('Property');
  const { data: tenants } = useAllList<Tenant>('Tenant');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    propertyId: '',
    tenantId: '',
    startDate: '',
    endDate: '',
    monthlyRent: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await api.entity('Lease', {
        propertyId: form.propertyId,
        tenantId: form.tenantId,
        startDate: form.startDate,
        endDate: form.endDate,
        monthlyRent: Number(form.monthlyRent),
      });
      setForm({
        propertyId: '',
        tenantId: '',
        startDate: '',
        endDate: '',
        monthlyRent: '',
      });
      setShowForm(false);
      refetch();
    } catch (err: unknown) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleProcess = async (id: string) => {
    try {
      await api.task('Lease', 'process', { id });
      refetch();
    } catch (err: unknown) {
      alert((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this lease?')) return;
    try {
      await api.task('Lease', 'delete', { id });
      refetch();
    } catch (err: unknown) {
      alert((err as Error).message);
    }
  };

  return (
    <section className='entity-section'>
      <div className='section-header'>
        <h2>Leases</h2>
        <button
          className='btn btn-primary'
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? 'Cancel' : '+ Add Lease'}
        </button>
      </div>

      {showForm && (
        <form className='entity-form' onSubmit={handleSubmit}>
          <h3>New Lease</h3>
          {formError && <p className='error'>{formError}</p>}
          <label>
            Property *
            <select
              required
              value={form.propertyId}
              onChange={(e) => setForm({ ...form, propertyId: e.target.value })}
            >
              <option value=''>Select a property…</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.address}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tenant *
            <select
              required
              value={form.tenantId}
              onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
            >
              <option value=''>Select a tenant…</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <div className='form-row'>
            <label>
              Start Date *
              <input
                required
                type='date'
                value={form.startDate}
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
              />
            </label>
            <label>
              End Date *
              <input
                required
                type='date'
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </label>
          </div>
          <label>
            Monthly Rent *
            <input
              required
              type='number'
              min='0'
              step='100'
              value={form.monthlyRent}
              onChange={(e) =>
                setForm({ ...form, monthlyRent: e.target.value })
              }
              placeholder='2500'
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
            <th>Property</th>
            <th>Tenant</th>
            <th>Start</th>
            <th>End</th>
            <th>Rent / mo</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {leases.map((l) => (
            <tr key={l.id}>
              <td>{l.property_address}</td>
              <td>{l.tenant_name}</td>
              <td>{l.start_date?.slice(0, 10)}</td>
              <td>{l.end_date?.slice(0, 10)}</td>
              <td>${Number(l.monthly_rent).toLocaleString()}</td>
              <td>
                <span className={`badge badge-${l.status}`}>{l.status}</span>
              </td>
              <td className='actions'>
                {l.status === 'pending' && (
                  <button
                    className='btn btn-sm btn-success'
                    onClick={() => handleProcess(l.id)}
                    title='POST /task → process'
                  >
                    Process
                  </button>
                )}
                <button
                  className='btn btn-sm btn-danger'
                  onClick={() => handleDelete(l.id)}
                  title='POST /task → delete'
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {!loading && leases.length === 0 && (
            <tr>
              <td colSpan={7} className='empty'>
                No leases yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
