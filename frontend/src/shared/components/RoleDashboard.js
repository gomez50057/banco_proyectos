'use client';

import { useEffect, useState } from 'react';
import LogoutIcon from '@mui/icons-material/Logout';
import NavbarAntepro from '@/components/NavbarAntepro';
import LogoutConfirmationModal from '@/components/LogoutModal';
import SvgIcon from '@/components/SvgIcon';
import { readStorageValue, writeStorageValue } from '@/shared/storage/browserStorage';
import styles from '@/components/Dashboard.module.css';

const RoleDashboard = ({ menuItems, storageKey }) => {
  const validItems = menuItems.map(({ id }) => id);
  const [activeItem, setActiveItem] = useState(() => readStorageValue(storageKey, validItems[0], validItems));
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    writeStorageValue(storageKey, activeItem);
  }, [activeItem, storageKey]);

  const currentItem = menuItems.find(({ id }) => id === activeItem) || menuItems[0];

  return (
    <div className={styles.dashboardWrapper}>
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.active : ''}`}>
        <button
          aria-expanded={sidebarOpen}
          aria-label={sidebarOpen ? 'Contraer menú' : 'Expandir menú'}
          className={`${styles.toggle} ${sidebarOpen ? styles.active : ''}`}
          onClick={() => setSidebarOpen((open) => !open)}
          type="button"
        />
        <ul className={styles.list}>
          {menuItems.map(({ icon, id, label }) => (
            <li className={`${styles.listItem} ${activeItem === id ? styles.active : ''}`} key={id}>
              <button className={styles.listItemLink} onClick={() => setActiveItem(id)} type="button">
                <span className={styles.icon}><SvgIcon name={icon} className={styles.iconSvg} /></span>
                <span className={styles.title}>{label}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.sidebarCard}>
          <button onClick={() => setLogoutOpen(true)} type="button">
            <LogoutIcon className={styles.icon} aria-hidden="true" />
            Cerrar Sesión
          </button>
        </div>
      </aside>
      <div className={styles.dashboardContainer}>
        <section className={styles.content}>
          <NavbarAntepro />
          {currentItem.content}
        </section>
      </div>
      <LogoutConfirmationModal isOpen={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </div>
  );
};

export default RoleDashboard;
