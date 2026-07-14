'use client';

import { useEffect, useState } from 'react';
import { getProjects } from '@/shared/api/projectsApi';
import styles from './Hero.module.css';

const Icon = ({ type }) => {
  const paths = {
    map: <><path d="M4 6v14l5-3 6 3 5-3V3l-5 3-6-3-5 3Z" /><path d="M9 3v14M15 6v14" /></>,
    target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 2v4M22 12h-4M12 22v-4M2 12h4" /></>,
    folder: <><path d="M3 7h7l2 2h9v10H3Z" /><path d="M3 7V5h7l2 2" /></>,
    nodes: <><circle cx="5" cy="12" r="2" /><circle cx="19" cy="5" r="2" /><circle cx="19" cy="19" r="2" /><path d="m7 11 10-5M7 13l10 5" /></>,
  };

  return <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>{paths[type]}</svg>;
};

const Hero = () => {
  const [totalProjects, setTotalProjects] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const animateCounter = (finalCount) => {
      let current = 0;
      const slowFrom = Math.max(finalCount - 30, 0);

      const tick = () => {
        if (cancelled) return;
        current += 1;
        setTotalProjects(current);
        if (current < finalCount) {
          setTimeout(tick, current < slowFrom ? 1 : 90);
        }
      };

      if (finalCount > 0) tick();
    };

    getProjects()
      .then(({ data }) => animateCounter(data?.count ?? (Array.isArray(data) ? data.length : 0)))
      .catch(() => setTotalProjects(0));

    return () => { cancelled = true; };
  }, []);

  return (
    <section id="home" className={styles.hero}>
      <div className={styles.card}>
        <img className={styles.logo} src="/img/hometxt.png" alt="Banco de Proyectos Hidalgo" />
        <h1>Proyectos mejor planeados, gestionados y vinculados.</h1>
        <p>Integra iniciativas, organiza expedientes y vincula proyectos con territorios, instituciones y resultados para fortalecer la inversión pública en Hidalgo.</p>

        {/* <div className={styles.actions}>
          <a href="#map" className={styles.primary}><Icon type="map" />Ver mapa interactivo</a>
        </div> */}

        <div className={styles.features}>
          <span><Icon type="target" /><strong>Planeación</strong><small>Territorio</small></span>
          <span><Icon type="folder" /><strong>Gestión</strong><small>Expedientes</small></span>
          <span><Icon type="nodes" /><strong>Vinculación</strong><small>Conexiones</small></span>
        </div>
      </div>

      <div className={styles.visual}>
        <img src="/img/ciudad.png" alt="Vista de ciudad y tablero de proyectos" />
        <div className={styles.counter}>
          <Icon type="folder" />
          <div>
            <strong>{totalProjects.toLocaleString('es-MX')}</strong>
            <span>Proyectos registrados</span>
            <small>Información organizada para mejores decisiones</small>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
