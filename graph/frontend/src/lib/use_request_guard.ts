import { useCallback, useRef } from 'react';

export function useRequestGuard() {
  const counter = useRef(0);
  return useCallback(() => {
    counter.current += 1;
    const id = counter.current;
    return () => id === counter.current;
  }, []);
}
