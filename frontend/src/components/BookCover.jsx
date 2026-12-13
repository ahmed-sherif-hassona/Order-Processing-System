import { useEffect, useState } from 'react';
import { getTextDir, isArabicText } from '../utils/bidi';

export default function BookCover({ src, title, author, category, size = 'card' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const arabic = isArabicText(title);
  const altText = arabic ? `غلاف كتاب ${title}` : `Book cover for ${title}`;
  const sizeClass = size === 'large' ? 'book-cover-large' : size === 'thumb' ? 'book-cover-thumb' : 'book-cover-card';

  if (src && !failed) {
    return (
      <div className={`book-cover-frame ${sizeClass}`}>
        <img
          src={src}
          alt={altText}
          loading="lazy"
          className="book-cover-img"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`book-cover-frame book-cover-fallback ${sizeClass}`}
      dir={getTextDir(title)}
      role="img"
      aria-label={altText}
    >
      <div className="fallback-inner">
        {size !== 'thumb' && category && <span className="fallback-category">{category}</span>}
        <span className="fallback-title">{title}</span>
        {size !== 'thumb' && author && <span className="fallback-author">{author}</span>}
      </div>
    </div>
  );
}
