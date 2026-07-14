import { getUserGroups } from '@/shared/auth/groups';
import {
  getRegionByMunicipality,
  normalizeTerritoryText,
} from '@/shared/constants/hidalgoRegions';

const USER_MUNICIPALITY_FIELDS = [
  'municipio',
  'municipio_asignado',
  'municipio_ayuntamiento',
  'municipality',
  'assigned_municipality',
  'nombre_municipio',
];

const USER_MUNICIPALITIES_FIELDS = [
  'municipios',
  'municipios_asignados',
  'allowed_municipios',
  'allowed_municipalities',
  'municipalities',
];

const PROJECT_REGION_FIELDS = ['region', 'nombre_region'];

const PROJECT_MUNICIPALITY_FIELDS = [
  'municipio',
  'municipios',
  'municipio_ayuntamiento',
  'municipality',
  'localizacion_municipio',
];

export const PROJECT_ATTACHMENT_FIELDS = Object.freeze([
  { label: 'Estudios de Factibilidad', fields: ['estudios_factibilidad'] },
  { label: 'Análisis de Alternativas', fields: ['analisis_alternativas'] },
  { label: 'Validación Normativa', fields: ['validacion_normativa'] },
  { label: 'Liberación de Derecho de Vía', fields: ['liberacion_derecho_via'] },
  { label: 'Análisis Costo Beneficio (ACB)', fields: ['analisis_costo_beneficio'] },
  { label: 'Expediente Técnico', fields: ['expediente_tecnico_docu', 'expediente_tecnico'] },
  { label: 'Proyecto Ejecutivo', fields: ['proyecto_ejecutivo'] },
  { label: 'Manifestación Impacto Ambiental (MIA)', fields: ['manifestacion_impacto_ambiental'] },
  { label: 'Render del Proyecto', fields: ['fotografia_render_proyecto', 'render'] },
  { label: 'Otros Estudios / Documentos', fields: ['otros_estudios'] },
  { label: 'Anexos', fields: ['anexos', 'documentos', 'documents', 'archivos', 'files'] },
]);

const splitListValue = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap(splitListValue);
  }

  if (value && typeof value === 'object') {
    return [
      value.name,
      value.nombre,
      value.municipio,
      value.region,
      value.value,
      value.label,
    ].filter(Boolean);
  }

  if (value === null || value === undefined || value === '') {
    return [];
  }

  return String(value)
    .split(/[,;|]/)
    .map((item) => item.trim())
    .filter(Boolean);
};

const readFirstValue = (source, fields) => (
  fields.map((field) => source?.[field]).find((value) => value !== undefined && value !== null && value !== '')
);

const getTerritoryScope = (user) => (
  user?.territory_scope
  || user?.territoryScope
  || user?.territorial_scope
  || user?.alcance_territorial
  || {}
);

const uniqueByNormalized = (values) => {
  const seen = new Set();

  return values.filter((value) => {
    const key = normalizeTerritoryText(value);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const TERRITORY_GROUP_PREFIXES = [
  { prefix: 'regional-', type: 'region' },
  { prefix: 'region-', type: 'region' },
  { prefix: 'visor-regional-', type: 'region' },
  { prefix: 'group-', type: 'region' },
  { prefix: 'municipal-', type: 'municipio' },
  { prefix: 'municipio-', type: 'municipio' },
  { prefix: 'visor-municipal-', type: 'municipio' },
];

const getTerritoryHintsFromGroups = (user) => (
  getUserGroups(user).reduce((hints, group) => {
    const match = TERRITORY_GROUP_PREFIXES.find(({ prefix }) => group.startsWith(prefix));
    if (!match) return hints;

    return {
      ...hints,
      [match.type]: [...hints[match.type], group.slice(match.prefix.length)],
    };
  }, { region: [], municipio: [] })
);

export const getUserTerritoryAccess = (user) => {
  const territoryScope = getTerritoryScope(user);
  const directMunicipalities = [
    ...splitListValue(readFirstValue(user, USER_MUNICIPALITY_FIELDS)),
    ...splitListValue(territoryScope.municipality),
    ...splitListValue(territoryScope.municipio),
    ...USER_MUNICIPALITIES_FIELDS.flatMap((field) => splitListValue(user?.[field])),
    ...splitListValue(territoryScope.municipalities),
    ...splitListValue(territoryScope.municipios),
  ];
  const groupHints = getTerritoryHintsFromGroups(user);
  const assignedMunicipalities = [...directMunicipalities, ...groupHints.municipio];
  const regionFromMunicipality = assignedMunicipalities.map(getRegionByMunicipality).find(Boolean);
  const municipalities = uniqueByNormalized(assignedMunicipalities);

  return {
    regionName: regionFromMunicipality?.name || '',
    regionNames: regionFromMunicipality ? [regionFromMunicipality.name] : [],
    municipalityName: assignedMunicipalities[0] || '',
    municipalities,
    source: assignedMunicipalities.length ? 'municipio' : 'sin-alcance',
  };
};

export const getProjectTerritories = (project) => {
  const regionValues = PROJECT_REGION_FIELDS.flatMap((field) => splitListValue(project?.[field]));
  const municipalityValues = PROJECT_MUNICIPALITY_FIELDS.flatMap((field) => splitListValue(project?.[field]));

  return {
    regions: uniqueByNormalized(regionValues),
    municipalities: uniqueByNormalized(municipalityValues),
  };
};

export const projectMatchesTerritoryAccess = (project, access) => {
  if (!access?.municipalities?.length) return false;

  const projectTerritories = getProjectTerritories(project);
  const allowedMunicipalities = new Set(access.municipalities.map(normalizeTerritoryText));

  return projectTerritories.municipalities.some((municipality) => (
    allowedMunicipalities.has(normalizeTerritoryText(municipality))
  ));
};

const inferAttachmentName = (url, fallbackLabel) => {
  const cleanUrl = String(url || '').split('?')[0];
  const fileName = cleanUrl.split('/').filter(Boolean).pop();
  return fileName || fallbackLabel;
};

const normalizeAttachmentUrl = (url) => {
  if (!url) return '';
  const text = String(url);
  if (/^https?:\/\//i.test(text)) return text;
  const origin = process.env.NEXT_PUBLIC_API_ORIGIN || '';
  return origin ? `${origin.replace(/\/$/, '')}/${text.replace(/^\//, '')}` : text;
};

const normalizeAttachmentValue = (label, value) => {
  if (!value || value === 'N/A' || value === false) return [];

  if (Array.isArray(value)) {
    return value.flatMap((item) => normalizeAttachmentValue(label, item));
  }

  if (typeof value === 'object') {
    const url = value.url || value.href || value.file || value.archivo || value.documento;
    const name = value.name || value.nombre || value.filename || value.file_name || value.tipo || label;
    if (!url && !name) return [];
    return [{ label, name: inferAttachmentName(url, name), url: normalizeAttachmentUrl(url) }];
  }

  if (typeof value === 'boolean') {
    return value ? [{ label, name: 'Archivo registrado', url: '' }] : [];
  }

  const text = String(value).trim();
  if (!text || text === 'N/A' || text.toLowerCase() === 'false') return [];
  if (text.toLowerCase() === 'true') {
    return [{ label, name: 'Archivo registrado', url: '' }];
  }

  return text
    .split(/[,|]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => ({
      label,
      name: inferAttachmentName(entry, label),
      url: normalizeAttachmentUrl(entry),
    }));
};

export const collectProjectAttachments = (project) => (
  PROJECT_ATTACHMENT_FIELDS.flatMap(({ label, fields }) => (
    fields.flatMap((field) => normalizeAttachmentValue(label, project?.[field]))
  ))
);
