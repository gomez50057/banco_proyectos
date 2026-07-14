'use client';

import { useEffect, useState } from 'react';
import LogoutIcon from '@mui/icons-material/Logout';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { logout } from '@/shared/api/authApi';
import styles from './LogoutModal.module.css';

const LogoutModal = ({ isOpen, onClose, onLogoutSuccess }) => {
  const [errorMessage, setErrorMessage] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !loggingOut) onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, loggingOut, onClose]);

  const handleClose = () => {
    if (!loggingOut) {
      setErrorMessage('');
      onClose();
    }
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setErrorMessage('');
      await logout();
      localStorage.clear();
      sessionStorage.clear();
      if (onLogoutSuccess) onLogoutSuccess();
      window.location.replace('/login');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      setErrorMessage('Hubo un error al cerrar sesión. Intenta de nuevo.');
      setLoggingOut(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.backdrop} onMouseDown={handleClose}>
      <section aria-labelledby="logout-title" aria-modal="true" className={styles.dialog} onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <div className={styles.warningIcon}>
          <div><WarningAmberRoundedIcon /></div>
        </div>
        <h2 id="logout-title">Estás a punto de cerrar sesión</h2>
        <span className={styles.divider} />
        {errorMessage && <p className={styles.error} role="alert">{errorMessage}</p>}
        <p className={styles.message}>¿Estás seguro de que deseas salir? Se cerrará tu sesión actual y tendrás que iniciar sesión nuevamente para continuar.</p>
        <div className={styles.actions}>
          <button className={styles.cancel} disabled={loggingOut} onClick={handleClose} type="button">Cancelar</button>
          <button className={styles.confirm} disabled={loggingOut} onClick={handleLogout} type="button">
            <LogoutIcon aria-hidden="true" />
            {loggingOut ? 'Cerrando sesión...' : 'Sí, cerrar sesión'}
          </button>
        </div>
      </section>
    </div>
  );
};

export default LogoutModal;
