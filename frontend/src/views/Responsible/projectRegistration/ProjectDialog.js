'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Formik } from 'formik';
import Cookies from 'js-cookie';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ProjectForm from '@/features/projects/components/ProjectForm';
import {
  ALL_PROJECT_DOCUMENT_FIELDS,
  createProjectFormValues,
  getExistingProjectDocuments,
  withoutProjectDocuments,
} from '@/features/projects/projectFormConfig';
import { createProject, deleteValidatorEvidence, updateProject, uploadProjectDocument } from '@/shared/api/projectsApi';
import ConfirmActionDialog from '@/shared/components/ConfirmActionDialog';
import styles from './ProjectDialog.module.css';

const FORM_ID = 'responsible-project-form';

const prepareUpdatePayload = (values) => {
  const project = withoutProjectDocuments(values);
  delete project.id;
  delete project.project_id;
  delete project.user;
  delete project.fecha_registro;

  const entries = Object.entries(project);
  const blockFields = entries.filter(([key]) => key.startsWith('isBlocked_'));
  const projectFields = entries.filter(([key]) => !key.startsWith('isBlocked_'));

  // El backend procesa las propiedades en orden. Las banderas deben llegar antes
  // para que un campo recién habilitado pueda actualizarse en la misma petición.
  return Object.fromEntries([...blockFields, ...projectFields]);
};

const uploadNewDocuments = async (projectId, values) => {
  const csrfToken = Cookies.get('csrftoken');

  for (const { field, type } of ALL_PROJECT_DOCUMENT_FIELDS) {
    const files = (values[field] || []).filter((file) => file instanceof File);

    for (const file of files) {
      const formData = new FormData();
      formData.append('document_type', type);
      formData.append('file', file);

      await uploadProjectDocument(projectId, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'X-CSRFToken': csrfToken,
        },
        withCredentials: true,
      });
    }
  }
};

const ProjectDialog = ({ open, onClose, project = {}, onSubmit, isEditMode }) => {
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const initialValues = useMemo(() => createProjectFormValues(project, { admin: true }), [project]);
  const initialDocuments = useMemo(() => getExistingProjectDocuments(project), [project]);
  const [existingDocuments, setExistingDocuments] = useState(initialDocuments);

  useEffect(() => setExistingDocuments(initialDocuments), [initialDocuments]);

  const handleDeleteValidatorEvidence = async (documentId) => {
    try {
      await deleteValidatorEvidence(project.project_id, documentId);
      setExistingDocuments((current) => ({
        ...current,
        evidencia_reporte_validador: current.evidencia_reporte_validador.filter((document) => document.id !== documentId),
      }));
    } catch (error) {
      setErrorMessage(error.response?.data?.error || 'No fue posible eliminar la evidencia.');
    }
  };

  const handleSubmit = async (values, { setSubmitting }) => {
    setErrorMessage('');

    try {
      const payload = prepareUpdatePayload(values);
      const response = isEditMode
        ? await updateProject(project.project_id, payload)
        : await createProject(payload);
      const projectId = project.project_id
        || response.data?.project_id
        || response.data?.project?.project_id;

      if (!projectId) {
        throw new Error('El servidor no devolvió el identificador del proyecto.');
      }

      await uploadNewDocuments(projectId, values);
      await onSubmit?.();
    } catch (error) {
      console.error('Error al guardar el proyecto:', error);
      const detail = error.response?.data?.detail
        || error.response?.data?.error
        || error.response?.data?.message
        || Object.values(error.response?.data || {}).flat()[0]
        || error.message;
      setErrorMessage(typeof detail === 'string' ? detail : 'No fue posible guardar el proyecto.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Formik initialValues={initialValues} enableReinitialize onSubmit={handleSubmit}>
      {({ dirty, isSubmitting, setFieldValue, values }) => {
        const requestClose = () => dirty ? setConfirmExitOpen(true) : onClose();

        return (
          <>
            <Dialog
              open={open}
              onClose={requestClose}
              fullWidth
              maxWidth="xl"
              slotProps={{ paper: { className: styles.dialog } }}
            >
              <DialogTitle className={styles.header}>
                {isEditMode ? `Editar proyecto ${project.project_id || ''}` : 'Registrar proyecto'}
                <IconButton
                  aria-label="Cerrar"
                  onClick={requestClose}
                  className={styles.closeButton}
                >
                  <CloseIcon />
                </IconButton>
              </DialogTitle>
            <DialogContent dividers className={styles.content}>
              {errorMessage && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage}</Alert>}
              <ProjectForm
                adminMode
                showValidatorEvidence={isEditMode}
                confirmationTitle="¿Actualizar este proyecto?"
                confirmationMessage="Se guardarán los cambios, bloqueos, retroalimentación y documentos nuevos del proyecto. Los anexos existentes se conservarán."
                confirmationLabel="Sí, actualizar"
                existingDocuments={existingDocuments}
                onDeleteValidatorEvidence={handleDeleteValidatorEvidence}
                formId={FORM_ID}
                isSubmitting={isSubmitting}
                setFieldValue={setFieldValue}
                showSubmitButton={false}
                values={values}
              />
            </DialogContent>
            <DialogActions className={styles.actions}>
              <Button onClick={requestClose} disabled={isSubmitting}>Cancelar</Button>
              <Button form={FORM_ID} type="submit" variant="contained" disabled={isSubmitting}>
                {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
              </Button>
            </DialogActions>
            </Dialog>
            <ConfirmActionDialog
              danger
              open={confirmExitOpen}
              onClose={() => setConfirmExitOpen(false)}
              onConfirm={() => {
                setConfirmExitOpen(false);
                onClose();
              }}
              title="¿Salir sin guardar?"
              message="Los cambios realizados en este proyecto se perderán."
              confirmLabel="Salir sin guardar"
              cancelLabel="Seguir editando"
            />
          </>
        );
      }}
    </Formik>
  );
};

export default ProjectDialog;
