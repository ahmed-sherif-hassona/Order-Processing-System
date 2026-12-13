import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const EMPTY_FORM = { name: '', address: '', phonesText: '' };

function parsePhonesInput(text) {
  return text
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
}

export default function AdminPublishersPage() {
  const [publishers, setPublishers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadPublishers = useCallback(async () => {
    setError('');
    try {
      const data = await api.get('/publishers');
      setPublishers(data.publishers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load publishers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublishers();
  }, [loadPublishers]);

  function startEdit(pub) {
    setError('');
    setSuccess('');
    setEditingId(pub.publisherId);
    setForm({
      name: pub.name,
      address: pub.address,
      phonesText: pub.phones.join(', '),
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setSuccess('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    const phones = parsePhonesInput(form.phonesText);
    if (!form.name.trim() || !form.address.trim()) {
      setError('Publisher name and address are required.');
      return;
    }
    if (phones.length === 0) {
      setError('Enter at least one phone number.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        address: form.address.trim(),
        phones,
      };
      if (editingId) {
        await api.put(`/publishers/${editingId}`, payload);
        setSuccess('Publisher updated successfully.');
      } else {
        await api.post('/publishers', payload);
        setSuccess('Publisher created successfully.');
        setForm(EMPTY_FORM);
      }
      await loadPublishers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save publisher.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemovePhone(publisherId, phoneNumber) {
    setError('');
    setSuccess('');
    try {
      await api.delete(
        `/publishers/${publisherId}/phones/${encodeURIComponent(phoneNumber)}`
      );
      setSuccess(`Removed phone ${phoneNumber}.`);
      await loadPublishers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove phone number.');
    }
  }

  if (loading) {
    return <LoadingSpinner message="Loading publishers..." />;
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="section-header">
          <div>
            <h1>{editingId ? `Edit Publisher (#${editingId})` : 'Add New Publisher'}</h1>
            <p className="muted">
              Each publisher must have at least one phone number (separate multiple numbers with commas).
            </p>
          </div>
          {editingId && (
            <button type="button" className="btn-outline" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <ErrorMessage message={error} />
        {success && (
          <div className="success-box" role="status">
            {success}
          </div>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="pub-name">Publisher Name</label>
              <input
                id="pub-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                disabled={saving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="pub-phones">Phone Numbers (comma-separated)</label>
              <input
                id="pub-phones"
                type="text"
                placeholder="+1-555-0100, +1-555-0101"
                value={form.phonesText}
                onChange={(e) => setForm((p) => ({ ...p, phonesText: e.target.value }))}
                disabled={saving}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="pub-address">Address</label>
            <textarea
              id="pub-address"
              rows="2"
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              disabled={saving}
              required
            />
          </div>

          <div>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Publisher'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Publishers ({publishers.length})</h2>
        {publishers.length === 0 ? (
          <p className="muted">No publishers found.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Address</th>
                  <th>Phone Numbers</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {publishers.map((pub) => (
                  <tr key={pub.publisherId}>
                    <td>{pub.publisherId}</td>
                    <td>{pub.name}</td>
                    <td>{pub.address}</td>
                    <td>
                      <div className="phone-chips">
                        {pub.phones.map((phone) => (
                          <span key={phone} className="phone-chip">
                            {phone}
                            {pub.phones.length > 1 && (
                              <button
                                type="button"
                                className="chip-remove"
                                aria-label={`Remove ${phone}`}
                                onClick={() => handleRemovePhone(pub.publisherId, phone)}
                              >
                                &times;
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => startEdit(pub)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
