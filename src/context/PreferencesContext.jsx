import { createContext, useContext, useState, useEffect } from 'react';

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [theme, setThemeState] = useState(
    () => localStorage.getItem('cp_theme') || 'dark'
  );
  const [feedView, setFeedViewState] = useState(
    () => localStorage.getItem('cp_feedView') || 'full'
  );

  function setTheme(t) {
    setThemeState(t);
    localStorage.setItem('cp_theme', t);
  }

  function setFeedView(v) {
    setFeedViewState(v);
    localStorage.setItem('cp_feedView', v);
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <PreferencesContext.Provider value={{ theme, setTheme, feedView, setFeedView }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
