export const PROJECT_STATUSES = ['Vinculado', 'Expediente incompleto', 'Pausado'];

const STATUS_ALIASES = {
  Atendido: 'Vinculado',
  'En Proceso': 'Expediente incompleto',
  Registrado: 'Expediente incompleto',
};

export const normalizeProjectStatus = (status) => STATUS_ALIASES[status] || status;
