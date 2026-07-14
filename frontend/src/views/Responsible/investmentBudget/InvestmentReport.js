'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getInvestmentProject } from '@/shared/api/investmentApi';
import styles from './InvestmentReport.module.css';

const imgBasePath = "/img/pdf/";
const imgLogos = "/img/pdf/logos/";

const ProjectReportReact = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Efecto para obtener los datos del proyecto desde la API
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await getInvestmentProject(projectId);
        setProject(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching project:', error);
        setError('Error al cargar los datos del proyecto');
        setLoading(false);
      }
    };

    fetchProject();
  }, [projectId]);

  const handlePrint = () => {
    alert(
      "Por favor, configure las siguientes opciones en el panel de impresión:\n\n" +
      "Destino: Guardar como PDF\n" +
      "Tamaño del papel: Letter\n" +
      "Escala: Personalizado (118)"
    );
    window.print();
  };

  if (loading) {
    return <div>Cargando datos del proyecto...</div>;
  }

  if (error) {
    return <div>{error}</div>;
  }

  // Aplicar formato de números con separadores de miles
  const formatNumberWithCommas = (number) => {
    return number.toLocaleString('en-US');
  };

  return (
    <div className={styles.projectReport}>
      <div className={styles.reportContainer}>
        <button className={styles.printButton} onClick={handlePrint}>Descarga</button>
        <img src={`${imgBasePath}estrella_pdf.png`} alt="Decorative Star" className={styles.sideImage} />
        <div className={styles.rectanglePdf}>
          <div className={styles.rectangleContent}>
            <div className={styles.section}>
              <span className={styles.label}>Inversión Estimada: </span>
              <span className={styles.valueInversionEstimada}>
                ${formatNumberWithCommas(Number(project.inversion_presupuestada))}
              </span>
            </div>

            <div className={styles.beneficiariosSection}>
              <div className={styles.inlineSection}>
                <img src={`${imgBasePath}benificiarios.png`} alt="Beneficiarios" className={styles.imageBeneficiarios} />
                <div className={styles.beneficiariosNumber}>
                  <span className={styles.valueNumBe}>
                    {formatNumberWithCommas(Number(project.numero_beneficiarios))}
                  </span>
                  <span className={styles.labelNumBe}>Personas</span>
                </div>
              </div>
              <div className={styles.section}>
                <span className={styles.labelTxtBene}>Beneficiarios</span>
              </div>
            </div>

            <div className={styles.beneficiariosSection}>
              <div className={styles.inlineSection}>
                <img src={`${imgBasePath}prioridad.png`} alt="Beneficiarios" className={styles.imageBeneficiarios} />
                <div className={styles.beneficiariosNumber}>
                  <span className={styles.valueNumBe}>{project.prioridad}</span>
                </div>
              </div>
              <div className={styles.section}>
                <span className={styles.labelTxtBene}>Prioridad</span>
              </div>
            </div>

            <div className={styles.beneficiariosSection}>
              <div className={styles.inlineSection}>
                <p className={styles.inlineLabel}>
                  Cobertura: <span className={styles.inlineValue}>{project.cobertura}</span>
                </p>
              </div>
              <div className={styles.section}>
                {project.cobertura === 'Regional' && (
                  <div className={styles.value}>
                    {Array.isArray(project.regiones)
                      ? project.regiones.map((region, index) => (
                        <div key={index}>{region}</div>
                      ))
                      : typeof project.regiones === 'string'
                        ? project.regiones.split(',').map((region, index) => (
                          <div key={index}>{region}</div>
                        ))
                        : null}
                  </div>
                )}
                {project.cobertura === 'Municipal' && (
                  <div className={styles.value}>
                    {Array.isArray(project.municipios)
                      ? project.municipios.map((municipio, index) => (
                        <div key={index}>{municipio}</div>
                      ))
                      : typeof project.municipios === 'string'
                        ? project.municipios.split(',').map((municipio, index) => (
                          <div key={index}>{municipio}</div>
                        ))
                        : null}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

        <div className={styles.mainContainer}>
          <div className={styles.projectName}>
            <span className={styles.valueProjectName}>{project.nombre_proyecto}</span>
          </div>
          <div className={styles.projectContainer}>
            <div className={styles.textContainer}>
              <div className={styles.section}>
                <span className={styles.labelContainer}>Descripción del Proyecto</span>
                <span className={styles.valueContainer}>{project.descripcion_proyecto}</span>
              </div>
              <div className={styles.section}>
                <span className={styles.labelContainer}>Situación Actual</span>
                <span className={styles.valueContainer}>{project.situacion_actual}</span>
              </div>
            </div>
            <div className={styles.imageContainer}>
              <div className={styles.secretariatLogo}>
                <img
                  src={`${imgLogos}${project.dependencia}.png`}
                  alt="Logo de secretaria"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className={styles.investmentImage}>
                <img src={`${imgBasePath}inver.png`} alt="Proyecto" />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.footerPdf}>
          <img src={`${imgBasePath}footer_pdf.png`} alt="Footer" className={styles.footerImage} />
        </div>

        <div className={styles.dependencyName}>
          <p>{project.dependencia}</p>
        </div>

        <img src={`${imgBasePath}pajaro.png`} alt="Decorative pajaro" className={styles.sideImagePajaro} />
      </div>
    </div>
  );
};

export default ProjectReportReact;
