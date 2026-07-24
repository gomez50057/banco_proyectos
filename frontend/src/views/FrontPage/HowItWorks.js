'use client';

import { motion } from 'framer-motion';
import {
  AccountBalanceOutlined,
  Check,
  ChatOutlined,
  CreateNewFolderOutlined,
  EditNoteOutlined,
  FactCheckOutlined,
  HandshakeOutlined,
  LockOutlined,
  NotificationsNoneOutlined,
  SearchOutlined,
} from '@mui/icons-material';
import styles from './HowItWorks.module.css';

const steps = [
  {
    title: 'Acceso a la plataforma',
    description: 'Ingresa a la plataforma con tus credenciales asignadas.',
    icon: LockOutlined,
  },
  {
    title: 'Captura de información',
    description: 'Completa el formulario con la información requerida.',
    icon: FactCheckOutlined,
  },
  {
    title: 'Registro de proyecto',
    description: 'Tu proyecto queda registrado en el sistema exitosamente.',
    icon: CreateNewFolderOutlined,
  },
  {
    title: 'Recepción en la UPLAPH',
    description: 'El proyecto es recibido por la UPLAPH para su análisis.',
    icon: AccountBalanceOutlined,
  },
  {
    title: 'Revisión del proyecto',
    description: 'El equipo evaluador realiza la revisión detallada del proyecto.',
    icon: SearchOutlined,
  },
  {
    title: 'Emisión de observaciones',
    description: 'Se emiten observaciones para complementar o aclarar la información.',
    icon: ChatOutlined,
  },
  {
    title: 'Notificación oficial al gestor',
    description: 'Se notifican oficialmente las observaciones realizadas.',
    icon: NotificationsNoneOutlined,
  },
  {
    title: 'Solventación de la información',
    description: 'El gestor atiende las observaciones dentro del plazo establecido.',
    icon: EditNoteOutlined,
  },
  {
    title: 'Vinculación final',
    description: 'El proyecto queda vinculado con la dependencia correspondiente.',
    icon: HandshakeOutlined,
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: (index) => ({
    opacity: 1,
    y: 0,
    transition: { delay: index * 0.12, duration: 0.45 },
  }),
};

const desktopPath =
  'M100 32 C165 2 235 62 300 32 S435 2 500 32 S635 62 700 32 S835 2 900 32 C965 32 990 85 990 150 V290 C990 365 965 407 900 407 C835 377 765 437 700 407 S565 377 500 407 S365 437 300 407 S165 377 100 407';
const mobilePath =
  'M500 0 C260 26 740 52 500 78 S260 130 500 156 S740 208 500 234 S260 286 500 312 S740 364 500 390 S260 442 500 468 S740 520 500 546 S260 598 500 624 S740 676 500 700';

export default function HowItWorks() {
  return (
    <section id="howitWorks" className={styles.howItWorks}>
      <header className={styles.routeHeader}>
        <h2>Ruta del <span>Proceso</span></h2>
        <span className={styles.headingLine} aria-hidden="true" />
        <p>
          Conoce cada etapa para la gestión y vinculación de tu proyecto de
          forma clara y transparente.
        </p>
      </header>

      <div className={styles.route}>
        <svg
          className={`${styles.routeLine} ${styles.routeLineDesktop}`}
          viewBox="0 0 1000 700"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="routeDesktopGradient">
              <stop offset="0" stopColor="#bc955b" />
              <stop offset=".45" stopColor="#a02142" />
              <stop offset="1" stopColor="#691b32" />
            </linearGradient>
          </defs>
          <path className={styles.routeProgress} d={desktopPath} />
          <circle className={styles.routeRunner} r="6">
            <animateMotion
              dur="8s"
              path={desktopPath}
              repeatCount="indefinite"
            />
          </circle>
        </svg>
        <svg
          className={`${styles.routeLine} ${styles.routeLineMobile}`}
          viewBox="0 0 1000 700"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="routeMobileGradient" x2="0" y2="1">
              <stop offset="0" stopColor="#bc955b" />
              <stop offset=".45" stopColor="#a02142" />
              <stop offset="1" stopColor="#691b32" />
            </linearGradient>
          </defs>
          <path className={styles.routeProgress} d={mobilePath} />
          <circle className={styles.routeRunner} r="7">
            <animateMotion
              dur="8s"
              path={mobilePath}
              repeatCount="indefinite"
            />
          </circle>
        </svg>

        {steps.map(({ title, description, icon: Icon }, index) => (
          <motion.article
            className={styles.routeCard}
            custom={index}
            variants={cardVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.35 }}
            key={title}
          >
            <span className={styles.stepNumber}>
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className={styles.stepStem} aria-hidden="true" />
            <span className={styles.iconCircle}>
              <Icon aria-hidden="true" />
            </span>
            <h3>{title}</h3>
            <p>{description}</p>
          </motion.article>
        ))}

        <motion.div
          className={styles.finish}
          initial={{ scale: 0, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: 1.1, type: 'spring', stiffness: 180 }}
          aria-label="Proceso completado"
        >
          <Check aria-hidden="true" />
        </motion.div>
      </div>
    </section>
  );
}
