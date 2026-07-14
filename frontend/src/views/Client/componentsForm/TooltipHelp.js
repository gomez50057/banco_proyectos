'use client';

import React from 'react';
import styles from './FormStyles.module.css';

const TooltipHelp = ({ id, text }) => {
  return (
    <span id={id} className={styles.tooltipIcon}>
      <span className={styles.tooltipText}>{text}</span>
    </span>
  );
};

export default TooltipHelp;
