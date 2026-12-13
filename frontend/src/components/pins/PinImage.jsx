import React from 'react';

export default function PinImage({ imageUrl, title, className = '' }) {
  if (imageUrl) {
    return <img src={imageUrl} alt={title || 'Pin'} className={`object-cover ${className}`} />;
  }

  return (
    <div
      role="img"
      aria-label={`${title || 'Pin'} (no photo)`}
      className={`flex items-center justify-center bg-gradient-to-br from-amber-500 to-red-500 p-5 text-center text-white ${className}`}
    >
      <span className="text-lg font-bold [text-shadow:0_1px_4px_rgb(0_0_0_/_35%)]">
        {title || 'Pin'}
      </span>
    </div>
  );
}
