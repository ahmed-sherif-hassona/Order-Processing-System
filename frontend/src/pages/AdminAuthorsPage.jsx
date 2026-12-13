import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function AdminAuthorsPage() {
  const [authors, setAuthors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [success, setSuccess] = useState('');

  const loadAuthors = useCallback(async () => {
    setError('');
    try {
      const data = await api.get('/authors');
      setAuthors(data.authors || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load authors.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuthors();
  }, [loadAuthors]);

  async function handleCreate(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!newName.trim()) {
      setError('Author name is required.');
      return;
    }

    setCreating(true);
    try {
      await api.post('/authors', { name: newName.trim() });
      setNewName('');
      setSuccess('Author created successfully.');
      await loadAuthors();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create author.');
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveEdit(authorId) {
    setError('');
    setSuccess('');

    if (!editingName.trim()) {
      setError('Author name is required.');
      return;
    }

    setSavingEdit(true);
    try {
      await api.put(`/authors/${authorId}`, { name: editingName.trim() });
      setEditingId(null);
      setEditingName('');
      setSuccess('Author updated successfully.');
      await loadAuthors();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update author.');
    } finally {
      setSavingEdit(false);
    }
  }

  if (loading) {
    return <LoadingSpinner message="Loading authors..." />;
  }

  return (
    <div className="stack">
      <section className="card">
        <h1>Manage Authors</h1>
        <p className="muted">Add or rename authors to assign them to books.</p>

        <ErrorMessage message={error} />
        {success && (
          <div className="success-box" role="status">
            {success}
          </div>
        )}

        <form className="inline-form" onSubmit={handleCreate} noValidate>
          <div className="form-group grow">
            <label htmlFor="new-author-name">New Author Name</label>
            <input
              id="new-author-name"
              type="text"
              placeholder="e.g. Donald Knuth"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              disabled={creating}
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={creating}>
            {creating ? 'Adding...' : 'Add Author'}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Authors ({authors.length})</h2>
        {authors.length === 0 ? (
          <p className="muted">No authors found.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {authors.map((author) => (
                  <tr key={author.authorId}>
                    <td>{author.authorId}</td>
                    <td>
                      {editingId === author.authorId ? (
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          disabled={savingEdit}
                        />
                      ) : (
                        author.name
                      )}
                    </td>
                    <td>
                      {editingId === author.authorId ? (
                        <div className="inline-controls">
                          <button
                            type="button"
                            className="btn-primary"
                            disabled={savingEdit}
                            onClick={() => handleSaveEdit(author.authorId)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() => {
                            setEditingId(author.authorId);
                            setEditingName(author.name);
                          }}
                        >
                          Edit
                        </button>
                      )}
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
