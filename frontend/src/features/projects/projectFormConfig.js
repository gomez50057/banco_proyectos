export const PROJECT_DOCUMENT_FIELDS = [
  { label: 'Estudios de Factibilidad', field: 'estudios_factibilidad', type: 'estudios_factibilidad' },
  { label: 'Análisis de Alternativas', field: 'analisis_alternativas', type: 'analisis_alternativas' },
  { label: 'Validación Normativa', field: 'validacion_normativa', type: 'validacion_normativa' },
  { label: 'Liberación de Derecho de Vía', field: 'liberacion_derecho_via', type: 'liberacion_derecho_via' },
  { label: 'Análisis Costo Beneficio (ACB)', field: 'analisis_costo_beneficio', type: 'analisis_costo_beneficio' },
  { label: 'Expediente Técnico', field: 'expediente_tecnico_docu', type: 'expediente_tecnico', source: 'expediente_tecnico' },
  { label: 'Proyecto Ejecutivo', field: 'proyecto_ejecutivo', type: 'proyecto_ejecutivo' },
  { label: 'Manifestación Impacto Ambiental (MIA)', field: 'manifestacion_impacto_ambiental', type: 'manifestacion_impacto_ambiental' },
  { label: 'Render del Proyecto', field: 'fotografia_render_proyecto', type: 'render', source: 'fotografia_render_proyecto' },
  { label: 'Otros Estudios y/o Documentos que Complementen el Proyecto', field: 'otros_estudios', type: 'otros_estudios' },
];

export const VALIDATOR_EVIDENCE_FIELD = {
  field: 'evidencia_reporte_validador',
  type: 'evidencia_reporte_validador',
};

export const ALL_PROJECT_DOCUMENT_FIELDS = [
  ...PROJECT_DOCUMENT_FIELDS,
  VALIDATOR_EVIDENCE_FIELD,
];

const EMPTY_PROJECT = {
  area_adscripcion: '',
  nombre_registrante: '',
  apellido_paterno: '',
  apellido_materno: '',
  correo: '',
  telefono: '',
  telefono_ext: '',
  fecha_registro: new Date().toISOString().split('T')[0],
  nombre_proyecto: '',
  sector: '',
  tipo_proyecto: '',
  impacto: '',
  tipo_entidad: '',
  dependencia: '',
  organismo: '',
  municipio_ayuntamiento: '',
  unidad_responsable: '',
  unidad_presupuestal: '',
  inversion_federal: '0',
  inversion_estatal: '0',
  inversion_municipal: '0',
  inversion_otros: '0',
  inversion_total: '0',
  ramo_presupuestal: '',
  descripcion: '',
  situacion_sin_proyecto: '',
  objetivos: '',
  metas: '',
  programa_presupuestario: '',
  gasto_programable: '',
  beneficiarios: '',
  tiempo_ejecucion: '',
  modalidad_ejecucion: '',
  normativa_aplicable: '',
  region: [],
  municipio: [],
  localidad: '',
  barrio_colonia: '',
  tipo_localidad: '',
  latitud: '',
  longitud: '',
  plan_nacional: '',
  plan_estatal: '',
  plan_municipal: '',
  acuerdos_transversales: '',
  ods: '',
  programas_SIE: '',
  indicadores_estrategicos: '',
  indicadores_socioeconomicos: '',
  observaciones: '',
};

const ADMIN_DEFAULTS = {
  porcentaje_avance: 0,
  estatus: 'Expediente incompleto',
  situacion: 'Vigente',
  retroalimentacion: '',
  isBlocked_project: true,
};

const asArray = (value) => Array.isArray(value) ? value : value ? [value] : [];

export const createProjectFormValues = (project = {}, { admin = false } = {}) => ({
  ...EMPTY_PROJECT,
  ...(admin ? ADMIN_DEFAULTS : {}),
  ...project,
  region: asArray(project.region),
  municipio: asArray(project.municipio),
  ...Object.fromEntries(PROJECT_DOCUMENT_FIELDS.map(({ field }) => [field, []])),
  [VALIDATOR_EVIDENCE_FIELD.field]: [],
});

export const getExistingProjectDocuments = (project = {}) => Object.fromEntries(
  ALL_PROJECT_DOCUMENT_FIELDS.map(({ field, source = field }) => [
    field,
    Array.isArray(project[source]) ? project[source] : [],
  ]),
);

export const withoutProjectDocuments = (values) => Object.fromEntries(
  Object.entries(values).filter(([key]) => !ALL_PROJECT_DOCUMENT_FIELDS.some(({ field, source, type }) => (
    key === field || key === source || key === type
  ))),
);
