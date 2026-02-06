import { useState, useEffect } from "react";
import React from "react";

export default function useCountUp(end, duration = 1500, start = 0) {
  const [count, setCount] = useState(start);

  useEffect(() => {
    let startTime;
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const percentage = Math.min(progress / duration, 1);
      setCount(Math.floor(start + (end - start) * percentage));

      if (percentage < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);

    return () => {
      // Cleanup (optional - stops animation if component unmounts early)
    };
  }, [end, duration, start]);

  return count;
}