'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import styles from './ClientPanel.module.css';

const Icon = ({ type }) => {
  const common = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 2 };

  if (type === 'folder') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path {...common} d="M3 7.5h6l2 2h10v9.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <path {...common} d="M3 7.5V5a2 2 0 0 1 2-2h4l2 2h4" />
      </svg>
    );
  }

  if (type === 'add') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path {...common} d="M12 5v14M5 12h14" />
      </svg>
    );
  }

  if (type === 'search') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path {...common} d="M4 5h9M4 10h7M4 15h5" />
        <path {...common} d="M14 14a4 4 0 1 0 5.7 0 4 4 0 0 0-5.7 0zM19 19l3 3" />
        <path {...common} d="M3 3h14v5" />
      </svg>
    );
  }

  if (type === 'users') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path {...common} d="M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a6 6 0 0 1 12 0" />
        <path {...common} d="M17 11a3 3 0 1 0 0-6M16 15a5 5 0 0 1 6 5" />
      </svg>
    );
  }

  if (type === 'chart') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path {...common} d="M4 19V5M4 19h17" />
        <path {...common} d="M8 16v-4M13 16V8M18 16v-7" />
        <path {...common} d="M8 8l4-4 3 3 4-5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path {...common} d="M12 21s7-6.4 7-12a7 7 0 0 0-14 0c0 5.6 7 12 7 12z" />
      <circle {...common} cx="12" cy="9" r="2.5" />
    </svg>
  );
};

const ActionCard = ({ accent, cta, description, icon, onClick, title }) => (
  <button className={`${styles.actionCard} ${styles[accent]}`} onClick={onClick} type="button">
    <span className={styles.ribbon}>
      <img src="/img/estrella.webp" alt="" />
    </span>
    <span className={styles.actionIcon}><Icon type={icon} /></span>
    <span className={styles.actionBody}>
      <strong>{title}</strong>
      <span>{description}</span>
      <span className={styles.actionButton}>
        {cta}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h13M13 6l6 6-6 6" />
        </svg>
      </span>
    </span>
  </button>
);

const features = [
  ['users', 'Gestión eficiente', 'Procesos ágiles y transparentes'],
  ['chart', 'Mejores decisiones', 'Información para resultados'],
  ['pin', 'Impacto territorial', 'Proyectos que transforman'],
];

const ClientPanel = () => {
  const router = useRouter();

  return (
    <main className={styles.clientPanelContainer}>
      <section className={styles.hero}>
        <div className={styles.headerIcon}><Icon type="folder" /></div>
        <h1>Bienvenido al Banco de Proyectos</h1>
        <p>Gestiona y consulta la información de proyectos</p>
        <span className={styles.goldLine} />
      </section>

      <section className={styles.actions} aria-label="Acciones principales">
        <ActionCard
          accent="wine"
          cta="Crear nuevo proyecto"
          description="Registra un nuevo proyecto en el sistema."
          icon="add"
          onClick={() => router.push('/dependencia')}
          title="Agregar Proyecto"
        />
        <ActionCard
          accent="gold"
          cta="Buscar proyectos"
          description="Busca y consulta proyectos registrados en el sistema."
          icon="search"
          onClick={() => router.push('/panel-proyectos')}
          title="Consultar Proyecto"
        />
      </section>

      <section className={styles.features} aria-label="Beneficios">
        {features.map(([icon, title, text]) => (
          <div className={styles.feature} key={title}>
            <Icon type={icon} />
            <div>
              <strong>{title}</strong>
              <span>{text}</span>
            </div>
          </div>
        ))}
      </section>

      <footer className={styles.footer}>
        <span aria-hidden="true">⌘</span>
        <strong>Planeación · Gestión · Vinculación</strong>
        <p>Conectamos proyectos con territorios, instituciones y resultados</p>
      </footer>
    </main>
  );
};

export default ClientPanel;
