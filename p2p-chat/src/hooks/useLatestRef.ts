import { useRef, useEffect, type MutableRefObject } from 'react';

/**
 * Hook that keeps a ref synchronized with the latest value.
 *
 * Useful for accessing current callback values in event handlers
 * without causing re-renders or stale closure issues.
 *
 * @example
 * ```tsx
 * function useMyHook({ onMessage }: { onMessage?: (msg: string) => void }) {
 *   const onMessageRef = useLatestRef(onMessage);
 *
 *   useEffect(() => {
 *     socket.on('message', (msg) => {
 *       // Always calls the latest onMessage, even if it changed
 *       onMessageRef.current?.(msg);
 *     });
 *   }, []); // No dependency on onMessage needed
 * }
 * ```
 */
export function useLatestRef<T>(value: T): MutableRefObject<T> {
  const ref = useRef<T>(value);

  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref;
}
