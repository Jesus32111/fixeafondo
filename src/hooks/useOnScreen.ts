import { useState, useEffect, RefObject } from 'react';

/**
 * Custom hook to detect when an element is visible on the screen.
 * @param ref - A React ref attached to the element to observe.
 * @param threshold - The percentage of the element that needs to be visible to trigger the hook.
 * @returns boolean - True if the element is on screen, false otherwise.
 */
export const useOnScreen = (ref: RefObject<HTMLElement>, threshold = 0.1): boolean => {
  const [isIntersecting, setIntersecting] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Update our state when observer callback fires
        if (entry.isIntersecting) {
          setIntersecting(true);
          // Stop observing once it's visible to prevent re-triggering
          observer.unobserve(element);
        }
      },
      {
        threshold,
      }
    );

    observer.observe(element);

    // Cleanup function to disconnect the observer
    return () => {
      observer.disconnect();
    };
  }, [ref, threshold]); // Re-run effect only if ref or threshold changes

  return isIntersecting;
};
