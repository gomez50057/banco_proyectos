'use client';

import React from 'react';
import { motion } from 'framer-motion';
import styles from './About.module.css';

const Icon = ({ type }) => {
  const paths = {
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    play: <><circle cx="12" cy="12" r="9" /><path d="m10 8 6 4-6 4V8Z" /></>,
    plan: <><path d="M8 5h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" /><path d="M9 9h6M9 13h3M9 17h5M16 3v4M10 3v4" /></>,
    link: <><path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.9 5" /><path d="M14 11a5 5 0 0 0-7.07 0L4.8 13.12a5 5 0 0 0 7.07 7.07L13.1 19" /></>,
    place: <><path d="M12 21s7-5.1 7-11a7 7 0 0 0-14 0c0 5.9 7 11 7 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
    target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><path d="m15 9 4-4M18 5h1v4" /></>,
  };

  return <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>{paths[type]}</svg>;
};

const chips = [['plan', 'Planeación'], ['place', 'Territorio'], ['target', 'ODS']];
const steps = [
  ['plan', 'Planeación', 'Define objetivos, alternativas y cartera de proyectos.'],
  ['target', 'Priorización', 'Evalúa, prioriza y alinea con estrategias y metas.'],
  ['link', 'Vinculación', 'Conecta proyectos con territorios, instituciones y resultados.'],
];

const About = () => (
  <section id="about" className={styles.about}>
    <div className={styles.hero}>
      <motion.div className={styles.copy} initial={false} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.55, ease: 'easeOut' }}>
        <h1>Banco de Proyectos <span>Hidalgo</span></h1>
        <p className={styles.description}>
          Organiza y vincula proyectos estratégicos con la planeación, la presupuestación y las prioridades territoriales del estado.
          Una herramienta para municipios, dependencias, organismos y ciudadanía.
        </p>
        <div className={styles.actions}>
          <a className={styles.primaryButton} href="/login"><Icon type="plan" />Ingresar al sistema<Icon type="arrow" /></a>
          <a className={styles.secondaryButton} href="#howitWorks"><Icon type="play" />Conocer cómo funciona</a>
        </div>
        <div className={styles.chips}>
          {chips.map(([type, label]) => <span className={styles.chip} key={label}><Icon type={type} />{label}</span>)}
        </div>
      </motion.div>

      <motion.div className={styles.visual} initial={false} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.6, ease: 'easeOut', delay: 0.08 }}>
        <img src="/img_banco/backAbout.webp" alt="Paisaje territorial de Hidalgo" />
      </motion.div>
    </div>

    <div className={styles.process}>
      <h2>Del proyecto a la inversión pública</h2>
      <div className={styles.steps}>
        {steps.map(([type, title, text], index) => (
          <article className={styles.step} key={title}>
            <span className={styles.stepNumber}>{index + 1}</span>
            <Icon type={type} />
            <div><h3>{title}</h3><p>{text}</p></div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default About;
