import { useState, useRef, useCallback } from "react";

// Manages temporary success/error/loading feedback rendered inside a button.
// Auto-clears the message after a delay and guards against duplicate
// submissions while an action is processing.
export function useButtonFeedback({ clearAfter = 2000 } = {}) {
  const [feedback, setFeedback] = useState(null); // { message: string, type: "success" | "error" | "loading" }
  const [isProcessing, setIsProcessing] = useState(false);
  const timerRef = useRef(null);

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setFeedback(null);
  }, []);

  const set = useCallback((message, type) => {
    clear();
    setFeedback({ message, type });
    if (clearAfter > 0) {
      timerRef.current = setTimeout(clear, clearAfter);
    }
  }, [clear, clearAfter]);

  const run = useCallback(
    async (fn, { successMessage, errorMessage } = {}) => {
      if (isProcessing) return undefined;
      setIsProcessing(true);
      try {
        const result = await fn();
        if (successMessage) set(successMessage, "success");
        else clear();
        return result;
      } catch (error) {
        set(errorMessage || error.message || "Something went wrong.", "error");
        return undefined;
      } finally {
        setIsProcessing(false);
      }
    },
    [isProcessing, set, clear]
  );

  return { feedback, isProcessing, set, run, clear };
}

export default useButtonFeedback;
