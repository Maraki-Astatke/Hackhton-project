// src/components/common/Advertisement.jsx
import { getImageUrl } from '../../services/api';
import React, { useState } from 'react';

export default function Advertisement({ advertisement, className = '' }) {
  if (!advertisement) return null;

  const handleClick = () => {
    if (advertisement.target_url) {
      window.open(advertisement.target_url, '_blank', 'noopener,noreferrer');
    }
  };

  const getInitials = () => {
    return advertisement.company_name?.substring(0, 2).toUpperCase() || 
           advertisement.title?.substring(0, 2).toUpperCase() || 
           'AD';
  };

  const CircularLogo = ({ src, alt }) => {
    const [hasError, setHasError] = useState(false);
    const imageUrl = getImageUrl(src);
    
    if (hasError || !src || !imageUrl) {
      return (
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#0999B3] to-[#087692] flex items-center justify-center text-white font-bold text-2xl shadow-md group-hover:shadow-lg">
          {getInitials()}
        </div>
      );
    }

    return (
      <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-gray-100 dark:border-gray-700 group-hover:border-[#0999B3]/30 dark:group-hover:border-[#0999B3]/50 transition-colors duration-300 shadow-md group-hover:shadow-lg">
        <img
          src={imageUrl}
          alt={alt}
          className="w-full h-full object-cover"
          onError={() => setHasError(true)}
        />
      </div>
    );
  };

  return (
    <div 
      className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg hover:border-[#0999B3]/30 dark:hover:border-[#0999B3]/50 transition-all duration-300 cursor-pointer group ${className}`}
      onClick={handleClick}
    >
      <div className="p-4 flex flex-col items-center text-center">
        {/* Circular Logo/Image */}
        <div className="mb-2 relative">
          {advertisement.sponsor_logo ? (
            <CircularLogo 
              src={advertisement.sponsor_logo} 
              alt={advertisement.company_name || 'Sponsor'} 
            />
          ) : advertisement.image_url ? (
            <CircularLogo 
              src={advertisement.image_url} 
              alt={advertisement.title} 
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#0999B3] to-[#087692] flex items-center justify-center text-white font-bold text-2xl shadow-md group-hover:shadow-lg">
              {getInitials()}
            </div>
          )}
        </div>

        {/* Company Name */}
        {advertisement.company_name && (
          <div className="mb-1">
            <span className="text-sm font-semibold text-[#0999B3] dark:text-[#0999B3] uppercase tracking-wide">
              {advertisement.company_name}
            </span>
          </div>
        )}

        {/* Title */}
        <h3 className="font-bold text-gray-900 dark:text-white mb-1 line-clamp-2 text-lg group-hover:text-[#0999B3] dark:group-hover:text-[#0999B3] transition-colors">
          {advertisement.title}
        </h3>

        {/* Description */}
        {advertisement.description && (
          <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3 mb-2 leading-relaxed">
            {advertisement.description}
          </p>
        )}

        {/* CTA */}
        {advertisement.target_url && (
          <div className="mt-auto pt-1 text-sm text-[#0999B3] dark:text-[#0999B3] font-semibold group-hover:text-[#087692] dark:group-hover:text-[#08819A] transition-colors flex items-center gap-1">
            Learn more
            <span className="group-hover:translate-x-1 transition-transform duration-300">→</span>
          </div>
        )}
      </div>
    </div>
  );
}

