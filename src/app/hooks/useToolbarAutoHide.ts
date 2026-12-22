import { useEffect, useState } from 'react';

/** Scrolling down hides the toolbar, unless it has the focus. Scrolling up brings it back. */
export function useToolbarAutoHide() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let previousY = window.scrollY;
    const handleScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - previousY;

      if (currentY <= 8) {
        setHidden(false);
      } else if (Math.abs(delta) >= 6) {
        const toolbar = document.getElementById('toolbar');
        if (delta < 0 || !toolbar?.contains(document.activeElement)) setHidden(delta > 0);
      }

      if (Math.abs(delta) >= 6 || currentY <= 8) previousY = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return hidden;
}
