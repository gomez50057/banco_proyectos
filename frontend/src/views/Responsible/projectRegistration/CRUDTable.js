'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import DownloadIcon from '@mui/icons-material/Download';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  IconButton,
  InputLabel,
  ListItemIcon,
  Menu,
  MenuItem,
  Select,
  TextField,
  Tooltip,
} from '@mui/material';
import ProjectDataGrid, { formatGridValue, renderTextCell } from '@/shared/components/ProjectDataGrid';
import ProjectDialog from './ProjectDialog';
import ValidatorPdfDialog from '@/features/projects/validator/ValidatorPdfDialog';
import { getAdminProjectsTable, getProject } from '@/shared/api/projectsApi';
import { normalizeProjectStatus } from '@/shared/projectStatus';
import { normalizeArrayResponse, sortByNewest } from '@/shared/utils/normalizeApiResponse';
import { saveRowsAsCsv, saveRowsAsXlsx } from '@/shared/utils/exportTable';
import tableStyles from '@/shared/components/ProjectTableStyles.module.css';
import { openProjectSheetPdf } from '@/views/Regional/projects/RegionalProjectsPanel';

const ProjectActionsMenu = ({ project, opening, onEdit, onValidator }) => {
  const [anchorElement, setAnchorElement] = useState(null);
  const closeMenu = () => setAnchorElement(null);
  const run = (action) => {
    closeMenu();
    action(project);
  };

  return (
    <>
      <Tooltip title="Acciones del proyecto" arrow>
        <IconButton aria-label={`Acciones del proyecto ${project.project_id}`} onClick={(event) => setAnchorElement(event.currentTarget)} size="small">
          {opening ? <CircularProgress size={20} /> : <MoreVertIcon />}
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchorElement} open={Boolean(anchorElement)} onClose={closeMenu}>
        <MenuItem
          component={Link}
          href={`/project-report-react/${project.project_id || project.id}`}
          onClick={closeMenu}
        >
          <ListItemIcon><VisibilityOutlinedIcon fontSize="small" /></ListItemIcon>
          Visual
        </MenuItem>
        <MenuItem onClick={() => run(onEdit)} disabled={opening}>
          <ListItemIcon><EditOutlinedIcon fontSize="small" /></ListItemIcon>
          Editar proyecto
        </MenuItem>
        <MenuItem onClick={() => run(openProjectSheetPdf)}>
          <ListItemIcon><PictureAsPdfOutlinedIcon fontSize="small" /></ListItemIcon>
          Ficha PDF
        </MenuItem>
        <MenuItem onClick={() => run(onValidator)}>
          <ListItemIcon><FactCheckOutlinedIcon fontSize="small" /></ListItemIcon>
          Generar reporte de revisión
        </MenuItem>
      </Menu>
    </>
  );
};

const getProjectExportRows = (projects) => projects.map((project) => ({
    Usuario: project.user || 'N/A',
    'ID del Proyecto': project.project_id || 'N/A',
    'Área de Adscripción': project.area_adscripcion || 'N/A',
    'Nombre del Registrante': project.nombre_registrante || 'N/A',
    'Apellido Paterno': project.apellido_paterno || 'N/A',
    'Apellido Materno': project.apellido_materno || 'N/A',
    'Correo Electrónico': project.correo || 'N/A',
    Teléfono: project.telefono || 'N/A',
    'Extensión Telefónica': project.telefono_ext || 'N/A',
    'Fecha de Registro': project.fecha_registro || 'N/A',
    'Nombre del Proyecto': project.nombre_proyecto || 'N/A',
    Sector: project.sector || 'N/A',
    'Tipo de Proyecto': project.tipo_proyecto || 'N/A',
    Impacto: project.impacto || 'N/A',
    'Tipo de Entidad': project.tipo_entidad || 'N/A',
    Dependencia: project.dependencia || 'N/A',
    Organismo: project.organismo || 'N/A',
    'Municipio o Ayuntamiento': project.municipio_ayuntamiento || 'N/A',
    'Unidad Responsable': project.unidad_responsable || 'N/A',
    'Unidad Presupuestal': project.unidad_presupuestal || 'N/A',
    'Inversión Federal': project.inversion_federal || 'N/A',
    'Inversión Estatal': project.inversion_estatal || 'N/A',
    'Inversión Municipal': project.inversion_municipal || 'N/A',
    'Inversión de Otros': project.inversion_otros || 'N/A',
    'Inversión Total': project.inversion_total || 'N/A',
    'Ramo Presupuestal': project.ramo_presupuestal || 'N/A',
    Descripción: project.descripcion || 'N/A',
    'Situación Sin Proyecto': project.situacion_sin_proyecto || 'N/A',
    Objetivos: project.objetivos || 'N/A',
    Metas: project.metas || 'N/A',
    'Gasto Programable': project.gasto_programable || 'N/A',
    'Tiempo de Ejecución (meses)': project.tiempo_ejecucion || 'N/A',
    'Modalidad de Ejecución': project.modalidad_ejecucion || 'N/A',
    'Programa Presupuestario': project.programa_presupuestario || 'N/A',
    Beneficiarios: project.beneficiarios || 'N/A',
    'Normativa Aplicable': project.normativa_aplicable || 'N/A',
    Región: Array.isArray(project.region) ? project.region.join(', ') : project.region || 'N/A',
    Municipio: Array.isArray(project.municipio) ? project.municipio.join(', ') : project.municipio || 'N/A',
    Localidad: project.localidad || 'N/A',
    'Barrio o Colonia': project.barrio_colonia || 'N/A',
    Latitud: project.latitud || 'N/A',
    Longitud: project.longitud || 'N/A',
    'Plan Nacional': project.plan_nacional || 'N/A',
    'Plan Estatal': project.plan_estatal || 'N/A',
    'Plan Municipal': project.plan_municipal || 'N/A',
    'Acuerdos Transversales': project.acuerdos_transversales || 'N/A',
    'Objetivos de Desarrollo Sostenible (ODS)': project.ods || 'N/A',
    'Programas SIE': project.programas_SIE || 'N/A',
    'Indicadores Estratégicos': project.indicadores_estrategicos || 'N/A',
    Observaciones: project.observaciones || 'N/A',
    'Porcentaje de Avance': project.porcentaje_avance || 'N/A',
    Estatus: normalizeProjectStatus(project.estatus) || 'N/A',
    Situación: project.situacion || 'N/A',
    Retroalimentación: project.retroalimentacion || 'N/A',
  }));

const fetchAdminProjectRows = async () => {
  const response = await getAdminProjectsTable();
  return sortByNewest(normalizeArrayResponse(response.data).map((project) => ({
    ...project,
    estatus: normalizeProjectStatus(project.estatus),
  })));
};

const adminProjectColumns = [
  { field: 'user', headerName: 'Usuario', minWidth: 160, flex: 0.8 },
  { field: 'project_id', headerName: 'ID del Proyecto', minWidth: 170, flex: 0.8 },
  { field: 'area_adscripcion', headerName: 'Área de Adscripción', minWidth: 220, flex: 1 },
  { field: 'nombre_registrante', headerName: 'Nombre del Registrante', minWidth: 230, flex: 1 },
  { field: 'apellido_paterno', headerName: 'Apellido Paterno', minWidth: 190, flex: 0.9 },
  { field: 'apellido_materno', headerName: 'Apellido Materno', minWidth: 190, flex: 0.9 },
  { field: 'correo', headerName: 'Correo Electrónico', minWidth: 240, flex: 1 },
  { field: 'telefono', headerName: 'Teléfono', minWidth: 150, flex: 0.7 },
  { field: 'telefono_ext', headerName: 'Extensión Telefónica', minWidth: 210, flex: 0.9 },
  { field: 'fecha_registro', headerName: 'Fecha del Registro', minWidth: 180, flex: 0.8 },
  { field: 'nombre_proyecto', headerName: 'Nombre del Proyecto', minWidth: 280, flex: 1.3 },
  { field: 'sector', headerName: 'Sector', minWidth: 170, flex: 0.8 },
  { field: 'tipo_proyecto', headerName: 'Tipo de Proyecto', minWidth: 180, flex: 0.9 },
  { field: 'impacto', headerName: 'Impacto', minWidth: 160, flex: 0.8 },
  { field: 'tipo_entidad', headerName: 'Tipo de Entidad', minWidth: 180, flex: 0.9 },
  { field: 'dependencia', headerName: 'Dependencia', minWidth: 220, flex: 1 },
  { field: 'organismo', headerName: 'Organismo', minWidth: 220, flex: 1 },
  { field: 'municipio_ayuntamiento', headerName: 'Municipio o Ayuntamiento', minWidth: 230, flex: 1 },
  { field: 'unidad_responsable', headerName: 'Unidad Responsable', minWidth: 220, flex: 1 },
  { field: 'unidad_presupuestal', headerName: 'Unidad Presupuestal', minWidth: 220, flex: 1 },
  { field: 'inversion_federal', headerName: 'Inversión Federal', minWidth: 180, flex: 0.8 },
  { field: 'inversion_estatal', headerName: 'Inversión Estatal', minWidth: 180, flex: 0.8 },
  { field: 'inversion_municipal', headerName: 'Inversión Municipal', minWidth: 190, flex: 0.9 },
  { field: 'inversion_otros', headerName: 'Inversión de Otros', minWidth: 190, flex: 0.9 },
  { field: 'inversion_total', headerName: 'Inversión Total', minWidth: 170, flex: 0.8 },
  { field: 'ramo_presupuestal', headerName: 'Ramo Presupuestal', minWidth: 210, flex: 0.9 },
  { field: 'descripcion', headerName: 'Descripción', minWidth: 280, flex: 1.2 },
  { field: 'situacion_sin_proyecto', headerName: 'Situación Sin Proyecto', minWidth: 250, flex: 1 },
  { field: 'objetivos', headerName: 'Objetivos', minWidth: 240, flex: 1 },
  { field: 'metas', headerName: 'Metas', minWidth: 220, flex: 1 },
  { field: 'gasto_programable', headerName: 'Gasto Programable', minWidth: 200, flex: 0.9 },
  { field: 'tiempo_ejecucion', headerName: 'Tiempo de Ejecución', minWidth: 210, flex: 0.9 },
  { field: 'modalidad_ejecucion', headerName: 'Modalidad de Ejecución', minWidth: 240, flex: 1 },
  { field: 'programa_presupuestario', headerName: 'Programa Presupuestario', minWidth: 240, flex: 1 },
  { field: 'beneficiarios', headerName: 'Beneficiarios', minWidth: 170, flex: 0.8 },
  { field: 'normativa_aplicable', headerName: 'Normativa Aplicable', minWidth: 220, flex: 1 },
  { field: 'region', headerName: 'Región', minWidth: 170, flex: 0.8 },
  { field: 'municipio', headerName: 'Municipio', minWidth: 170, flex: 0.8 },
  { field: 'localidad', headerName: 'Localidad', minWidth: 170, flex: 0.8 },
  { field: 'barrio_colonia', headerName: 'Barrio o Colonia', minWidth: 220, flex: 1 },
  { field: 'tipo_localidad', headerName: 'Tipo Localidad', minWidth: 180, flex: 0.9 },
  { field: 'latitud', headerName: 'Latitud', minWidth: 140, flex: 0.7 },
  { field: 'longitud', headerName: 'Longitud', minWidth: 140, flex: 0.7 },
  { field: 'plan_nacional', headerName: 'Plan Nacional', minWidth: 220, flex: 1 },
  { field: 'plan_estatal', headerName: 'Plan Estatal', minWidth: 220, flex: 1 },
  { field: 'plan_municipal', headerName: 'Plan Municipal', minWidth: 220, flex: 1 },
  { field: 'acuerdos_transversales', headerName: 'Acuerdos Transversales', minWidth: 240, flex: 1 },
  { field: 'ods', headerName: 'Objetivos de Desarrollo Sostenible (ODS)', minWidth: 300, flex: 1.2 },
  { field: 'programas_SIE', headerName: 'Programas SIE', minWidth: 190, flex: 0.9 },
  { field: 'indicadores_estrategicos', headerName: 'Indicadores Estratégicos', minWidth: 240, flex: 1 },
  { field: 'observaciones', headerName: 'Observaciones', minWidth: 240, flex: 1 },
  { field: 'porcentaje_avance', headerName: 'Porcentaje de Avance', minWidth: 210, flex: 0.9 },
  { field: 'estatus', headerName: 'Estatus', minWidth: 150, flex: 0.7 },
  { field: 'situacion', headerName: 'Situación', minWidth: 150, flex: 0.7 },
  { field: 'retroalimentacion', headerName: 'Retroalimentación', minWidth: 240, flex: 1 },
];

const visibleProjectColumns = [
  { field: 'project_id', headerName: 'ID del proyecto', minWidth: 170, flex: 0.8 },
  { field: 'estatus', headerName: 'Estatus', minWidth: 150, flex: 0.7 },
  { field: 'user', headerName: 'Usuario', minWidth: 160, flex: 0.8 },
  { field: 'fecha_registro', headerName: 'Fecha de registro', minWidth: 160, flex: 0.8 },
  { field: 'nombre_proyecto', headerName: 'Nombre del proyecto', minWidth: 280, flex: 1.3 },
  { field: 'sector', headerName: 'Sector', minWidth: 170, flex: 0.8 },
  { field: 'tipo_proyecto', headerName: 'Tipo de proyecto', minWidth: 180, flex: 0.9 },
  { field: 'tipo_entidad', headerName: 'Tipo de entidad', minWidth: 180, flex: 0.9 },
  { field: 'entidad', headerName: 'Dependencia, organismo o municipio', minWidth: 260, flex: 1 },
  { field: 'beneficiarios', headerName: 'Beneficiarios', minWidth: 160, flex: 0.8 },
  { field: 'region', headerName: 'Región', minWidth: 170, flex: 0.8 },
  { field: 'municipio', headerName: 'Municipio', minWidth: 170, flex: 0.8 },
  { field: 'inversion_total', headerName: 'Inversión total', minWidth: 180, flex: 0.8 },
];

const EMPTY_FILTERS = {
  user: '', sector: '', tipo_entidad: '', estatus: '', region: '', municipio: '',
  beneficiariosMin: '', inversionMin: '', fechaInicial: '', fechaFinal: '', order: 'inversion_desc',
};

const displayValue = (value) => Array.isArray(value) ? value.join(', ') : value || '';
const normalizeFilterValue = (value) => displayValue(value).trim().replace(/\s+/g, ' ').toLocaleLowerCase('es-MX');
const numberValue = (value) => Number(String(value || 0).replace(/[^0-9.-]/g, '')) || 0;
const uniqueValues = (projects, field) => [...new Map(projects
  .map((project) => displayValue(project[field]).trim().replace(/\s+/g, ' '))
  .filter(Boolean)
  .map((value) => [normalizeFilterValue(value), value])).values()].sort();
const getEntityName = (project) => ({
  Dependencia: project.dependencia,
  Organismo: project.organismo,
  Ayuntamiento: project.municipio_ayuntamiento,
}[project.tipo_entidad] || 'N/A');

const FilterSelect = ({ label, value, values, onChange }) => (
  <FormControl size="small" sx={{ minWidth: 160 }}>
    <InputLabel>{label}</InputLabel>
    <Select label={label} value={value} onChange={onChange}>
      <MenuItem value="">Todos</MenuItem>
      {values.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
    </Select>
  </FormControl>
);

const CRUDTable = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [currentProject, setCurrentProject] = useState({});
  const [isEditMode, setIsEditMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [openingProjectId, setOpeningProjectId] = useState(null);
  const [validatorProject, setValidatorProject] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const nextProjects = await fetchAdminProjectRows();
      setProjects(nextProjects);
    } catch (error) {
      console.error('Error fetching projects:', error);
      setErrorMessage('No se pudieron cargar los proyectos. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    fetchAdminProjectRows()
      .then((nextProjects) => {
        if (isActive) {
          setProjects(nextProjects);
          setErrorMessage('');
        }
      })
      .catch((error) => {
        console.error('Error fetching projects:', error);
        if (isActive) {
          setErrorMessage('No se pudieron cargar los proyectos. Intenta nuevamente.');
        }
      })
      .finally(() => {
        if (isActive) {
          setLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const handleOpen = useCallback(async (project = {}) => {
    if (!project.project_id) {
      setCurrentProject(project);
      setIsEditMode(false);
      setOpen(true);
      return;
    }

    try {
      setOpeningProjectId(project.project_id);
      setErrorMessage('');
      const response = await getProject(project.project_id);
      setCurrentProject(response.data);
      setIsEditMode(true);
      setOpen(true);
    } catch (error) {
      console.error('Error fetching project detail:', error);
      setErrorMessage('No se pudo cargar el detalle completo del proyecto.');
    } finally {
      setOpeningProjectId(null);
    }
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
    setCurrentProject({});
  }, []);

  const handleDialogSaved = useCallback(async () => {
    await fetchProjects();
    handleClose();
  }, [fetchProjects, handleClose]);

  const handleOpenValidator = useCallback((project) => {
    setValidatorProject(project);
  }, []);

  const filteredProjects = useMemo(() => projects
    .filter((project) => (
      ['user', 'sector', 'tipo_entidad', 'estatus', 'region', 'municipio'].every((field) => (
        !filters[field] || normalizeFilterValue(project[field]) === normalizeFilterValue(filters[field])
      ))
      && (!filters.beneficiariosMin || numberValue(project.beneficiarios) >= Number(filters.beneficiariosMin))
      && (!filters.inversionMin || numberValue(project.inversion_total) >= Number(filters.inversionMin))
      && (!filters.fechaInicial || String(project.fecha_registro || '').slice(0, 10) >= filters.fechaInicial)
      && (!filters.fechaFinal || String(project.fecha_registro || '').slice(0, 10) <= filters.fechaFinal)
    ))
    .sort((left, right) => {
      if (filters.order === 'beneficiarios_desc') return numberValue(right.beneficiarios) - numberValue(left.beneficiarios);
      if (filters.order === 'fecha_asc') return String(left.fecha_registro || '').localeCompare(String(right.fecha_registro || ''));
      if (filters.order === 'fecha_desc') return String(right.fecha_registro || '').localeCompare(String(left.fecha_registro || ''));
      return numberValue(right.inversion_total) - numberValue(left.inversion_total);
    }), [filters, projects]);

  const exportRows = (exportProjects, format, scope) => {
    if (exportProjects.length === 0) {
      alert('No hay datos para exportar.');
      return;
    }

    const filename = `proyectos_${scope}.${format}`;
    const rowsToExport = getProjectExportRows(exportProjects);
    if (format === 'csv') saveRowsAsCsv(rowsToExport, filename);
    else saveRowsAsXlsx(rowsToExport, filename);
  };

  const rows = useMemo(() => filteredProjects.map((project) => {
    const formattedFields = visibleProjectColumns.reduce((accumulator, column) => ({
      ...accumulator,
      [column.field]: formatGridValue(column.field === 'entidad' ? getEntityName(project) : project[column.field]),
    }), {});

    return {
      ...project,
      ...formattedFields,
      id: project.id || project.project_id,
    };
  }), [filteredProjects]);

  const columns = useMemo(() => [
    ...visibleProjectColumns.map((column) => ({
      ...column,
      renderCell: renderTextCell,
    })),
    {
      field: 'acciones',
      headerName: 'Acciones',
      width: 82,
      sortable: false,
      filterable: false,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params) => (
        <Box className={tableStyles.actionsContainer}>
          <ProjectActionsMenu
            project={params.row}
            opening={openingProjectId === params.row.project_id}
            onEdit={handleOpen}
            onValidator={handleOpenValidator}
          />
        </Box>
      ),
    },
  ], [handleOpen, handleOpenValidator, openingProjectId]);

  const filterOptions = useMemo(() => ({
    user: uniqueValues(projects, 'user'),
    sector: uniqueValues(projects, 'sector'),
    tipo_entidad: uniqueValues(projects, 'tipo_entidad'),
    estatus: uniqueValues(projects, 'estatus'),
    region: uniqueValues(projects, 'region'),
    municipio: uniqueValues(projects, 'municipio'),
  }), [projects]);

  const setFilter = (field) => (event) => setFilters((current) => ({ ...current, [field]: event.target.value }));

  return (
    <div className={tableStyles.tableGrid}>
      {errorMessage && (
        <Alert severity="error" onClose={() => setErrorMessage('')} sx={{ m: 2 }}>
          {errorMessage}
        </Alert>
      )}
      <ProjectDataGrid
        title="Administración de proyectos"
        rows={rows}
        columns={columns}
        loading={loading}
        className={tableStyles.tableGrid}
        height="74vh"
        filters={(
          <Box sx={{ alignItems: 'flex-end', display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
            <FilterSelect label="Usuario" value={filters.user} values={filterOptions.user} onChange={setFilter('user')} />
            <FilterSelect label="Sector" value={filters.sector} values={filterOptions.sector} onChange={setFilter('sector')} />
            <FilterSelect label="Tipo de entidad" value={filters.tipo_entidad} values={filterOptions.tipo_entidad} onChange={setFilter('tipo_entidad')} />
            <FilterSelect label="Estatus" value={filters.estatus} values={filterOptions.estatus} onChange={setFilter('estatus')} />
            <FilterSelect label="Región" value={filters.region} values={filterOptions.region} onChange={setFilter('region')} />
            <FilterSelect label="Municipio" value={filters.municipio} values={filterOptions.municipio} onChange={setFilter('municipio')} />
            <TextField label="Beneficiarios mínimos" size="small" type="number" value={filters.beneficiariosMin} onChange={setFilter('beneficiariosMin')} sx={{ width: 180 }} />
            <TextField label="Inversión mínima" size="small" type="number" value={filters.inversionMin} onChange={setFilter('inversionMin')} sx={{ width: 160 }} />
            <Box sx={{ display: 'grid', gap: 0.25 }}>
              <Box component="label" htmlFor="fecha-inicial" sx={{ color: 'text.secondary', fontSize: '0.75rem', px: 0.5 }}>Fecha inicial</Box>
              <TextField id="fecha-inicial" inputProps={{ 'aria-label': 'Fecha inicial' }} size="small" type="date" value={filters.fechaInicial} onChange={setFilter('fechaInicial')} sx={{ width: 160 }} />
            </Box>
            <Box sx={{ display: 'grid', gap: 0.25 }}>
              <Box component="label" htmlFor="fecha-final" sx={{ color: 'text.secondary', fontSize: '0.75rem', px: 0.5 }}>Fecha final</Box>
              <TextField id="fecha-final" inputProps={{ 'aria-label': 'Fecha final' }} size="small" type="date" value={filters.fechaFinal} onChange={setFilter('fechaFinal')} sx={{ width: 160 }} />
            </Box>
            <FormControl size="small" sx={{ minWidth: 205 }}>
              <InputLabel>Ordenar por</InputLabel>
              <Select label="Ordenar por" value={filters.order} onChange={setFilter('order')}>
                <MenuItem value="inversion_desc">Inversión total: mayor a menor</MenuItem>
                <MenuItem value="beneficiarios_desc">Beneficiarios: mayor a menor</MenuItem>
                <MenuItem value="fecha_desc">Fecha: más reciente</MenuItem>
                <MenuItem value="fecha_asc">Fecha: más antigua</MenuItem>
              </Select>
            </FormControl>
            <Button onClick={() => setFilters(EMPTY_FILTERS)} size="small" startIcon={<FilterAltOffOutlinedIcon />} variant="outlined">
              Limpiar
            </Button>
          </Box>
        )}
        actions={(
          <>
            <Tooltip title="Descargar todos los campos de los resultados filtrados" arrow>
              <span>
                <Button disabled={loading || filteredProjects.length === 0} onClick={() => exportRows(filteredProjects, 'csv', 'filtrados')} size="small" startIcon={<DownloadIcon />} variant="outlined">
                  CSV filtrados
                </Button>
              </span>
            </Tooltip>
            <Tooltip title="Descargar todos los campos de los resultados filtrados" arrow>
              <span>
                <Button disabled={loading || filteredProjects.length === 0} onClick={() => exportRows(filteredProjects, 'xlsx', 'filtrados')} size="small" startIcon={<DownloadIcon />} variant="outlined">
                  XLSX filtrados
                </Button>
              </span>
            </Tooltip>
            <Tooltip title="Descargar todos los proyectos sin aplicar filtros" arrow>
              <span>
                <Button disabled={loading || projects.length === 0} onClick={() => exportRows(projects, 'csv', 'todos')} size="small" startIcon={<DownloadIcon />} variant="outlined">
                  CSV todo
                </Button>
              </span>
            </Tooltip>
            <Tooltip title="Descargar todos los proyectos sin aplicar filtros" arrow>
              <span>
                <Button disabled={loading || projects.length === 0} onClick={() => exportRows(projects, 'xlsx', 'todos')} size="small" startIcon={<DownloadIcon />} variant="outlined">
                  XLSX todo
                </Button>
              </span>
            </Tooltip>
          </>
        )}
      />
      <ProjectDialog
        open={open}
        onClose={handleClose}
        project={currentProject}
        onSubmit={handleDialogSaved}
        isEditMode={isEditMode}
      />
      {validatorProject && (
        <ValidatorPdfDialog
          open
          onClose={() => setValidatorProject(null)}
          project={validatorProject}
        />
      )}
    </div>
  );
};

export default CRUDTable;
