'use client';

import React from 'react';
import styles from './FormStyles.module.css';

const SectionTitle = ({ title }) => (
  <div className={styles.sectionTitle}>
    <h3>{title}</h3>
    <div className={styles.lineForm}></div>
  </div>
);

export default SectionTitle;
