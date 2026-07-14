export const readStorageValue = (key, fallback, validValues) => {
  if (typeof window === 'undefined') return fallback;

  const value = window.localStorage.getItem(key);
  if (value === null) return fallback;
  if (!validValues) {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }

  return validValues.includes(value) ? value : fallback;
};

export const writeStorageValue = (key, value) => {
  if (typeof window === 'undefined') return;
  const nextValue = typeof value === 'string' ? value : JSON.stringify(value);
  window.localStorage.setItem(key, nextValue);
};

export const removeStorageValue = (key) => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(key);
};
