'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from './Navbar.module.css';

const UserIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
    <circle cx="12" cy="8" r="3.2" />
    <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
  </svg>
);

const Navbar = () => {
  const [scrollPosition, setScrollPosition] = useState(0);
  const [visible, setVisible] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const handleScroll = () => {
      const current = window.pageYOffset;
      setVisible(current < scrollPosition || current < 10);
      setScrollPosition(current);

      const sections = ['home', 'projects', 'howitWorks', 'map'];
      const currentSection = sections.findLast((id) => {
        const el = document.getElementById(id);
        return el && el.offsetTop <= current + 140;
      });
      if (currentSection) setActiveSection(currentSection);
    };
    window.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [scrollPosition]);

  const handleScrollTo = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      setMenuOpen(false); // cierra el menú al navegar
    }
  };

  const navClass = [
    styles.navbar,
    visible ? styles.active : styles.hidden,
    scrollPosition > 100 ? styles.scrolled : '',
  ].join(' ');

  return (
    <nav className={navClass}>
      <div className={styles.navInner}>
        <div className={styles.brand}>
          <img src="/img/Logotipo.png" alt="Hidalgo planeación" className={styles.govLogo} />
          <img src="/img/hometxt.png" alt="Banco de Proyectos Hidalgo" className={styles.projectLogo} />
        </div>

        <button className={styles.menuToggle} onClick={() => setMenuOpen((open) => !open)} aria-label="Abrir menú">
          ☰
        </button>

        <ul className={`${styles.navOptions} ${menuOpen ? styles.open : ''}`}>
          <li className={styles.navItem}>
            <a
              href="#home"
              onClick={(e) => handleScrollTo(e, 'home')}
              className={`${styles.navLink} ${activeSection === 'home' ? styles.activeLink : ''}`}
            >
              El Banco
            </a>
          </li>
          <li className={styles.navItem}>
          </li>
          <li className={styles.navItem}>
            <a
              href="#howitWorks"
              onClick={(e) => handleScrollTo(e, 'howitWorks')}
              className={`${styles.navLink} ${activeSection === 'howitWorks' ? styles.activeLink : ''}`}
            >
              Cómo funciona
            </a>
          </li>
          {/* <li className={styles.navItem}>
            <a
              href="#map"
              onClick={(e) => handleScrollTo(e, 'map')}
              className={`${styles.navLink} ${activeSection === 'map' ? styles.activeLink : ''}`}
            >
              Mapa
            </a>
          </li> */}
          <li className={styles.navItem}>
            <Link href="/login" className={styles.buttonAcceder}>
              <UserIcon />Acceder
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
