'use client';

import React from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlined';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutlined';
import { Box, Button, Tooltip } from '@mui/material';
import { normalizeProjectStatus } from '@/shared/projectStatus';
import styles from './ProjectTableStyles.module.css';

const statusIconByStatus = {
  Vinculado: {
    icon: <CheckCircleIcon color="success" />,
    label: 'Proyecto vinculado',
  },
  'Expediente incompleto': {
    icon: <ErrorOutlineIcon color="warning" />,
    label: 'Sugerencia: revisa observaciones y completa el expediente',
  },
  Pausado: {
    icon: <PauseCircleOutlineIcon color="disabled" />,
    label: 'Proyecto pausado',
  },
};

const ProjectRowActions = ({ isBlocked, status, onEdit }) => {
  if (isBlocked) {
    const normalizedStatus = normalizeProjectStatus(status);
    const item = normalizedStatus
      ? statusIconByStatus[normalizedStatus] || statusIconByStatus['Expediente incompleto']
      : { icon: <ErrorOutlineIcon color="warning" />, label: 'Proyecto bloqueado' };
    return (
      <Tooltip title={item.label}>
        <Box component="span" sx={{ alignItems: 'center', display: 'inline-flex' }}>
          {item.icon}
        </Box>
      </Tooltip>
    );
  }

  return (
    <Button className={styles.crudButton} onClick={onEdit} size="small" variant="contained">
      Editar
    </Button>
  );
};

export default ProjectRowActions;
