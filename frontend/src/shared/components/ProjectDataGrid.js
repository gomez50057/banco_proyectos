'use client';

import React, { useEffect, useMemo } from 'react';
import { Box, Chip, Typography } from '@mui/material';
import { DataGrid, useGridApiRef } from '@mui/x-data-grid';

export const dataGridLocaleText = {
  noRowsLabel: 'No se encontraron registros',
  noResultsOverlayLabel: 'No se encontraron resultados',
  toolbarColumns: 'Columnas',
  toolbarFilters: 'Filtros',
  toolbarDensity: 'Densidad',
  toolbarExport: 'Exportar',
  columnMenuLabel: 'Menú',
  columnMenuShowColumns: 'Mostrar columnas',
  columnMenuManageColumns: 'Administrar columnas',
  columnMenuFilter: 'Filtrar',
  columnMenuHideColumn: 'Ocultar columna',
  columnMenuUnsort: 'Quitar orden',
  columnMenuSortAsc: 'Ordenar ascendente',
  columnMenuSortDesc: 'Ordenar descendente',
  footerRowSelected: (count) => `${count.toLocaleString()} fila(s) seleccionada(s)`,
  MuiTablePagination: {
    labelRowsPerPage: 'Filas por página:',
    labelDisplayedRows: ({ from, to, count }) =>
      `${from}-${to} de ${count !== -1 ? count : `más de ${to}`}`,
  },
};

export const formatGridValue = (value) => {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(', ') : 'N/A';
  }

  return value === null || value === undefined || value === '' ? 'N/A' : value;
};

export const renderTextCell = (params) => (
  <Box
    title={String(formatGridValue(params.value))}
    sx={{
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      width: '100%',
    }}
  >
    {formatGridValue(params.value)}
  </Box>
);

const ProjectDataGrid = ({
  title,
  rows,
  columns,
  loading = false,
  className,
  actions,
  filters,
  getRowId,
  height = '70vh',
  pageSize = 10,
  noRowsLabel = 'No se encontraron registros',
}) => {
  const apiRef = useGridApiRef();
  const preparedColumns = useMemo(() => columns.map((column) => {
    if (column.field !== 'acciones') {
      return column;
    }

    return {
      ...column,
      cellClassName: [column.cellClassName, 'project-data-grid-actionsColumn'].filter(Boolean).join(' '),
      disableColumnMenu: true,
      headerClassName: [column.headerClassName, 'project-data-grid-actionsColumn'].filter(Boolean).join(' '),
      resizable: false,
      width: column.width || 160,
    };
  }), [columns]);
  const hasActionsColumn = preparedColumns.some((column) => column.field === 'acciones');

  useEffect(() => {
    if (!hasActionsColumn || !apiRef.current?.setState) {
      return;
    }

    apiRef.current.setState((state) => ({
      ...state,
      pinnedColumns: {
        left: state.pinnedColumns?.left || [],
        right: [
          ...(state.pinnedColumns?.right || []).filter((field) => field !== 'acciones'),
          'acciones',
        ],
      },
    }));
    apiRef.current.updateRenderContext?.();
    apiRef.current.forceUpdateRenderContext?.();
  }, [apiRef, hasActionsColumn]);

  return (
    <Box className={className} sx={{ width: '100%' }}>
      <Box
        sx={{
          alignItems: 'center',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1.5,
          justifyContent: 'space-between',
          padding: { xs: '14px 12px 8px', md: '20px 20px 10px' },
        }}
      >
        <Box sx={{ alignItems: 'center', display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
          <Typography
            component="h2"
            sx={{
              color: '#691b32',
              fontFamily: 'Montserrat',
              fontSize: { xs: '1.45rem', md: '2rem' },
              fontWeight: 700,
              lineHeight: 1.2,
            }}
          >
            {title}
          </Typography>
          <Chip
            label={`${rows.length.toLocaleString('es-MX')} ${rows.length === 1 ? 'registro' : 'registros'}`}
            size="small"
            sx={{ backgroundColor: 'rgba(105, 27, 50, 0.09)', color: '#691b32', fontWeight: 700 }}
          />
        </Box>
        <Box sx={{ alignItems: 'flex-end', display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {actions}
        </Box>
      </Box>
      {filters && (
        <Box sx={{ px: { xs: 1.5, md: 2.5 }, pb: 1.5 }}>
          {filters}
        </Box>
      )}
      <Box
        sx={{
          backgroundColor: '#fff',
          border: '1px solid rgba(105, 27, 50, 0.12)',
          borderRadius: 3,
          boxShadow: '0 10px 28px rgba(62, 38, 47, 0.10)',
          height,
          margin: { xs: '8px', md: '12px 20px 20px' },
          minHeight: 420,
          overflow: 'hidden',
        }}
      >
        <DataGrid
          aria-label={title}
          apiRef={apiRef}
          rows={rows}
          columns={preparedColumns}
          loading={loading}
          getRowId={getRowId}
          disableRowSelectionOnClick
          columnHeaderHeight={54}
          rowHeight={52}
          showToolbar
          pinnedColumnsSectionSeparator="border-and-shadow"
          pageSizeOptions={[5, 10, 25, 50, 100]}
          initialState={{
            pagination: {
              paginationModel: { pageSize },
            },
          }}
          localeText={{ ...dataGridLocaleText, noRowsLabel }}
          slotProps={{
            toolbar: {
              quickFilterProps: { debounceMs: 300 },
              showQuickFilter: true,
            },
          }}
          sx={{
            border: 'none',
            '& .MuiDataGrid-columnHeaders': {
              backgroundColor: '#f5eef0',
              borderBottom: '1px solid rgba(105, 27, 50, 0.18)',
              color: '#512033',
              fontWeight: 700,
            },
            '& .MuiDataGrid-toolbarContainer': {
              borderBottom: '1px solid #ece6e8',
              gap: 1,
              minHeight: 52,
              padding: '8px 12px',
            },
            '& .MuiDataGrid-toolbarContainer button': {
              color: '#691b32',
              textTransform: 'none',
            },
            '& .MuiDataGrid-cell': {
              alignItems: 'center',
              borderColor: '#eee9eb',
            },
            '& .MuiDataGrid-row:nth-of-type(even)': {
              backgroundColor: '#faf8f9',
            },
            '& .MuiDataGrid-row:hover': {
              backgroundColor: '#f7edf1 !important',
            },
            '& .MuiDataGrid-footerContainer': {
              backgroundColor: '#fff',
              borderTop: '1px solid #e8e1e4',
            },
            '& .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus': {
              outline: '2px solid rgba(157, 36, 73, 0.45)',
              outlineOffset: '-2px',
            },
            '& .project-data-grid-actionsColumn': {
              backgroundColor: '#fff',
              borderLeft: '1px solid rgba(105, 27, 50, 0.22)',
              boxShadow: '-8px 0 12px rgba(0, 0, 0, 0.07)',
            },
            '& .MuiDataGrid-columnHeader.project-data-grid-actionsColumn': {
              backgroundColor: 'rgba(255, 255, 255, 0.98)',
            },
            '& .MuiDataGrid-row:hover .project-data-grid-actionsColumn': {
              backgroundColor: '#f7edf1',
            },
            '& .MuiDataGrid-cell--pinnedRight, & .MuiDataGrid-columnHeader--pinnedRight': {
              backgroundClip: 'padding-box',
            },
          }}
        />
      </Box>
    </Box>
  );
};

export default ProjectDataGrid;
