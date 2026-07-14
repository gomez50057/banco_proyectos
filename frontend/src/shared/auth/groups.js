export const GROUP_ROUTES = Object.freeze({
  responsable: '/panel-responsable',
  visualizador: '/panel-proyectos',
  cliente: '/panel-usuario',
  'proyectos-infraestructura-2025': '/centro-proyectos-infraestructura-2025',
  territorial: '/panel-municipal',
  regional: '/panel-municipal',
  municipal: '/panel-municipal',
  region: '/panel-municipal',
  municipio: '/panel-municipal',
  'visor-regional': '/panel-municipal',
  'visor-municipal': '/panel-municipal',
});

export const REGIONAL_ACCESS_GROUPS = Object.freeze([
  'territorial',
  'regional',
  'municipal',
  'region',
  'municipio',
  'visor-regional',
  'visor-municipal',
  'group',
]);

export const REGIONAL_GROUP_PREFIXES = Object.freeze([
  'regional-',
  'municipal-',
  'region-',
  'municipio-',
  'visor-regional-',
  'visor-municipal-',
  'group-',
]);

const normalizeGroup = (group) => (
  String(group || '')
    .trim()
    .toLowerCase()
);

const normalizeGroupCandidate = (candidate) => {
  if (Array.isArray(candidate)) {
    return candidate.map((item) => (
      typeof item === 'string' ? item : item?.name || item?.grupo || item?.value || item?.label
    ));
  }

  return [candidate];
};

const normalizeGroupList = (groupCandidates) => (
  groupCandidates
    .flatMap(normalizeGroupCandidate)
    .map(normalizeGroup)
    .filter(Boolean)
);

const uniqueGroups = (groups) => {
  const seen = new Set();

  return groups.filter((group) => {
    if (seen.has(group)) return false;
    seen.add(group);
    return true;
  });
};

export const getUserGroups = (user) => {
  if (!user) return [];

  return uniqueGroups(normalizeGroupList([
    user.groups,
  ]));
};

export const getPrimaryGroup = (user) => getUserGroups(user)[0] || '';

export const isRegionalAccessGroup = (group) => {
  const normalizedGroup = normalizeGroup(group);
  return REGIONAL_ACCESS_GROUPS.includes(normalizedGroup)
    || REGIONAL_GROUP_PREFIXES.some((prefix) => normalizedGroup.startsWith(prefix));
};

export const getRouteForGroup = (group) => {
  const normalizedGroup = normalizeGroup(group);

  if (GROUP_ROUTES[normalizedGroup]) {
    return GROUP_ROUTES[normalizedGroup];
  }

  return isRegionalAccessGroup(normalizedGroup) ? '/panel-municipal' : null;
};

export const userHasAllowedGroup = (user, allowedGroups = []) => {
  if (!allowedGroups.length) return true;
  if (user?.is_staff) return true;

  const normalizedAllowedGroups = allowedGroups.map(normalizeGroup);
  const allowsRegionalAccess = normalizedAllowedGroups.some(isRegionalAccessGroup);

  return getUserGroups(user).some((group) => (
    normalizedAllowedGroups.includes(group)
    || (allowsRegionalAccess && isRegionalAccessGroup(group))
  ));
};
