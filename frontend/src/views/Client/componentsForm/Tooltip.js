'use client';

import React from 'react';
import styles from './FormStyles.module.css';
const imgBasePath = "/img_banco/";


const Tooltip = ({ id, text }) => {
    return (
        <span id={id} className={styles.tooltipIcon}>
            <img src={`${imgBasePath}alerta.png`} alt="tooltip icon" className={styles.tooltipImage} />
            <span className={styles.tooltipText}>{text}</span>
        </span>
    );
};

export default Tooltip;
