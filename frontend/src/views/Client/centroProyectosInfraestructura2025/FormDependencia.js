'use client';

import React, { useState } from 'react';
import { Formik } from 'formik';
import ProjectForm from '@/features/projects/components/ProjectForm';
import validationSchemaStep from './validationSchemaStep';
import ProjectCreationModal from '../componentsForm/ProjectCreationModal';
import Cookies from 'js-cookie';
import { fieldLabels } from '../../../utils';
import ErrorIcon from '@mui/icons-material/Error';
import { createInfrastructureProject, uploadInfrastructureProjectDocument } from '@/shared/api/infrastructureApi';
import {
  PROJECT_DOCUMENT_FIELDS,
  createProjectFormValues,
  withoutProjectDocuments,
} from '@/features/projects/projectFormConfig';
import styles from '../componentsForm/FormStyles.module.css';

const FormDependencia = () => {
  const [modalIsOpen, setModalIsOpen] = useState(false);
  const [generatedId, setGeneratedId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');


  // Manejo de la presentación de datos
  const handleSubmit = async (values, { setSubmitting, resetForm, setErrors }) => {
    console.log('Iniciando handleSubmit'); // Log inicial
    console.log('Datos del formulario:', values); // Datos enviados
    setErrorMessage(''); // Limpiar cualquier mensaje de error previo

    try {
      const csrfToken = Cookies.get('csrftoken');
      console.log('Token CSRF:', csrfToken);

      // Enviar la información del proyecto (sin archivos) al endpoint principal.
      const response = await createInfrastructureProject(withoutProjectDocuments(values), {
        headers: {
          'X-CSRFToken': csrfToken,
          'Content-Type': 'application/json',
        },
        withCredentials: true,
      });

      console.log('Respuesta del servidor:', response.data);
      const projectId = response.data.project_id;
      setGeneratedId(projectId);

      // Por cada campo de documento, recorrer la lista de archivos y subir cada uno
      for (const doc of PROJECT_DOCUMENT_FIELDS) {
        const files = values[doc.field];
        if (files && files.length > 0) {
          for (const file of files) {
            // Crear FormData para el archivo actual
            const formData = new FormData();
            formData.append('document_type', doc.type);
            formData.append('file', file);
            
            // Realizar la petición de subida
            await uploadInfrastructureProjectDocument(projectId, formData, {
              headers: {
                'Content-Type': 'multipart/form-data',
                'X-CSRFToken': csrfToken,
              },
              withCredentials: true,
            });
          }
        }
      }

      // Mostrar modal de éxito y reiniciar el formulario
      setModalIsOpen(true);

      resetForm();
    } catch (error) {
      // Determinamos si hay respuesta del servidor y capturamos el mensaje de error
      let errorMsg = 'Formulario no enviado. Valida que todos los campos estén llenos y tu conexión a internet.';
      if (error.response) {
        if (error.response.data && typeof error.response.data === 'object') {
          // Si es un objeto, mostramos los errores del servidor detalladamente
          errorMsg = `Error al enviar el formulario: ${JSON.stringify(error.response.data)}`;
        } else {
          // Si es un string, lo mostramos directamente
          errorMsg = `Error al enviar el formulario: ${error.response.data}`;
        }
      } else {
        errorMsg = `Error al enviar el formulario: ${error.message}`;
      }
      // Mostramos el mensaje de error al usuario
      setErrorMessage(errorMsg);

      setErrors({
        general: (
          <div>
            <ErrorIcon style={{ color: 'red', marginRight: '5px' }} />
            {errorMsg}
          </div>
        ),
      });
    } finally {
      console.log('Finalizando handleSubmit');
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setModalIsOpen(false);
    window.location.href = '/';
  };

  // Pasamos las funciones y valores a Formulario
  return (
    <div className={styles.formularioContainer}>
      <div className={styles.banner}>
        <h1>Centro Proyectos Infraestructura 2025</h1>
      </div>
      <Formik
        initialValues={createProjectFormValues()}
        validationSchema={validationSchemaStep}
        onSubmit={(values, actions) => {
          console.log('Formulario enviado:', values);
          handleSubmit(values, actions);
        }}
      >
        {({ isSubmitting, setFieldValue, values, errors, isValid, touched }) => {
          return (
            <div>
              {/* Renderiza el formulario principal */}
              <ProjectForm
                setFieldValue={setFieldValue}
                values={values}
                isSubmitting={isSubmitting}
              />

              {/* Bloque para mostrar errores generales */}
              {Object.keys(errors).length > 0 && touched && !isValid && (
                <div className={styles.errorSummary}>
                  <ErrorIcon style={{ color: 'red', marginRight: '5px' }} />
                  <p>Por favor, revisa el formulario. Los siguientes campos tienen errores:</p>
                  <ul>
                    {Object.keys(errors).map((field) => (
                      <li key={field} className={styles.errorItem}>
                        {fieldLabels[field] || field}: {errors[field]}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Mostrar errores generales si existen */}
              {errors.general && (
                <div className={styles.errorMessage}>
                  <ErrorIcon style={{ color: 'red', marginRight: '5px' }} />
                  {errors.general}
                </div>
              )}
              {errorMessage && <div className={styles.errorMessage}>{errorMessage}</div>}
            </div>
          );
        }}
      </Formik>

      <ProjectCreationModal isOpen={modalIsOpen} onRequestClose={closeModal} projectId={generatedId} />
    </div>
  );
};

export default FormDependencia;
