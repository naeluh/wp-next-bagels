'use client';
import React, { useEffect, useRef, useState } from 'react';
import { useSpring, useReducedMotion, animated } from '@react-spring/web';

// Fades children into view the first time they scroll into the viewport, moving
// from x, y (pixels) to their place. Up from below by default.
type Props = {
  children?: React.ReactNode;
  x?: number;
  y?: number;
  className?: string;
};

const FadeInDirection = ({ children, x = 0, y = 100, className }: Props) => {
  useReducedMotion(); // turns the movement off for people who ask their device for that
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  const props = useSpring({
    delay: 0.2,
    opacity: isVisible ? 1 : 0,
    transform: isVisible ? 'translate(0px, 0px)' : `translate(${x}px, ${y}px)`,
  });
  return (
    <animated.div ref={ref} style={props} className={className}>
      {children}
    </animated.div>
  );
};

export default FadeInDirection;
