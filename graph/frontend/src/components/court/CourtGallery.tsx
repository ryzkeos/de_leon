import { useState, useEffect, useRef } from 'react';

interface CourtGalleryProps {
  images: string[];
  courtName: string;
}

export function CourtGallery({ images, courtName }: CourtGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const thumbsRef = useRef<HTMLDivElement>(null);

  // The index must stay inside the list when the images change.
  useEffect(() => {
    setCurrentIndex(index => (images.length === 0 ? 0 : Math.min(index, images.length - 1)));
  }, [images.length]);

  const hasImages = images.length > 0;
  const total = images.length;

  const goTo = (index: number) => {
    if (!hasImages) return;
    const next = (index + total) % total;
    setCurrentIndex(next);
    const thumb = thumbsRef.current?.querySelectorAll<HTMLButtonElement>('.court-gallery-thumb')[next];
    thumb?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  return (
    <div className="court-gallery">
      <div className="court-gallery-main">
        {hasImages ? (
          <img
            src={images[currentIndex]}
            alt={`${courtName}, Photo ${currentIndex + 1} of ${total}`}
            className="court-gallery-image"
          />
        ) : (
          <div className="court-gallery-placeholder">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2" />
              <path d="M12 3v18M3 12h18" strokeWidth="1.5" />
            </svg>
            <p>No Photos Have Been Added to This Court Yet.</p>
          </div>
        )}

        {total > 1 && (
          <>
            <button
              type="button"
              className="court-gallery-nav prev"
              onClick={() => goTo(currentIndex - 1)}
              aria-label="Previous Photo"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              type="button"
              className="court-gallery-nav next"
              onClick={() => goTo(currentIndex + 1)}
              aria-label="Next Photo"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            <span className="court-gallery-counter" aria-live="polite">
              {currentIndex + 1} / {total}
            </span>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="court-gallery-thumbs" ref={thumbsRef}>
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              className={`court-gallery-thumb ${index === currentIndex ? 'active' : ''}`}
              onClick={() => goTo(index)}
              aria-label={`Show Photo ${index + 1}`}
              aria-current={index === currentIndex ? 'true' : undefined}
            >
              <img src={image} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
