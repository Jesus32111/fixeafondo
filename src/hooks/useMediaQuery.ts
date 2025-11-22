import { useState, useEffect } from 'react';

/**
 * Custom hook for tracking the state of a media query.
 * @param {string} query - The media query string to watch.
 * @returns {boolean} - True if the media query matches, false otherwise.
 */
export const useMediaQuery = (query: string): boolean => {
  // Initialize state with a function to ensure it's only evaluated on the client.
  const [matches, setMatches] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia(query).matches;
    }
    return false;
  });

  useEffect(() => {
    // Ensure this effect only runs on the client.
    if (typeof window === 'undefined') {
      return;
    }

    const media = window.matchMedia(query);
    
    // Update state if the initial match state was incorrect.
    if (media.matches !== matches) {
      setMatches(media.matches);
    }

    const listener = () => {
      setMatches(media.matches);
    };

    // Use the modern addEventListener method
    media.addEventListener('change', listener);

    return () => {
      // Use the modern removeEventListener method
      media.removeEventListener('change', listener);
    };
  }, [matches, query]);

  return matches;
};
