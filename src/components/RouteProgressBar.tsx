import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

export function RouteProgressBar() {
  const location = useLocation();
  const isFirstRender = useRef(true);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    setVisible(true);
    setProgress(35);

    const t1 = setTimeout(() => setProgress(82), 90);
    const t2 = setTimeout(() => setProgress(100), 260);
    const t3 = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 520);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [location.pathname, location.search]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[80] h-[3px] bg-transparent pointer-events-none no-print"
    >
      <div
        className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-[#C81E24] shadow-[0_0_10px_rgba(245,185,53,0.8)] transition-all duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
