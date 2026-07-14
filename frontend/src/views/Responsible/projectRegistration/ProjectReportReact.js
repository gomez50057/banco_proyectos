'use client';

import styles from './ProjectReportReact.module.css';
// Archivo: src/pages/Responsible/ProjectReportReact.js
import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { getProject } from '@/shared/api/projectsApi';
import { downloadElementPdf } from '@/shared/pdf/downloadHtmlPdf';
const imgBasePath = "/img/pdf/";
const hasValue = (value) => value !== null && value !== undefined && String(value).trim() !== '';
const hasNumber = (value) => hasValue(value) && Number.isFinite(Number(value));
const formatNumber = (value) => Number(value).toLocaleString('es-MX');

// Corrección del ícono de marcador de Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png'
});

const ProjectReportReact = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const mapRef = useRef();
  const reportRef = useRef();

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await getProject(projectId);
        setProject(response.data);
      } catch (error) {
        console.error('Error fetching project:', error);
      }
    };
    fetchProject();
  }, [projectId]);

  useEffect(() => {
    if (mapRef.current) {
      const attributionControl = mapRef.current.querySelector('.leaflet-control-attribution');
      if (attributionControl) {
        attributionControl.style.display = 'none';
      }
    }
  }, [mapRef]);

  if (!project) {
    return <div>Loading...</div>;
  }

  const latitude = Number(project.latitud);
  const longitude = Number(project.longitud);
  const hasLocation = Number.isFinite(latitude) && Number.isFinite(longitude) && latitude !== 0 && longitude !== 0;
  const position = hasLocation ? [latitude, longitude] : null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadElementPdf(reportRef.current, `proyecto-${projectId}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className={styles.projectReport}>
      <div className={styles.reportContainer} ref={reportRef}>
        <button className={styles.printButton} onClick={handleDownload} disabled={downloading} data-html2canvas-ignore>
          {downloading ? 'Generando…' : 'Descargar PDF'}
        </button>
        <img src={`${imgBasePath}estrella_pdf.png`} alt="Decorative Star" className={styles.sideImage} />
        <div className={styles.rectanglePdf}>
          <div className={styles.rectangleContent}>
            {hasNumber(project.inversion_total) && <div className={styles.section}>
              <span className={styles.label}>Inversión Estimada: </span>
              <span className={styles.valueInversionEstimada}> ${formatNumber(project.inversion_total)}</span>
            </div>}
            {hasValue(project.region) && <div className={styles.inlineSection}>
              <span className={styles.label}>Región: </span>
              <span className={styles.value}>{project.region}</span>
            </div>}
            {hasValue(project.municipio) && <div className={styles.section}>
              <span className={styles.label}>Municipio: </span>
              <span className={styles.value}>{project.municipio}</span>
            </div>}
            {hasNumber(project.beneficiarios) && <div className={styles.beneficiariosSection}>
              <div className={styles.inlineSection}>
                <img src={`${imgBasePath}benificiarios.png`} alt="Beneficiarios" className={styles.imageBeneficiarios} />
                <div className={styles.beneficiariosNumber}>
                  <span className={styles.valueNumBe}> {formatNumber(project.beneficiarios)}</span>
                  <span className={styles.labelNumBe}>Personas</span>
                </div>
              </div>
              <div className={styles.section}>
                <span className={styles.labelTxtBene}>Beneficiarios</span>
              </div>
            </div>}

            {hasValue(project.sector) && <div className={styles.beneficiariosSection}>
              <div className={styles.inlineSection}>
                {/* <img src={`${imgBasePath}${project.sector}.png`} alt="Sector" className={styles.imageBeneficiarios} /> */}
                <div className={styles.beneficiariosNumber}>
                  <span className={styles.labelSector}>Sector</span>
                  <span className={styles.valueSector}>{project.sector}</span>
                </div>
              </div>
            </div>}

            <div className={styles.mapContainer} ref={mapRef}>
              {hasLocation ? <MapContainer center={position} zoom={30} style={{ height: "200px", width: "100%", borderRadius: "0px 0px 40px 0px" }} zoomControl={false} whenCreated={map => map.attributionControl.setPrefix('')}>
                <TileLayer
                  url="https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
                  subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
                />
                <Marker position={position}>
                  <Popup>
                    {project.nombre_proyecto}
                  </Popup>
                </Marker>
              </MapContainer> : <div style={{ height: 200, display: 'grid', placeItems: 'center', fontWeight: 700 }}>Sin ubicación</div>}
            </div>

          </div>
        </div>

        <div className={styles.mainContainer}>
          {hasValue(project.nombre_proyecto) && <div className={styles.projectName}>
            <span className={styles.valueProjectName}>{project.nombre_proyecto}</span>
          </div>}
          <div className={styles.projectContainer}>
            <div className={styles.textContainer}>
              {hasValue(project.descripcion) && <div className={styles.section}>
                <span className={styles.labelContainer}>Descripción del Proyecto</span>
                <span className={styles.valueContainer}>{project.descripcion}</span>
              </div>}
              {hasValue(project.situacion_sin_proyecto) && <div className={styles.section}>
                <span className={styles.labelContainer}>Situación Actual</span>
                <span className={styles.valueContainer}>{project.situacion_sin_proyecto}</span>
              </div>}
            </div>
            <div className={styles.imageContainer}>
              <img src={`${imgBasePath}hometxt.png`} alt="Proyecto" className={styles.projectImage} />
              <img src={`${imgBasePath}inver.png`} alt="Proyecto" className={styles.projectImage} />
            </div>
          </div>
        </div>

        <div className={styles.footerPdf}>
          <img src={`${imgBasePath}footer_pdf.png`} alt="Footer" className={styles.footerImage} />
        </div>
        <img src={`${imgBasePath}pajaro.png`} alt="Decorative pajaro" className={styles.sideImagePajaro} />
      </div>
    </div>
  );
};

export default ProjectReportReact;
