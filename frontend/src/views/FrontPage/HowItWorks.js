'use client';

// HowItWorks.jsx
import React from 'react';
import styles from './FrontPage.module.css';

const imgBasePath = "/img_banco/";

const HowItWorks = () => {
  return (
    <div id="howitWorks" className={styles.howItWorks}>
      <h2>¿CÓMO FUNCIONA <span>EL BANCO DE PROYECTOS?</span></h2>
      <div className={styles.imageContainer}>
        <video
          className={styles.centeredVideo}
          src={`${imgBasePath}video/procesos.mp4`}
          autoPlay
          muted
          loop
          playsInline
        >
          Tu navegador no soporta el elemento <code>video</code>.
        </video>
      </div>
    </div>
  );
};

export default HowItWorks;
