'use client';

import React, { useState } from 'react';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from '@mui/material';
import { downloadHtmlPdf } from '@/shared/pdf/downloadHtmlPdf';

const MAIN_REQUIREMENTS = [
  ['plantillas', 'PLANTILLAS 2026 (FORMATO)', 'si', true, 1, 936],
  ['cedula', 'CÉDULA DE REGISTRO (EXCEL)', 'si', true, 1, 970],
  ['resumen', 'RESUMEN DE PRESUPUESTO (EXCEL)', 'si', true, 1, 1003],
  ['presupuesto', 'PRESUPUESTO 2026 (EXCEL)', 'si', true, 1, 1036],
  ['generadores', 'GENERADORES 2026 (EXCEL)', 'si', true, 1, 1070],
  ['curva', 'CURVA MASA DE CARRETERA (EXCEL)', 'no', false, 1, 1103],
  ['programa', 'PROGRAMA DE OBRA Y FINANCIERO (EXCEL)', 'si', true, 1, 1137],
  ['acarreos', 'CROQUIS DE ACARREOS (EXCEL)', 'si', true, 1, 1195],
  ['macro', 'CROQUIS DE MACROLOCALIZACIÓN (EXCEL)', 'si', true, 1, 1229],
  ['micro', 'CROQUIS DE MICROLOCALIZACIÓN (EXCEL)', 'si', true, 1, 1288],
  ['ejecutivo', 'PROYECTO EJECUTIVO (PLANOS AUTOCAD)', 'si', true, 1, 1347],
  ['ficha', 'FICHA TÉCNICA Y REPORTE FOTOGRÁFICO (EXCEL)', 'si', true, 2, 185],
  ['socioeconomica', 'INFORMACIÓN SOCIOECONÓMICA (EXCEL)', 'si', true, 2, 244],
  ['memoria', 'MEMORIA DESCRIPTIVA DEL PROYECTO (WORD O EXCEL)', 'si', true, 2, 303],
  ['matriz', 'MATRIZ DE INDICADORES (EXCEL)', 'no', true, 2, 362],
];

const COMPLEMENTARY_REQUIREMENTS = [
  ['pavimento', 'DISEÑO DE PAVIMENTO (FIRMADO POR EL TÉCNICO RESPONSABLE)', 'si', false, 433],
  ['validacion', 'VALIDACIÓN TÉCNICA DE LA DEPENDENCIA NORMATIVA', 'si', false, 484],
  ['identificacion', 'COPIA DEL INE Y CÉDULA PROFESIONAL DEL TÉCNICO RESPONSABLE', 'si', false, 540],
  ['mia', 'OPINIÓN TÉCNICA DE MANIFESTACIÓN DE IMPACTO AMBIENTAL', 'no', true, 624],
];

const STATUS_OPTIONS = [
  ['si', 'Sí'],
  ['no', 'No'],
  ['na', 'No aplica'],
];

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const firstValue = (value) => Array.isArray(value) ? value.filter(Boolean).join(', ') : value || '';

const formatDate = (value, includeYear = true) => {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  const monthName = new Intl.DateTimeFormat('es-MX', { month: 'long' }).format(new Date(year, month - 1, day));
  return includeYear ? `${day} de ${monthName}, ${year}` : `${String(day).padStart(2, '0')} de ${monthName}`;
};

const markPosition = (status, complementary = false) => {
  const positions = complementary
    ? { si: 5.02, no: 5.37, na: 6.08 }
    : { si: 4.75, no: 5.09, na: 5.45 };
  return positions[status];
};

const buildMarks = (requirements, checks, page, complementary = false) => requirements
  .filter(([, , , , itemPage]) => itemPage === page)
  .map(([key, , , , , y]) => {
  const item = checks[key];
  const status = item?.status || 'na';
  const noteLeft = status === 'na'
    ? (complementary ? 6.42 : 5.82)
    : (complementary ? 6.08 : 5.45);
  const note = item?.note ? `<span class="mark note" style="left:${noteLeft}in;top:${y / 144}in">**</span>` : '';
  return `<span class="mark" style="left:${markPosition(status, complementary)}in;top:${y / 144}in">X</span>${note}`;
}).join('');

const buildReviewRows = (requirements, checks) => requirements.map(([key, label, defaultStatus, defaultNote]) => {
  const { status = defaultStatus, note = defaultNote } = checks[key] || {};
  return `<tr><td>${escapeHtml(label)}</td><td>${status === 'si' ? 'X' : ''}</td><td>${status === 'no' ? 'X' : ''}</td><td>${status === 'na' ? 'X ' : ''}${note ? '**' : ''}</td></tr>`;
}).join('');

const buildValidatorHtml = (values, checks) => {
  const body = `Por medio del presente, y referente al proyecto, recibido el día <strong>${escapeHtml(formatDate(values.receivedDate, false))}</strong> en la Unidad de Planeación y Prospectiva de Hidalgo, por parte de <strong>${escapeHtml(values.sender)}</strong>. Me permito hacer de su conocimiento lo siguiente, una vez revisado el expediente por el área técnica de la Dirección General de Proyectos, Estudios y Prospectiva (DGPEyP), y conforme a los criterios establecidos para la revisión técnica, se ha determinado que el expediente se encuentra <strong>${escapeHtml(values.fileStatus)}</strong>. A continuación, se detallan las observaciones correspondientes, con el fin de que puedan ser solventadas en su totalidad.`;
  const notes = [values.noteMia, values.noteEditable, values.noteAutocad].filter(Boolean);

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Validador ${escapeHtml(values.folio)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&display=swap');
    @page { size: Letter; margin: 0; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; }
    .page { position: relative; width: 8.5in; height: 11in; overflow: hidden; background: center/100% 100% no-repeat; break-after: page; font-family: Montserrat, Arial, sans-serif; color: #111; }
    .page:last-child { break-after: auto; }
    .replace { position: absolute; background: #fff; }
    .fit { overflow: hidden; }
    .date { left: 4.12in; top: 1.29in; width: 3.2in; height: .22in; font-size: 11.5pt; text-align: right; white-space: nowrap; }
    .folio { left: 4.15in; top: 1.51in; width: 3.2in; height: .23in; font-size: 11.5pt; text-align: right; white-space: nowrap; }
    .recipient { left: 1.17in; top: 1.88in; width: 5.3in; height: .8in; font-size: 11.5pt; font-weight: 700; line-height: 1.38; text-transform: uppercase; }
    .body { left: 1.16in; top: 2.72in; width: 6.2in; height: 1.96in; font-size: 11.25pt; line-height: 1.52; text-align: justify; }
    .project { left: 1.58in; top: 5.77in; width: 5.2in; height: .47in; padding-top: .05in; font-size: 10.5pt; line-height: 1.35; text-align: center; }
    .mark { position: absolute; z-index: 3; width: .22in; font-size: 11pt; line-height: .2in; text-align: center; }
    .mark.note { width: .28in; }
    .body-tail { left: 1.16in; top: 4.68in; width: 6.2in; height: .24in; }
    .page-two-table { left: 1.15in; top: 1.08in; width: 6.4in; height: 4.08in; padding: .04in .12in; }
    .review-title { margin: .08in 0 .04in; font-size: 11pt; font-style: italic; font-weight: 700; text-align: center; }
    .review-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 8.5pt; line-height: 1.15; }
    .review-table th, .review-table td { border: 1px solid #777; padding: .035in .055in; text-align: center; }
    .review-table th:first-child, .review-table td:first-child { width: 68%; text-align: left; }
    .review-table th:nth-child(2), .review-table th:nth-child(3) { width: 7%; }
    .review-table th:last-child { width: 18%; }
    .review-table.main td { height: .29in; }
    .review-table.complementary td { height: .39in; }
    .notes { left: 1.18in; top: 5.3in; width: 6.35in; height: .62in; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 10.5pt; font-weight: 700; line-height: 1.35; text-align: center; }
    @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
  </style></head><body>
    <section class="page" style="background-image:url('${window.location.origin}/templates/validator/page-1.png')">
      <div class="replace date">Pachuca de Soto, Hgo., a ${escapeHtml(formatDate(values.issueDate))}.</div>
      <div class="replace folio">Oficio No. UPLAPH/${escapeHtml(values.folio)}.</div>
      <div class="replace recipient fit" data-min-font="8.5">${escapeHtml(values.recipientName)},<br>${escapeHtml(values.recipientRole)},<br>MUNICIPIO DE ${escapeHtml(values.municipality)}.</div>
      <div class="replace body fit" data-min-font="10.5">${body}</div>
      <div class="replace body-tail"></div>
      <div class="replace project fit" data-min-font="10.5">“${escapeHtml(values.projectName)} (nombre exacto del proyecto)”</div>
      ${buildMarks(MAIN_REQUIREMENTS, checks, 1)}
    </section>
    <section class="page" style="background-image:url('${window.location.origin}/templates/validator/page-2.png')">
      <div class="replace page-two-table">
        <table class="review-table main"><thead><tr><th>DOCUMENTACIÓN</th><th>SÍ</th><th>NO</th><th>NO APLICA</th></tr></thead><tbody>${buildReviewRows(MAIN_REQUIREMENTS.filter((item) => item[4] === 2), checks)}</tbody></table>
        <div class="review-title">INFORMACIÓN COMPLEMENTARIA</div>
        <table class="review-table complementary"><thead><tr><th>DOCUMENTACIÓN</th><th>SÍ</th><th>NO</th><th>NO APLICA</th></tr></thead><tbody>${buildReviewRows(COMPLEMENTARY_REQUIREMENTS, checks)}</tbody></table>
      </div>
      <div class="replace notes fit" data-min-font="10">${notes.map((note) => `<div>**${escapeHtml(note)}**</div>`).join('')}</div>
    </section>
    <script>
      document.fonts.ready.then(() => document.querySelectorAll('.fit').forEach((element) => {
        const minimum = Number(element.dataset.minFont);
        let size = parseFloat(getComputedStyle(element).fontSize);
        while ((element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth) && size > minimum) {
          size = Math.max(minimum, size - 0.25);
          element.style.fontSize = size + 'px';
        }
      }));
    </script>
  </body></html>`;
};

const openValidatorPdf = (values, checks) => downloadHtmlPdf(
  buildValidatorHtml(values, checks),
  `validador-${values.folio.replace(/[^a-zA-Z0-9_-]+/g, '-')}.pdf`,
);

const createInitialValues = (project) => {
  const municipality = firstValue(project.municipio) || project.municipio_ayuntamiento || '';
  const locality = project.localidad || '';
  const year = new Date().getFullYear();
  const name = [project.nombre_registrante, project.apellido_paterno, project.apellido_materno].filter(Boolean).join(' ');
  return {
    issueDate: new Date().toISOString().slice(0, 10),
    receivedDate: project.fecha_registro || '',
    folio: `DGPEyP/0014/${year}`,
    recipientName: name || '',
    recipientRole: `DELEGADO MUNICIPAL DE LA LOCALIDAD “${locality}”`,
    municipality,
    sender: `del delegado de la localidad “${locality}” municipio de ${municipality}`,
    fileStatus: 'incompleto',
    projectName: project.nombre_proyecto || '',
    noteMia: 'Requiere del estudio de impacto ambiental (MIA)',
    noteEditable: 'Expediente en general versión editable (Word, Excel, DWG)',
    noteAutocad: 'Proyecto Ejecutivo (DWG AutoCAD)',
  };
};

const createInitialChecks = () => Object.fromEntries(
  [...MAIN_REQUIREMENTS, ...COMPLEMENTARY_REQUIREMENTS].map(([key, , status, note]) => [key, { status, note }]),
);

const ValidatorPdfDialog = ({ open, onClose, project = {} }) => {
  const [values, setValues] = useState(() => createInitialValues(project));
  const [checks, setChecks] = useState(createInitialChecks);
  const [generating, setGenerating] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  const setValue = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));
  const setCheck = (key, field) => (event) => setChecks((current) => ({
    ...current,
    [key]: { ...current[key], [field]: field === 'note' ? event.target.checked : event.target.value },
  }));

  const generate = async () => {
    setGenerating(true);
    setDownloadError(false);
    try {
      await openValidatorPdf(values, checks);
    } catch {
      setDownloadError(true);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle sx={{ color: '#691b32', fontWeight: 750 }}>Generar oficio validador</DialogTitle>
      <DialogContent dividers sx={{ background: '#f7f8fa' }}>
        {downloadError && <Alert severity="error" sx={{ mb: 2 }}>No se pudo descargar el PDF. Inténtalo nuevamente.</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>Revisa los parámetros resaltados en la plantilla antes de generar el PDF.</Alert>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          <TextField label="Fecha del oficio" type="date" value={values.issueDate} onChange={setValue('issueDate')} slotProps={{ inputLabel: { shrink: true } }} required />
          <TextField label="Folio después de UPLAPH/" value={values.folio} onChange={setValue('folio')} required />
          <TextField label="Fecha de recepción" type="date" value={values.receivedDate} onChange={setValue('receivedDate')} slotProps={{ inputLabel: { shrink: true } }} required />
          <TextField label="Estado del expediente" value={values.fileStatus} onChange={setValue('fileStatus')} required />
          <TextField label="Nombre del destinatario" value={values.recipientName} onChange={setValue('recipientName')} required />
          <TextField label="Cargo y localidad" value={values.recipientRole} onChange={setValue('recipientRole')} required />
          <TextField label="Municipio" value={values.municipality} onChange={setValue('municipality')} required />
          <TextField label="Nombre exacto del proyecto" value={values.projectName} onChange={setValue('projectName')} required />
          <TextField label="Remitente mencionado en el cuerpo" value={values.sender} onChange={setValue('sender')} required sx={{ gridColumn: '1 / -1' }} />
        </div>

        <h3 style={{ color: '#691b32', margin: '28px 0 12px' }}>Validación documental</h3>
        {[...MAIN_REQUIREMENTS, ...COMPLEMENTARY_REQUIREMENTS].map(([key, label]) => (
          <div key={key} style={{ alignItems: 'center', background: '#fff', border: '1px solid #e3dcdf', borderRadius: 10, display: 'grid', gap: 12, gridTemplateColumns: 'minmax(260px, 1fr) 150px 130px', marginBottom: 8, padding: 10 }}>
            <span>{label}</span>
            <TextField select label="Resultado" size="small" value={checks[key].status} onChange={setCheck(key, 'status')}>
              {STATUS_OPTIONS.map(([value, text]) => <MenuItem key={value} value={value}>{text}</MenuItem>)}
            </TextField>
            <label style={{ alignItems: 'center', display: 'flex', gap: 8 }}>
              <input type="checkbox" checked={checks[key].note} onChange={setCheck(key, 'note')} /> Nota **
            </label>
          </div>
        ))}

        <h3 style={{ color: '#691b32', margin: '28px 0 12px' }}>Notas técnicas</h3>
        <div style={{ display: 'grid', gap: 12 }}>
          <TextField label="Nota MIA" value={values.noteMia} onChange={setValue('noteMia')} />
          <TextField label="Nota de archivos editables" value={values.noteEditable} onChange={setValue('noteEditable')} />
          <TextField label="Nota de proyecto ejecutivo" value={values.noteAutocad} onChange={setValue('noteAutocad')} />
        </div>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          onClick={generate}
          variant="contained"
          startIcon={<PictureAsPdfOutlinedIcon />}
          disabled={generating || !values.issueDate || !values.receivedDate || !values.folio || !values.recipientName || !values.projectName}
          sx={{ background: '#691b32', '&:hover': { background: '#8d2344' } }}
        >
          {generating ? 'Generando…' : 'Descargar PDF'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ValidatorPdfDialog;
