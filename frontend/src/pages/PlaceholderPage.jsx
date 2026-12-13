import { useParams } from 'react-router-dom';

export default function PlaceholderPage({ title, description }) {
  const params = useParams();

  return (
    <section className="card">
      <h1>{title}</h1>
      <p className="muted">{description}</p>
      {params.isbn && (
        <p className="meta">
          Requested ISBN: <code>{params.isbn}</code>
        </p>
      )}
    </section>
  );
}
