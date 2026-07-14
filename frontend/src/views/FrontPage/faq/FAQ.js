'use client';

// Archivo: src/components/FAQ.js
import React, { useState } from 'react';
import { ExpandMore, ExpandLess } from '@mui/icons-material';
import { categories, questions } from '../../../utils/faqData';
import styles from './FAQ.module.css';
// import Header from './Header';

const FAQ = () => {
  const [activeCategory, setActiveCategory] = useState('ArchivosAdjuntos');
  const [openQuestion, setOpenQuestion] = useState(null);

  const handleToggleQuestion = (index) => {
    setOpenQuestion(openQuestion === index ? null : index);
  };

  return (
    <div className={styles.faq}>
      {/* <Header></Header> */}
      <div className={styles.title}>
        <h1>Preguntas Frecuentes</h1>
        <p>¿Cómo Empezar?</p>
      </div>

      <div className={styles.container}>
        <div className={styles.sidebar}>
          <ul className={styles.categoryList}>
            {categories.map((category) => (
              <li
                key={category.id}
                className={`${styles.categoryItem} ${activeCategory === category.id ? styles.active : ''}`}
                onClick={() => setActiveCategory(category.id)}
              >
                {category.icon}
                <span>{category.name}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.content}>
          {questions[activeCategory].map((q, index) => (
            <div key={index} className={styles.question}>
              <div
                className={styles.questionHeader}
                onClick={() => handleToggleQuestion(index)}
              >
                <span>{q.question}</span>
                {openQuestion === index ? <ExpandLess /> : <ExpandMore />}
              </div>
              {openQuestion === index && (
                <div className={styles.answer}>
                  <p>{q.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FAQ;
