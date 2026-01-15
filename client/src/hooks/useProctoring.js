import { useState, useEffect, useCallback } from 'react';

const useProctoring = (maxViolations = 2, onAutoSubmit) => {
  const [violations, setViolations] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [isProctoringActive, setIsProctoringActive] = useState(false);

  const handleVisibilityChange = useCallback(() => {
    if (!isProctoringActive) return;
    
    if (document.hidden) {
      // Immediately force focus back to the window
      window.focus();
      window.blur();
      setTimeout(() => {
        window.focus();
      }, 100);
      
      const newViolations = violations + 1;
      setViolations(newViolations);
      setShowWarning(true);
      
      if (newViolations >= maxViolations) {
        setTimeout(() => {
          onAutoSubmit();
        }, 1000);
      }
    }
  }, [violations, isProctoringActive, maxViolations, onAutoSubmit]);

  const handleBlur = useCallback((e) => {
    if (!isProctoringActive) return;
    
    if (e.target === window) {
      // Immediately force focus back to the window
      window.focus();
      setTimeout(() => {
        window.focus();
      }, 100);
      
      const newViolations = violations + 1;
      setViolations(newViolations);
      setShowWarning(true);
      
      if (newViolations >= maxViolations) {
        setTimeout(() => {
          onAutoSubmit();
        }, 1000);
      }
    }
  }, [violations, isProctoringActive, maxViolations, onAutoSubmit]);

  const handleFocus = useCallback(() => {
    if (!isProctoringActive) return;
  }, [isProctoringActive]);

  const handleContextMenu = useCallback((e) => {
    if (!isProctoringActive) return;
    
    e.preventDefault();
    const newViolations = violations + 1;
    setViolations(newViolations);
    setShowWarning(true);
    
    if (newViolations >= maxViolations) {
      setTimeout(() => {
        onAutoSubmit();
      }, 1000);
    }
  }, [violations, isProctoringActive, maxViolations, onAutoSubmit]);

  const handleKeyDown = useCallback((e) => {
    if (!isProctoringActive) return;
    
    if (e.key === 'F12' || 
        (e.ctrlKey && e.shiftKey && e.key === 'I') ||
        (e.ctrlKey && e.shiftKey && e.key === 'C') ||
        (e.ctrlKey && e.key === 'u')) {
      e.preventDefault();
      const newViolations = violations + 1;
      setViolations(newViolations);
      setShowWarning(true);
      
      if (newViolations >= maxViolations) {
        setTimeout(() => {
          onAutoSubmit();
        }, 1000);
      }
    }
  }, [violations, isProctoringActive, maxViolations, onAutoSubmit]);

  const startProctoring = useCallback(() => {
    setIsProctoringActive(true);
    setViolations(0);
    setShowWarning(false);
    
    // Continuously force focus back to the window every second
    const focusInterval = setInterval(() => {
      if (document.hidden) {
        window.focus();
      }
    }, 1000);
    
    // Store the interval ID for cleanup
    window.proctoringFocusInterval = focusInterval;
  }, []);

  const stopProctoring = useCallback(() => {
    setIsProctoringActive(false);
    
    // Clear the focus interval
    if (window.proctoringFocusInterval) {
      clearInterval(window.proctoringFocusInterval);
      window.proctoringFocusInterval = null;
    }
  }, []);

  const dismissWarning = useCallback(() => {
    setShowWarning(false);
  }, []);

  useEffect(() => {
    if (!isProctoringActive) return;

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProctoringActive, handleVisibilityChange, handleBlur, handleFocus, handleContextMenu, handleKeyDown]);

  return {
    violations,
    showWarning,
    isProctoringActive,
    startProctoring,
    stopProctoring,
    dismissWarning,
    remainingViolations: maxViolations - violations
  };
};

export default useProctoring;
