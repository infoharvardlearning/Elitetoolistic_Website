import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Secret Shortcut Listener: Opens the secret login / admin page when Ctrl + K + B is pressed.
 * Supports:
 * 1. Pressing Ctrl+K then B within 2.5 seconds
 * 2. Pressing Ctrl + K + B simultaneously
 */
export default function SecretShortcutListener() {
  const navigate = useNavigate();
  const ctrlKActiveRef = useRef(false);
  const timerRef = useRef(null);
  const keysPressedRef = useRef(new Set());

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger if user is typing inside an input/textarea unless Ctrl is held
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const isInput = (activeTag === 'input' || activeTag === 'textarea') && !e.ctrlKey && !e.metaKey;
      if (isInput) return;

      const key = e.key.toLowerCase();
      keysPressedRef.current.add(key);

      const hasCtrl = e.ctrlKey || e.metaKey;

      // Check condition 1: Simultaneous Ctrl + K + B
      if (hasCtrl && keysPressedRef.current.has('k') && keysPressedRef.current.has('b')) {
        e.preventDefault();
        triggerSecretPortal();
        return;
      }

      // Check condition 2: Chord Ctrl+K followed by B
      if (hasCtrl && key === 'k') {
        ctrlKActiveRef.current = true;
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          ctrlKActiveRef.current = false;
        }, 2500);
      } else if (ctrlKActiveRef.current && key === 'b') {
        e.preventDefault();
        ctrlKActiveRef.current = false;
        if (timerRef.current) clearTimeout(timerRef.current);
        triggerSecretPortal();
      }
    };

    const handleKeyUp = (e) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };

    const triggerSecretPortal = () => {
      const isAuth = localStorage.getItem('elitetoolistic_admin_auth') === 'true';
      if (isAuth) {
        navigate('/admin');
      } else {
        navigate('/admin/login');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [navigate]);

  return null;
}
