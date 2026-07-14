import httpClient from './httpClient';
import { API_ENDPOINTS } from './endpoints';

const ARRAY_KEYS = [
  'results',
  'data',
  'items',
  'projects',
  'proyectos',
  'projectsByResponsibleUnit',
  'projectsByUser',
  'proposalDetail',
  'projectCoverage',
];

const getObjectPayload = (payload) => {
  if (!payload || Array.isArray(payload) || typeof payload !== 'object') {
    return {};
  }

  if (payload.data && !Array.isArray(payload.data) && typeof payload.data === 'object') {
    return payload.data;
  }

  if (payload.results && !Array.isArray(payload.results) && typeof payload.results === 'object') {
    return payload.results;
  }

  return payload;
};

const normalizeDashboardArray = (payload, labelKey) => {
  if (Array.isArray(payload)) {
    return payload;
  }

  const source = getObjectPayload(payload);

  for (const key of ARRAY_KEYS) {
    if (Array.isArray(source[key])) {
      return source[key];
    }
  }

  const firstArrayValue = Object.values(source).find(Array.isArray);
  if (firstArrayValue) {
    return firstArrayValue;
  }

  if (Object.keys(source).length > 0) {
    return Object.entries(source)
      .filter(([, total]) => Number.isFinite(Number(total)))
      .map(([label, total]) => ({
        [labelKey]: label,
        total: Number(total),
      }));
  }

  return [];
};

const normalizeCampaignProposal = (payload) => {
  const source = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.results)
        ? payload.results
        : getObjectPayload(payload);

  if (Array.isArray(source)) {
    return source.reduce((accumulator, item) => {
      const rawLabel = item?.propuesta_campana ?? item?.respuesta ?? item?.label ?? item?.name;
      const label = String(rawLabel || '').trim().toLowerCase();
      const total = Number(item?.total ?? item?.count ?? item?.value ?? 0);

      if (label === 'si' || label === 'sí') {
        accumulator.Si += total;
      }

      if (label === 'no') {
        accumulator.No += total;
      }

      return accumulator;
    }, { Si: 0, No: 0 });
  }

  return {
    Si: Number(source.Si ?? source.si ?? source['Sí'] ?? source.sí ?? 0),
    No: Number(source.No ?? source.no ?? 0),
  };
};

export const getDashboardInvestmentData = async () => {
  const [
    projectsByResponsibleUnit,
    projectsByUser,
    campaignProposal,
    proposalDetail,
    projectCoverage,
  ] = await Promise.all([
    httpClient.get(API_ENDPOINTS.dashboard.projectsByResponsibleUnit),
    httpClient.get(API_ENDPOINTS.dashboard.projectsByUser),
    httpClient.get(API_ENDPOINTS.dashboard.campaignProposal),
    httpClient.get(API_ENDPOINTS.dashboard.proposalDetail),
    httpClient.get(API_ENDPOINTS.dashboard.projectCoverage),
  ]);

  return {
    projectsByResponsibleUnit: normalizeDashboardArray(
      projectsByResponsibleUnit.data,
      'unidad_responsable'
    ),
    projectsByUser: normalizeDashboardArray(projectsByUser.data, 'user__username'),
    campaignProposal: normalizeCampaignProposal(campaignProposal.data),
    proposalDetail: normalizeDashboardArray(proposalDetail.data, 'cual_propuesta'),
    projectCoverage: normalizeDashboardArray(projectCoverage.data, 'cobertura'),
  };
};
