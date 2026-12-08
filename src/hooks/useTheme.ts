import { useState, useEffect } from 'react';

const THEME_STORAGE_KEY = 'pp_theme_v2';

export const useTheme = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem(THEME_STORAGE_KEY) as 'light' | 'dark') || 'light'
  );
  const isLight = theme === 'light';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
    document.documentElement.setAttribute('data-theme', next);
    document.body.setAttribute('data-theme', next);
    window.dispatchEvent(new CustomEvent('pp_theme_changed', { detail: { theme: next } }));
  };

  useEffect(() => {
    const onThemeEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ theme?: 'light' | 'dark' }>).detail;
      const next = detail?.theme || (localStorage.getItem(THEME_STORAGE_KEY) as 'light' | 'dark') || 'light';
      setTheme(next);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
        setTheme(e.newValue);
      }
    };
    window.addEventListener('pp_theme_changed', onThemeEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('pp_theme_changed', onThemeEvent);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return { theme, isLight, toggleTheme };
};
