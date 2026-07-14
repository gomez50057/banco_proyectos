'use client';

import React from 'react';
import { useDropzone } from 'react-dropzone';
import { ErrorMessage } from 'formik';
import { PROJECT_DOCUMENT_FIELDS } from '@/features/projects/projectFormConfig';
import styles from '@/views/Client/componentsForm/FormStyles.module.css';

const DocumentUploadSection = ({ applies, existingDocuments = {}, handleApplyChange, values, setFieldValue }) => {
  const handleDrop = (acceptedFiles, field) => {
    setFieldValue(field, [...(values[field] || []), ...acceptedFiles]); // Añadir los archivos seleccionados al estado de Formik
  };

  const handleRemoveFile = (field, fileIndex) => {
    const updatedFiles = values[field].filter((_, index) => index !== fileIndex);
    setFieldValue(field, updatedFiles); // Actualizar la lista de archivos
  };

  return (
    <div className={styles.rentabilidad}>
      <p>Si cuentas con documentos complementarios para tu proyecto, anéxalos en el campo correspondiente. Solo se permiten archivos en formato PDF, XLSX, JPEG, DWG, MP4 y KML. Además, el tamaño total de los archivos adjuntos no debe exceder los 250 MB por envío. Asegúrate de que los documentos cumplan con estos requisitos para evitar problemas al cargar el formulario. Si tus archivos superan este límite, te recomendamos reducir el tamaño de tus archivos antes de adjuntarlos.</p>
      {PROJECT_DOCUMENT_FIELDS.map(({ label, field }) => (
        <div key={field} className={styles.cargaDocumentacion}>
          <div className={styles.textAplica}>
            <label>{label}</label>
            <div className={styles.checkAplica}>
              <label>
                <input type="checkbox" checked={applies[field]} onChange={() => handleApplyChange(field)} />
                <span className={styles.customCheckbox}></span>
                Aplica
              </label>
              <label>
                <input type="checkbox" checked={!applies[field]} onChange={() => handleApplyChange(field)} />
                <span className={styles.customCheckbox}></span>
                No Aplica
              </label>
            </div>
          </div>

          {applies[field] && (
            <div className={styles.fileInputGroup}>
              <DropzoneField field={field} handleDrop={handleDrop} handleRemoveFile={handleRemoveFile} values={values} />
              {existingDocuments[field]?.length > 0 && (
                <div>
                  <strong>Documentos guardados:</strong>
                  <ul>
                    {existingDocuments[field].map((document, index) => {
                      const url = document.file || document.url;
                      const name = document.name || document.nombre || url?.split('/').pop() || `Documento ${index + 1}`;

                      return (
                        <li key={document.id || url || index}>
                          {url ? (
                            <a href={url} target="_blank" rel="noopener noreferrer">{name}</a>
                          ) : name}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
          <ErrorMessage name={field} component="div" className={styles.error} />
        </div>
      ))}
    </div>
  );
};

const DropzoneField = ({ field, handleDrop, handleRemoveFile, values }) => {
  const { getRootProps, getInputProps } = useDropzone({
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'image/jpeg': ['.jpeg'],
      'image/vnd.dwg': ['.dwg'],
      'video/mp4': ['.mp4'],
      'application/vnd.google-earth.kml+xml': ['.kml'], 
    },
    multiple: true,
    onDrop: (acceptedFiles) => handleDrop(acceptedFiles, field),
  });

  return (
    <div {...getRootProps({ className: styles.dropzone })}>
      <input {...getInputProps()} />
      <p>Arrastra y suelta algunos archivos aquí, o haz clic para seleccionar archivos</p>
      {values[field] && values[field].length > 0 && (
        <ul>
          {values[field].map((file, index) => (
            <li key={index}>
              {file.name}
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleRemoveFile(field, index);
                }}
              >
                Eliminar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default DocumentUploadSection;
