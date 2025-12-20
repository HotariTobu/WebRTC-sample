import { useState, useCallback } from 'react';
import { loggers } from '@/utils/logger';

interface UseClipboardOptions {
  /** Duration in ms to show "copied" state (default: 2000) */
  timeout?: number;
}

interface UseClipboardReturn {
  /** Whether text was recently copied */
  copied: boolean;
  /** Copy text to clipboard */
  copy: (text: string) => Promise<boolean>;
}

/**
 * Hook for clipboard operations with copied state management.
 *
 * @example
 * ```tsx
 * function CopyButton({ text }: { text: string }) {
 *   const { copied, copy } = useClipboard();
 *   return (
 *     <button onClick={() => copy(text)}>
 *       {copied ? 'Copied!' : 'Copy'}
 *     </button>
 *   );
 * }
 * ```
 */
export function useClipboard(options: UseClipboardOptions = {}): UseClipboardReturn {
  const { timeout = 2000 } = options;
  const [copied, setCopied] = useState(false);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), timeout);
        return true;
      } catch (err) {
        loggers.clipboard.error('Failed to copy to clipboard', err);
        return false;
      }
    },
    [timeout]
  );

  return { copied, copy };
}
