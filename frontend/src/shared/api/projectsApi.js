import httpClient from './httpClient';
import { API_ENDPOINTS } from './endpoints';

const getAllPages = async (url) => {
  const response = await httpClient.get(url);
  if (Array.isArray(response.data) || !response.data?.pages) return response;

  const rows = [...response.data.results];
  for (let page = 2; page <= response.data.pages; page += 1) {
    const pageResponse = await httpClient.get(url, { params: { page } });
    rows.push(...pageResponse.data.results);
  }
  return { ...response, data: rows };
};

export const getProjects = ({ page = 1, projectIds = [] } = {}) => httpClient.get(
  API_ENDPOINTS.projects.list,
  { params: { page, project_ids: projectIds.join(',') || undefined } },
);

export const getAllProjects = () => getAllPages(API_ENDPOINTS.projects.list);

export const getProject = (projectId) => httpClient.get(API_ENDPOINTS.projects.byId(projectId));

export const createProject = (project, config) => httpClient.post(API_ENDPOINTS.projects.create, project, config);

export const saveProject = (project, config) => httpClient.post(API_ENDPOINTS.projects.save, project, config);

export const updateProject = (projectId, project, config) => (
  httpClient.put(API_ENDPOINTS.projects.byId(projectId), project, config)
);

export const updateProjectFormData = (projectId, formData, config) => (
  httpClient.put(API_ENDPOINTS.projects.update(projectId), formData, config)
);

export const uploadProjectDocument = (projectId, formData, config) => (
  httpClient.post(API_ENDPOINTS.projects.uploadDocument(projectId), formData, config)
);

export const deleteValidatorEvidence = (projectId, documentId, config) => (
  httpClient.delete(API_ENDPOINTS.projects.deleteValidatorEvidence(projectId, documentId), config)
);

export const getUserProjectsTable = () => httpClient.get(API_ENDPOINTS.projects.userTable);

export const getPublicProjectsTable = () => getAllPages(API_ENDPOINTS.projects.publicTable);

export const getAdminProjectsTable = () => getAllPages(API_ENDPOINTS.projects.adminTable);
