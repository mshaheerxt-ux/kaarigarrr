'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { clientDb } from '@/lib/database-client';
import type { User } from '@/lib/database-client';

const ads = [
  {
    id: 'pic1',
    title: 'Ventura Bus Travel Service',
    subtitle: 'Premium Bus Travel Across Pakistan',
    link: 'https://ohara.ai/mini-apps/3bae0f74-4ccd-4e88-a66c-7491956e7dfb',
    bgImage: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=1200&auto=format&fit=crop'
  },
  {
    id: 'pic2',
    title: 'Al Faydhan Group',
    subtitle: 'Excellence in Construction',
    link: 'https://alfaydhangroup.ae/',
    bgImage: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&auto=format&fit=crop'
  },
  {
    id: 'pic3',
    title: 'Al Muzdalifah Plasters',
    subtitle: 'Plasters & Tiles Contract',
    link: 'https://ohara.ai/mini-apps/36edd1f7-96b7-4063-bd59-6a1c74e96de8',
    bgImage: 'https://images.unsplash.com/photo-1615874959474-d609969a20ed?w=1200&auto=format&fit=crop'
  }
];

interface AdsCarouselProps {
  user?: User;
}

export function AdsCarousel({ user }: AdsCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  useEffect(() => {
    const interval = setInterval(() => {
      handleNext();
    }, 4000);

    return () => clearInterval(interval);
  }, [currentIndex]);

  const handleNext = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % ads.length);
      setIsAnimating(false);
    }, 300);
  };

  const handlePrev = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + ads.length) % ads.length);
      setIsAnimating(false);
    }, 300);
  };

  const handleAdClick = async (adId: string, link: string) => {
    // Log ad click event
    try {
      clientDb.logEvent({
        type: 'ad_click',
        user_id: user?.id,
        meta: { ad: adId }
      });
    } catch (error) {
      console.error('Failed to log ad click:', error);
    }

    // Open link in new tab
    window.open(link, '_blank', 'noopener,noreferrer');
  };

  const currentAd = ads[currentIndex];

  return (
    <div className="w-full relative overflow-hidden rounded-2xl shadow-xl">
      <div
        className={`relative h-64 sm:h-80 cursor-pointer overflow-hidden transition-all duration-500 ${
          isAnimating ? 'scale-95 opacity-70' : 'scale-100 opacity-100'
        }`}
        onClick={() => handleAdClick(currentAd.id, currentAd.link)}
      >
        {/* Background Image - No Gradient Overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 hover:scale-110"
          style={{ backgroundImage: `url(${currentAd.bgImage})` }}
        />

        {/* Content - Bottom Overlay with Dark Semi-transparent Background */}
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/70 via-black/50 to-transparent">
          <div className="text-white">
            <h3 className="text-2xl sm:text-3xl font-extrabold mb-1 drop-shadow-2xl">
              {currentAd.title}
            </h3>
            <p className="text-base sm:text-lg font-semibold drop-shadow-lg mb-3">
              {currentAd.subtitle}
            </p>
            
            {/* Click indicator */}
            <div className="inline-flex items-center gap-2 px-5 py-2 bg-white text-gray-900 rounded-full text-sm font-semibold shadow-xl hover:bg-gray-100 transition-colors">
              <span>Learn More</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>

        {/* Navigation buttons */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/30 hover:bg-white/50 backdrop-blur-sm rounded-full p-2 transition-all"
          aria-label="Previous ad"
        >
          <ChevronLeft className="w-5 h-5 text-white" />
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/30 hover:bg-white/50 backdrop-blur-sm rounded-full p-2 transition-all"
          aria-label="Next ad"
        >
          <ChevronRight className="w-5 h-5 text-white" />
        </button>
      </div>

      {/* Dots indicator */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {ads.map((_, index) => (
          <button
            key={index}
            onClick={(e) => {
              e.stopPropagation();
              setCurrentIndex(index);
            }}
            className={`w-2 h-2 rounded-full transition-all ${
              index === currentIndex
                ? 'bg-white w-6'
                : 'bg-white/50 hover:bg-white/75'
            }`}
            aria-label={`Go to ad ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
