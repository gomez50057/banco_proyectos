'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import UserOptionsModal from './UserOptionsModal';
import styles from './NavbarAntepro.module.css';

const img = "/img/";

const getAuthenticatedUsername = (data) => {
  const nextUsername = data?.username || '';
  const statusAllowsSession = !data?.status || data.status === 'ok';

  if (!statusAllowsSession || !nextUsername || nextUsername === 'AnonymousUser') {
    return '';
  }

  return nextUsername;
};

const NavbarAntepro = () => {
  const [username, setUsername] = useState('');
  const [scrollPosition, setScrollPosition] = useState(0);
  const [visible, setVisible] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [anchorElement, setAnchorElement] = useState(null);
  const { user, refreshAuth } = useAuth();
  const displayUsername = username || getAuthenticatedUsername(user);

  const refreshSession = useCallback(async () => {
    try {
      const currentUser = await refreshAuth(null, { setLoading: false });
      const nextUsername = getAuthenticatedUsername(currentUser);
      setUsername(nextUsername);
      return nextUsername;
    } catch (error) {
      setUsername('');
      return '';
    }
  }, [refreshAuth]);

  useEffect(() => {
    let active = true;

    (async () => {
      const nextUsername = await refreshSession();
      if (!active || nextUsername) return;
      setUsername('');
    })();

    return () => {
      active = false;
    };
  }, [refreshSession]);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollPos = window.pageYOffset;
      setVisible(currentScrollPos < scrollPosition || currentScrollPos < 10);
      setScrollPosition(currentScrollPos);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [scrollPosition]);

  const toggleModal = (event) => {
    setAnchorElement(event.currentTarget);
    setIsModalOpen((currentIsOpen) => {
      const nextIsOpen = !currentIsOpen;
      if (nextIsOpen) {
        refreshSession();
      }
      return nextIsOpen;
    });
  };

  return (
    <nav className={[styles.nav, visible ? styles.active : styles.hidden, scrollPosition > 100 ? styles.scrolled : ''].join(' ')}>
      <ul className={styles.list}>
        <div className={styles.brand}>
          <img src={`${img}Logotipo.png`} alt="img_representativa" />
          <li><Link href="/" >Banco de Proyectos</Link></li>
        </div>

        <div className={styles.actions}>
          <li><Link className={styles.option} href="/panel-usuario">Panel de Control</Link></li>

          <div className={styles.circle} data-username={displayUsername} onClick={toggleModal}>
            <img src={`${img}estrella.webp`} alt="img_representativa" />
          </div>
        </div>
      </ul>

      <UserOptionsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        anchorElement={anchorElement}
        username={displayUsername}
        onSessionChange={setUsername}
      />
    </nav>
  );
}

export default NavbarAntepro;
