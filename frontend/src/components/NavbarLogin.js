'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import UserOptionsModal from './UserOptionsModal';
import styles from './NavbarLogin.module.css';

const img = "/img/";

const getAuthenticatedUsername = (data) => {
  const nextUsername = data?.username || '';
  const statusAllowsSession = !data?.status || data.status === 'ok';

  if (!statusAllowsSession || !nextUsername || nextUsername === 'AnonymousUser') {
    return '';
  }

  return nextUsername;
};

const NavbarLogin = () => {
  const [username, setUsername] = useState('');
  const [visible, setVisible] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [anchorElement, setAnchorElement] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const { user, refreshAuth } = useAuth();
  const displayUsername = username || getAuthenticatedUsername(user);

  // evita re-render por dependencia del scroll
  const lastScrollY = useRef(0);
  const ticking = useRef(false);

  const refreshSession = useCallback(async () => {
    try {
      const currentUser = await refreshAuth(null, { setLoading: false });
      const nextUsername = getAuthenticatedUsername(currentUser);
      setUsername(nextUsername);
      return nextUsername;
    } catch (err) {
      setUsername('');
      return '';
    }
  }, [refreshAuth]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const nextUsername = await refreshSession();
        if (!active || nextUsername) return;
        setUsername('');
      } catch {
        if (active) setUsername('');
      }
    })();

    return () => {
      active = false;
    };
  }, [refreshSession]);

  const onScroll = useCallback(() => {
    const y = window.pageYOffset || document.documentElement.scrollTop;
    setScrolled(y > 100);

    // mostrar cuando sube, ocultar cuando baja (con margen de 10px)
    const shouldShow = y < lastScrollY.current || y < 10;
    setVisible(shouldShow);
    lastScrollY.current = y;
    ticking.current = false;
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (!ticking.current) {
        window.requestAnimationFrame(onScroll);
        ticking.current = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [onScroll]);

  const toggleModal = (e) => {
    setAnchorElement(e.currentTarget);
    setIsModalOpen((currentIsOpen) => {
      const nextIsOpen = !currentIsOpen;
      if (nextIsOpen) {
        refreshSession();
      }
      return nextIsOpen;
    });
  };

  return (
    <nav
      className={[
        styles.nav,
        visible ? styles.active : styles.hidden,
        scrolled ? styles.scrolled : ''
      ].join(' ')}
    >
      <ul className={styles.list}>
        <div className={styles.brand}>
          <img src={`${img}Logotipo.png`} alt="Logotipo Gobierno" className={styles.brandImg} />
          <li className={styles.item}>
            <Link href="/" className={styles.link}>Banco de Proyectos</Link>
          </li>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.circle}
            data-username={displayUsername || ''}
            onClick={toggleModal}
            aria-haspopup="menu"
            aria-expanded={isModalOpen ? 'true' : 'false'}
            aria-label={displayUsername ? `Opciones de ${displayUsername}` : 'Opciones de usuario'}
          >
            <img src={`${img}estrella.webp`} alt="" className={styles.avatar} />
          </button>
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
};

export default NavbarLogin;
