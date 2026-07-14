'use client';

import React from 'react';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';

const ConfirmActionDialog = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = false,
}) => (
  <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
    <Box sx={{ alignItems: 'center', display: 'flex', gap: 1.5, px: 3, pt: 3 }}>
      <Box sx={{ alignItems: 'center', backgroundColor: danger ? '#fdecec' : '#fff4df', borderRadius: '50%', color: danger ? '#b42318' : '#8a5b12', display: 'flex', height: 44, justifyContent: 'center', width: 44 }}>
        <WarningAmberRoundedIcon />
      </Box>
      <DialogTitle sx={{ color: '#3d3135', fontSize: '1.2rem', fontWeight: 750, p: 0 }}>
        {title}
      </DialogTitle>
    </Box>
    <DialogContent sx={{ px: 3, pb: 1, pt: 2.5 }}>
      <DialogContentText sx={{ color: '#5f5559', lineHeight: 1.6 }}>
        {message}
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ gap: 1, px: 3, py: 2.5 }}>
      <Button onClick={onClose} variant="outlined" sx={{ borderColor: '#b8aeb1', borderRadius: 2, color: '#5f2739', fontWeight: 700, textTransform: 'none' }}>
        {cancelLabel}
      </Button>
      <Button onClick={onConfirm} variant="contained" sx={{ background: danger ? '#b42318' : '#691b32', borderRadius: 2, fontWeight: 700, textTransform: 'none', '&:hover': { background: danger ? '#921b13' : '#8d2344' } }}>
        {confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
);

export default ConfirmActionDialog;
