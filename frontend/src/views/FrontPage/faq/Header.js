'use client';


import { useEffect, useRef } from 'react';
import styles from './Header.module.css';

const Header = () => {
  const imgBasePath = "/img/";
  const txtRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    if (txtRef.current) {
      txtRef.current.classList.add(styles.fadeIn);
    }
    if (imgRef.current) {
      imgRef.current.classList.add(styles.fadeIn);
    }
  }, []);



  return (
    <div id="header" className={styles.headerContainer}>
      <div className={styles.backgroundSvg} />
      <div className={styles.contentHeader}>
        <div className={styles.headerText} ref={txtRef}>
          <img src={`${imgBasePath}headertxt.png`} alt="img_representativa" />
        </div>

        <div className={styles.headerImage} ref={imgRef}>
          <img src={`${imgBasePath}headerimg.png`} alt="img_representativa" className={styles.floatingImg} />
        </div>
      </div>
    </div>
  );
};

export default Header;
