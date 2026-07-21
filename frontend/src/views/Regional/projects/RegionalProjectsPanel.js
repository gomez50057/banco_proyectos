'use client';

import React, { useEffect, useMemo, useState } from 'react';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ArchiveIcon from '@mui/icons-material/Archive';
import DescriptionIcon from '@mui/icons-material/Description';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PlaceIcon from '@mui/icons-material/Place';
import SearchIcon from '@mui/icons-material/Search';
import { saveAs } from 'file-saver';
import NavbarLogin from '@/components/NavbarLogin';
import { useAuth } from '@/hooks/useAuth';
import {
  getAdminProjectsTable,
  getAllProjects,
  getProject,
  getPublicProjectsTable,
} from '@/shared/api/projectsApi';
import { normalizeProjectStatus } from '@/shared/projectStatus';
import { normalizeArrayResponse, sortByNewest } from '@/shared/utils/normalizeApiResponse';
import {
  collectProjectAttachments,
  getProjectTerritories,
  getUserTerritoryAccess,
  projectMatchesTerritoryAccess,
} from '@/shared/utils/regionalAccess';
import { normalizeTerritoryText } from '@/shared/constants/hidalgoRegions';
import { downloadHtmlPdf } from '@/shared/pdf/downloadHtmlPdf';
import styles from './RegionalProjectsPanel.module.css';

const SUMMARY_FIELDS = [
  ['ID', 'project_id'],
  ['Fecha de registro', 'fecha_registro'],
  ['Estatus', 'estatus'],
  ['Sector', 'sector'],
  ['Tipo de proyecto', 'tipo_proyecto'],
  ['Impacto', 'impacto'],
  ['Tipo de entidad', 'tipo_entidad'],
  ['Dependencia', 'dependencia'],
  ['Organismo', 'organismo'],
  ['Ayuntamiento', 'municipio_ayuntamiento'],
  ['Unidad responsable', 'unidad_responsable'],
  ['Región', 'region'],
  ['Municipio', 'municipio'],
  ['Localidad', 'localidad'],
  ['Barrio/Colonia', 'barrio_colonia'],
  ['Tipo de localidad', 'tipo_localidad'],
  ['Inversión federal', 'inversion_federal', 'moneyOptional'],
  ['Inversión estatal', 'inversion_estatal', 'moneyOptional'],
  ['Inversión municipal', 'inversion_municipal', 'moneyOptional'],
  ['Inversión otros', 'inversion_otros', 'moneyOptional'],
  ['Inversión total', 'inversion_total', 'money'],
  ['Beneficiarios', 'beneficiarios', 'number'],
];

const numberFormatter = new Intl.NumberFormat('es-MX', {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

const textEncoder = new TextEncoder();

let crcTable;

const getCrcTable = () => {
  if (crcTable) return crcTable;
  crcTable = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let crc = index;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    crcTable[index] = crc >>> 0;
  }
  return crcTable;
};

const crc32 = (bytes) => {
  const table = getCrcTable();
  let crc = 0xffffffff;
  for (const byte of bytes) crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const writeUint16 = (view, offset, value) => {
  view.setUint16(offset, value, true);
  return offset + 2;
};

const writeUint32 = (view, offset, value) => {
  view.setUint32(offset, value, true);
  return offset + 4;
};

const zipStore = (files) => {
  const now = new Date();
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach(({ name, content }) => {
    const nameBytes = textEncoder.encode(name);
    const contentBytes = content instanceof Uint8Array ? content : textEncoder.encode(String(content));
    const checksum = crc32(contentBytes);
    const local = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(local.buffer);
    let localOffset = 0;
    localOffset = writeUint32(localView, localOffset, 0x04034b50);
    localOffset = writeUint16(localView, localOffset, 20);
    localOffset = writeUint16(localView, localOffset, 0);
    localOffset = writeUint16(localView, localOffset, 0);
    localOffset = writeUint16(localView, localOffset, dosTime);
    localOffset = writeUint16(localView, localOffset, dosDate);
    localOffset = writeUint32(localView, localOffset, checksum);
    localOffset = writeUint32(localView, localOffset, contentBytes.length);
    localOffset = writeUint32(localView, localOffset, contentBytes.length);
    localOffset = writeUint16(localView, localOffset, nameBytes.length);
    localOffset = writeUint16(localView, localOffset, 0);
    local.set(nameBytes, localOffset);
    localParts.push(local, contentBytes);

    const central = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(central.buffer);
    let centralOffset = 0;
    centralOffset = writeUint32(centralView, centralOffset, 0x02014b50);
    centralOffset = writeUint16(centralView, centralOffset, 20);
    centralOffset = writeUint16(centralView, centralOffset, 20);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, dosTime);
    centralOffset = writeUint16(centralView, centralOffset, dosDate);
    centralOffset = writeUint32(centralView, centralOffset, checksum);
    centralOffset = writeUint32(centralView, centralOffset, contentBytes.length);
    centralOffset = writeUint32(centralView, centralOffset, contentBytes.length);
    centralOffset = writeUint16(centralView, centralOffset, nameBytes.length);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint32(centralView, centralOffset, 0);
    centralOffset = writeUint32(centralView, centralOffset, offset);
    central.set(nameBytes, centralOffset);
    centralParts.push(central);
    offset += local.length + contentBytes.length;
  });

  const centralSize = centralParts.reduce((size, part) => size + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  let endOffset = 0;
  endOffset = writeUint32(endView, endOffset, 0x06054b50);
  endOffset = writeUint16(endView, endOffset, 0);
  endOffset = writeUint16(endView, endOffset, 0);
  endOffset = writeUint16(endView, endOffset, files.length);
  endOffset = writeUint16(endView, endOffset, files.length);
  endOffset = writeUint32(endView, endOffset, centralSize);
  endOffset = writeUint32(endView, endOffset, offset);
  writeUint16(endView, endOffset, 0);

  const output = new Uint8Array(offset + centralSize + end.length);
  let outputOffset = 0;
  [...localParts, ...centralParts, end].forEach((part) => {
    output.set(part, outputOffset);
    outputOffset += part.length;
  });
  return output;
};

const fetchProjectsForMunicipalPanel = async () => {
  const requests = [
    { source: 'admin', request: getAdminProjectsTable },
    { source: 'list', request: getAllProjects },
    { source: 'public', request: getPublicProjectsTable },
  ];

  let lastError = null;

  for (const { source, request } of requests) {
    try {
      const response = await request();
      return {
        source,
        rows: normalizeArrayResponse(response.data),
      };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
};

const formatValue = (value, fallback = 'N/A') => {
  if (Array.isArray(value)) return value.filter(Boolean).join(', ') || fallback;
  if (value === null || value === undefined || value === '') return fallback;
  return String(value);
};

const isNoAplica = (value) => normalizeTerritoryText(formatValue(value)) === 'no aplica';

const toNumber = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(String(value).replace(/,/g, ''));
  return Number.isFinite(number) ? number : null;
};

const formatNumberValue = (value, fallback = 'N/A') => {
  const number = toNumber(value);
  return number === null ? fallback : numberFormatter.format(number);
};

const formatSummaryValue = (value, format) => {
  if (format === 'moneyOptional') {
    const number = toNumber(value);
    return !number ? 'No se considera' : `$${numberFormatter.format(number)}`;
  }
  if (format === 'money') return `$${formatNumberValue(value)}`;
  if (format === 'number') return formatNumberValue(value);
  return formatValue(value);
};

const getProjectId = (project) => (
  project?.project_id || project?.id || project?.folio || project?.pk || 'N/A'
);

const getDocumentUrl = (url) => {
  if (!url || /^https?:\/\//i.test(url)) return url;
  const origin = (process.env.NEXT_PUBLIC_API_ORIGIN || '').replace(/\/$/, '');
  return origin ? `${origin}/${String(url).replace(/^\//, '')}` : url;
};

const getProjectMunicipality = (project) => {
  const territories = getProjectTerritories(project);
  return territories.municipalities.join(', ') || formatValue(project?.municipio_ayuntamiento);
};

const matchesSearch = (project, query) => {
  const normalizedQuery = normalizeTerritoryText(query);
  if (!normalizedQuery) return true;

  return [
    getProjectId(project),
    project?.nombre_proyecto,
  ].some((value) => normalizeTerritoryText(value).includes(normalizedQuery));
};

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const safeFileName = (value) => String(value || 'proyecto')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9._-]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 90) || 'proyecto';

const buildProjectSheetHtml = (project) => {
  const rows = SUMMARY_FIELDS
    .filter(([, field]) => !isNoAplica(project[field]))
    .map(([label, field, format]) => `
      <tr>
        <th>${escapeHtml(label)}</th>
        <td>${escapeHtml(formatSummaryValue(project[field], format))}</td>
      </tr>
    `)
    .join('');

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Ficha ${escapeHtml(getProjectId(project))}</title>
  <style>
    @page { size: letter; margin: 16mm; }
    body { box-sizing: border-box; width: 8.5in; min-height: 11in; padding: 16mm; font-family: Arial, sans-serif; color: #252525; margin: 0; }
    header { display: flex; justify-content: space-between; align-items: center; border-bottom: 4px solid #691b32; padding-bottom: 14px; margin-bottom: 18px; }
    img { height: 54px; }
    .badge { background: #691b32; color: #fff; padding: 8px 12px; border-radius: 6px; font-weight: 700; }
    h1 { color: #691b32; font-size: 24px; margin: 0 0 8px; }
    .desc { line-height: 1.45; margin: 0 0 18px; }
    h2 { color: #691b32; font-size: 15px; margin: 20px 0 8px; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; vertical-align: top; font-size: 12px; }
    th { width: 32%; background: #f4efe6; color: #691b32; }
    footer { margin-top: 24px; border-top: 2px solid #bc955b; padding-top: 8px; color: #666; font-size: 11px; }
  </style>
</head>
<body>
  <header>
    <img src="${window.location.origin}/img/hometxt.png" alt="Banco de Proyectos Hidalgo" />
    <div class="badge">${escapeHtml(getProjectId(project))}</div>
  </header>
  <h1>${escapeHtml(formatValue(project.nombre_proyecto, 'Proyecto sin nombre'))}</h1>
  <p class="desc">${escapeHtml(formatValue(project.descripcion, 'Sin descripción disponible'))}</p>
  <h2>Datos generales</h2>
  <table>${rows}</table>
  <h2>Objetivos del proyecto</h2>
  <p class="desc">${escapeHtml(formatValue(project.objetivos))}</p>
  <footer>Sistema Estatal de Inversión Pública - Banco de Proyectos Hidalgo</footer>
</body>
</html>`;
};

export const openProjectSheetPdf = (project) => downloadHtmlPdf(
  buildProjectSheetHtml(project),
  `ficha-${safeFileName(getProjectId(project))}.pdf`,
);

const downloadProjectZip = async (project, attachments) => {
  const projectId = safeFileName(getProjectId(project));
  const files = [{ name: `ficha-${projectId}.html`, content: buildProjectSheetHtml(project) }];
  const downloadableAttachments = attachments.filter((attachment) => attachment.url);
  const downloaded = await Promise.all(downloadableAttachments.map(async (attachment, index) => {
    const response = await fetch(attachment.url);
    if (!response.ok) throw new Error(`No se pudo descargar ${attachment.name}`);
    return {
      name: `archivos/${index + 1}-${safeFileName(attachment.name)}`,
      content: new Uint8Array(await response.arrayBuffer()),
    };
  }));

  saveAs(new Blob([zipStore([...files, ...downloaded])], { type: 'application/zip' }), `proyecto-${projectId}.zip`);
};

export default function RegionalProjectsPanel() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [projectDetails, setProjectDetails] = useState({});

  const access = useMemo(() => getUserTerritoryAccess(user), [user]);

  useEffect(() => {
    let isActive = true;

    const loadProjects = async () => {
      if (!access.municipalities.length) {
        setProjects([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const { rows } = await fetchProjectsForMunicipalPanel();
        if (!isActive) return;

        const filteredRows = sortByNewest(rows).filter((project) => (
          projectMatchesTerritoryAccess(project, access)
        ));

        setProjects(filteredRows.map((project) => ({
          ...project,
          estatus: normalizeProjectStatus(project.estatus),
        })));
        setSelectedProjectId(filteredRows[0] ? getProjectId(filteredRows[0]) : null);
      } catch (requestError) {
        if (!isActive) return;
        console.error('Error loading municipal projects:', requestError);
        setError('No se pudieron cargar los proyectos del panel municipal.');
      } finally {
        if (isActive) setLoading(false);
      }
    };

    loadProjects();

    return () => {
      isActive = false;
    };
  }, [access]);

  const visibleProjects = useMemo(() => (
    projects.filter((project) => matchesSearch(project, search))
  ), [projects, search]);

  const selectedProject = useMemo(() => (
    (() => {
      const row = visibleProjects.find((project) => getProjectId(project) === selectedProjectId)
        || visibleProjects[0]
        || null;
      if (!row) return null;
      return { ...row, ...(projectDetails[getProjectId(row)] || {}) };
    })()
  ), [projectDetails, selectedProjectId, visibleProjects]);

  useEffect(() => {
    const projectId = selectedProject ? getProjectId(selectedProject) : null;
    if (!projectId || projectDetails[projectId]) return;

    let isActive = true;
    getProject(projectId)
      .then((response) => {
        if (isActive) {
          setProjectDetails((current) => ({
            ...current,
            [projectId]: response.data,
          }));
        }
      })
      .catch(() => {});

    return () => {
      isActive = false;
    };
  }, [projectDetails, selectedProject]);

  const selectedAttachments = useMemo(() => (
    selectedProject ? collectProjectAttachments(selectedProject) : []
  ), [selectedProject]);
  const selectedValidatorEvidence = selectedProject?.evidencia_reporte_validador || [];

  return (
    <>
      <NavbarLogin />
      <main className={styles.shell}>
        <section className={styles.headerBand}>
          <div>
            <p className={styles.eyebrow}>Panel municipal</p>
            <h1>Proyectos cargados</h1>
            <p className={styles.scope}>
              {access.municipalityName ? `Municipio: ${access.municipalityName}` : 'Municipio no definido'}
            </p>
          </div>
          <div className={styles.stats}>
            <span>
              <strong>{projects.length}</strong>
              Proyectos
            </span>
          </div>
        </section>

        <section className={styles.toolbar}>
          <label className={styles.searchBox}>
            <SearchIcon fontSize="small" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por ID o nombre del proyecto"
            />
          </label>
        </section>

        {error && <div className={styles.errorBox}>{error}</div>}

        {!loading && access.source === 'sin-alcance' && (
          <div className={styles.emptyState}>
            No se encontró municipio asignado para este usuario.
          </div>
        )}

        {loading ? (
          <div className={styles.loading}>Cargando proyectos...</div>
        ) : (
          <section className={styles.contentGrid}>
            <div className={styles.projectList} aria-label="Proyectos disponibles">
              {visibleProjects.length ? visibleProjects.map((project) => {
                const projectId = getProjectId(project);
                const isSelected = selectedProject && getProjectId(selectedProject) === projectId;

                return (
                  <button
                    key={projectId}
                    type="button"
                    className={`${styles.projectCard} ${isSelected ? styles.projectCardActive : ''}`}
                    onClick={() => setSelectedProjectId(projectId)}
                  >
                    <span className={styles.projectMeta}>
                      <CalendarMonthIcon fontSize="small" />
                      {formatValue(project.fecha_registro)}
                    </span>
                    <strong>{formatValue(project.nombre_proyecto, 'Proyecto sin nombre')}</strong>
                    <span className={styles.projectLocation}>
                      <PlaceIcon fontSize="small" />
                      {getProjectMunicipality(project)}
                    </span>
                    <span className={styles.projectDescription}>
                      {formatValue(project.descripcion, 'Sin descripción disponible')}
                    </span>
                    <span className={styles.statusPill}>{formatValue(normalizeProjectStatus(project.estatus))}</span>
                  </button>
                );
              }) : (
                <div className={styles.emptyState}>
                  No hay proyectos para el municipio asignado.
                </div>
              )}
            </div>

            <article className={styles.detailPanel}>
              {selectedProject ? (
                <>
                  <header className={styles.detailHeader}>
                    <div>
                      <p className={styles.eyebrow}>Ficha del proyecto</p>
                      <h2>{formatValue(selectedProject.nombre_proyecto, 'Proyecto sin nombre')}</h2>
                      <p className={styles.headerDescription}>
                        {formatValue(selectedProject.descripcion, 'Sin descripción disponible')}
                      </p>
                    </div>
                    <div className={styles.headerActions}>
                      <span className={styles.idBadge}>{getProjectId(selectedProject)}</span>
                      <button
                        type="button"
                        className={styles.downloadButton}
                        onClick={() => openProjectSheetPdf(selectedProject)}
                      >
                        <FileDownloadIcon fontSize="small" />
                        Ficha PDF
                      </button>
                      {selectedAttachments.some((attachment) => attachment.url) && (
                        <button
                          type="button"
                          className={styles.downloadButton}
                          onClick={() => downloadProjectZip(selectedProject, selectedAttachments).catch(() => {
                            alert('No se pudo generar el ZIP con los archivos del proyecto.');
                          })}
                        >
                          <ArchiveIcon fontSize="small" />
                          Ficha + archivos ZIP
                        </button>
                      )}
                    </div>
                  </header>

                  <section className={styles.section}>
                    <h3>Datos generales</h3>
                    <div className={styles.fieldGrid}>
                      {SUMMARY_FIELDS.map(([label, field, format]) => (
                        <Field key={field} label={label} value={selectedProject[field]} format={format} />
                      ))}
                      <LocationField project={selectedProject} />
                    </div>
                  </section>

                  <section className={styles.section}>
                    <h3>Objetivos del proyecto</h3>
                    <p className={styles.longText}>
                      <strong>Objetivos:</strong> {formatValue(selectedProject.objetivos)}
                    </p>
                  </section>

                  <section className={styles.section}>
                    <h3>Archivos cargados</h3>
                    {selectedAttachments.length ? (
                      <div className={styles.attachments}>
                        {selectedAttachments.map((attachment, index) => (
                          <Attachment key={`${attachment.label}-${attachment.name}-${index}`} attachment={attachment} />
                        ))}
                      </div>
                    ) : (
                      <div className={styles.noAttachments}>
                        <DescriptionIcon fontSize="small" />
                        Sin documentos agregados.
                      </div>
                    )}
                  </section>

                  {selectedValidatorEvidence.length > 0 && (
                    <section className={styles.section}>
                      <h3>Evidencia del reporte de validación</h3>
                      <div className={styles.attachments}>
                        {selectedValidatorEvidence.map((document, index) => (
                          <Attachment
                            key={document.id || index}
                            attachment={{
                              label: 'Evidencia del reporte de validación',
                              name: document.file?.split('/').pop() || `Evidencia ${index + 1}`,
                              url: getDocumentUrl(document.file),
                            }}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                </>
              ) : (
                <div className={styles.emptyState}>Selecciona un proyecto para ver su ficha.</div>
              )}
            </article>
          </section>
        )}
      </main>
    </>
  );
}

function Field({ label, value, format }) {
  if (isNoAplica(value)) return null;

  return (
    <div className={styles.field}>
      <span>{label}</span>
      <strong>{formatSummaryValue(value, format)}</strong>
    </div>
  );
}

function LocationField({ project }) {
  const latitud = toNumber(project?.latitud);
  const longitud = toNumber(project?.longitud);

  if (latitud === null || longitud === null || latitud === 0 || longitud === 0) {
    return (
      <div className={styles.field}>
        <span>Ubicación</span>
        <strong>Sin coordenadas</strong>
      </div>
    );
  }

  const mapUrl = `https://www.google.com/maps?q=${latitud},${longitud}`;

  return (
    <div className={styles.field}>
      <span>Ubicación</span>
      <a className={styles.fieldLink} href={mapUrl} target="_blank" rel="noopener noreferrer">
        Latitud {latitud}, Longitud {longitud}
      </a>
    </div>
  );
}

function Attachment({ attachment }) {
  const hasUrl = Boolean(attachment.url);

  if (!hasUrl) {
    return (
      <div className={styles.attachment}>
        <InsertDriveFileIcon fontSize="small" />
        <div>
          <span>{attachment.label}</span>
          <strong>{attachment.name}</strong>
        </div>
      </div>
    );
  }

  return (
    <a
      className={styles.attachment}
      href={attachment.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <InsertDriveFileIcon fontSize="small" />
      <div>
        <span>{attachment.label}</span>
        <strong>{attachment.name}</strong>
      </div>
      <OpenInNewIcon fontSize="small" />
    </a>
  );
}
