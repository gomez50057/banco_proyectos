'use client';

import React, { useEffect, useState } from 'react';
import HelpOutlineIcon from '@mui/icons-material/HelpOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import LogoutConfirmationModal from '../components/LogoutModal';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import styles from './UserOptionsModal.module.css';

const imgBasePath = "/img_banco/";

const getAuthenticatedUsername = (data) => {
  const nextUsername = data?.username || '';
  const statusAllowsSession = !data?.status || data.status === 'ok';

  if (!statusAllowsSession || !nextUsername || nextUsername === 'AnonymousUser') {
    return '';
  }

  return nextUsername;
};

const UserOptionsModal = ({ isOpen, onClose, anchorElement, username, onSessionChange }) => {
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [sessionUsername, setSessionUsername] = useState(username || '');
  const [isCheckingSession, setIsCheckingSession] = useState(false);
  const router = useRouter();
  const { user, refreshAuth } = useAuth();
  const displayUsername = sessionUsername || username || getAuthenticatedUsername(user);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    const fetchCurrentUser = async () => {
      try {
        setIsCheckingSession(true);
        const currentUser = await refreshAuth(null, { setLoading: false });
        const currentUsername = getAuthenticatedUsername(currentUser);

        if (!active) return;

        setSessionUsername(currentUsername);
        if (onSessionChange) onSessionChange(currentUsername);
      } catch (error) {
        if (!active) return;

        setSessionUsername('');
        if (onSessionChange) onSessionChange('');
      } finally {
        if (active) setIsCheckingSession(false);
      }
    };

    fetchCurrentUser();

    return () => {
      active = false;
    };
  }, [isOpen, onSessionChange, refreshAuth]);

  const isLoggedIn = Boolean(displayUsername);

  if (!isOpen || !anchorElement) return null;
  const { top, left, height } = anchorElement.getBoundingClientRect();
  const modalStyle = {
    position: 'absolute',
    top: top + height + (window.scrollY > 0 ? 100 : 30),
    left: left + window.scrollX - 200,
    zIndex: 1000,
  };

  const handleLoginRedirect = () => {
    window.location.href = '/login';
  };

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  };

  const handleCloseLogoutModal = () => {
    setIsLogoutModalOpen(false);
  };

  const handleLogoutSuccess = () => {
    setSessionUsername('');
    if (onSessionChange) onSessionChange('');
    setIsLogoutModalOpen(false);
    onClose();
  };

  const handleFaqClick = () => {
    router.push('/preguntas-frecuentes');
  };

  return (
    <>
      <div className={styles.modalOverlay} onClick={onClose}>
        <div className={styles.modalContent} style={modalStyle} onClick={(e) => e.stopPropagation()}>
          <div className={styles.profileHeader}>
            <img src={`${imgBasePath}estrella.webp`} alt="img_representativa" />
            <div className={styles.profileInfo}>
              {isCheckingSession ? (
                <div className={styles.username}>Validando sesión...</div>
              ) : isLoggedIn ? (
                <div className={styles.username}>{displayUsername}</div>
              ) : (
                <div className={styles.username} onClick={handleLoginRedirect} style={{ cursor: 'pointer', color: 'blue' }}>
                  Iniciar sesión
                </div>
              )}
            </div>
          </div>

          <div className={styles.menuItem} onClick={handleFaqClick}>
            <HelpOutlineIcon />
            <span>Preguntas frecuentes</span>
          </div>

          <div className={styles.menuItem} onClick={() => alert('Ayuda Técnica')}>
            <HelpOutlineIcon />
            <span>Ayuda Técnica</span>
          </div>

          <button
            className={styles.logoutButton}
            onClick={isLoggedIn ? handleLogoutClick : handleLoginRedirect}
            disabled={isCheckingSession}
          >
            <LogoutIcon />
            {isLoggedIn ? 'Cerrar sesión' : 'Iniciar sesión'}
          </button>
        </div>
      </div>

      {isLogoutModalOpen && (
        <LogoutConfirmationModal
          isOpen={isLogoutModalOpen}
          onClose={handleCloseLogoutModal}
          onLogoutSuccess={handleLogoutSuccess}
        />
      )}
    </>
  );
};

export default UserOptionsModal;
