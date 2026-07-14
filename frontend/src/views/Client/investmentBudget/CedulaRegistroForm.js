'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Formik, Form, Field, ErrorMessage, useField } from 'formik';
import Select from 'react-select';
import validationSchemaCedula from './validationSchemaCedula';
import ContactSupportIcon from '@mui/icons-material/ContactSupport';
import ErrorIcon from '@mui/icons-material/Error';
import TooltipHelp from '../componentsForm/TooltipHelp';
import DocumentUploadSection from '../componentsForm/DocumentUploadSection';
import Cookies from 'js-cookie';
import ProjectCreationModal from '../componentsForm/ProjectCreationModal';
import Preloader from '../../../components/Preloader';
import { getCsrfToken as requestCsrfToken } from '@/shared/api/authApi';
import { createInvestmentProject } from '@/shared/api/investmentApi';
import styles from '../componentsForm/FormStyles.module.css';

import {
  dependencias,
  organismos,
  unidadPresupuestalPorUnidadResponsable,
  Acuerdos,
  ODS,
  propuestaCampana,
  municipiosDeHidalgo,
  programasSectorialesOptions,
  regionesHGO,
} from '../../../presup_inversion';
import SectionTitle from '../componentsForm/SectionTitle';

// Función para formatear números con comas
const formatNumberWithCommas = (number) => {
  return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

const handleNumericInput = (fieldName, setFieldValue) => (e) => {
  const { value } = e.target;
  const onlyNums = value.replace(/[^0-9]/g, '');
  setFieldValue(fieldName, onlyNums);
};


// Función para refrescar el token CSRF cada 5 minutos
const refreshCsrfToken = async () => {
  try {
    const response = await requestCsrfToken(); // Asegúrate de que esta ruta coincide con tu backend
    const newCsrfToken = response.data.csrfToken;
    Cookies.set('csrftoken', newCsrfToken);
    // console.log('Token CSRF refrescado:', newCsrfToken);
  } catch (error) {
    console.error('Error al refrescar el token CSRF:', error);
  }
};

const useCsrfTokenRefresher = () => {
  useEffect(() => {
    const interval = setInterval(() => {
      refreshCsrfToken();
    }, 5 * 60 * 1000); // Refresca cada 5 minutos

    return () => clearInterval(interval); // Limpiar el intervalo cuando el componente se desmonte
  }, []);
};

const CedulaRegistroForm = () => {
  const fechaHoy = new Date().toISOString().split('T')[0];

  const [applies, setApplies] = useState({
    estudios_factibilidad: false,
    analisis_alternativas: false,
    validacion_normativa: false,
    liberacion_derecho_via: false,
    analisis_costo_beneficio: false,
    expediente_tecnico_docu: false,
    proyecto_ejecutivo: false,
    manifestacion_impacto_ambiental: false,
    fotografia_render_proyecto: false,
    otros_estudios: false,
  });

  // Estado para el modal, el ID del proyecto y el estado de carga
  const [isModalOpen, setModalOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');


  // Combina las dependencias y organismos en una sola lista para el desplegable
  const dependenciasYOrganismos = useMemo(() => {
    const combined = [...dependencias, ...organismos].map((item) => ({ value: item, label: item }));
    return combined;
  }, []);

  // Manejadores de cambios
  const handleApplyChange = (field) => {
    setApplies((prevState) => ({
      ...prevState,
      [field]: !prevState[field],
    }));
  };

  const municipiosOptions = useMemo(() => [
    ...municipiosDeHidalgo.map((mun) => ({ value: mun, label: mun })),
  ], []);

  const regionesOptions = useMemo(() => [
    ...regionesHGO.map((region) => ({ value: region, label: region })),
  ], []);

  const handleCoberturaChange = (selectedOption, setFieldValue) => {
    setFieldValue('cobertura', selectedOption.value);
    setFieldValue('regiones', []);
    setFieldValue('municipios', []);
  };

  const getProgramasOptions = (organismo, dependencia) => {
    const condicionante = organismo !== 'No Aplica' && organismo ? organismo : dependencia;

    if (!condicionante) return [{ value: 'No cuenta con programa', label: 'No cuenta con programa' }];

    const programas = programasSectorialesOptions[condicionante];

    if (!programas || Object.keys(programas).length === 0) {
      return [{ value: 'No cuenta con programa', label: 'No cuenta con programa' }];
    }

    return Object.keys(programas).map(programa => ({ value: programa, label: programa }));
  };

  const getObjetivosOptions = (organismo, dependencia, programa) => {
    if (programa === 'No cuenta con programa') {
      return [{ value: 'No Aplica', label: 'No Aplica' }];
    }

    const condicionante = organismo !== 'No Aplica' && organismo ? organismo : dependencia;

    if (!condicionante || !programa) return [];

    const objetivos = programasSectorialesOptions[condicionante]?.[programa] || [];

    if (objetivos.length === 0) {
      return [{ value: 'No Aplica', label: 'No Aplica' }];
    }

    return objetivos.map(objetivo => ({ value: objetivo, label: objetivo }));
  };
  useCsrfTokenRefresher();

  // Función para enviar el formulario
  const handleSubmit = async (values, { setSubmitting, resetForm, setErrors }) => {
    alert('Iniciando el envío del formulario...');
    console.log('Form data to be submitted:', values);
    setLoading(true); // Muestra el loader al iniciar el envío
    setErrorMessage(''); // Limpiar cualquier mensaje de error previo

    const formData = new FormData();
    for (const key in values) {
      if (Array.isArray(values[key])) {
        if (key === 'regiones' || key === 'municipios') {
          formData.append(key, JSON.stringify(values[key]));
        } else {
          values[key].forEach((file) => {
            if (file instanceof File) {
              formData.append(key, file);
            }
          });
        }
      } else {
        formData.append(key, values[key]);
      }
    }

    // Obtener el token CSRF de las cookies
    const csrfToken = Cookies.get('csrftoken');

    try {
      const response = await createInvestmentProject(formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'X-CSRFToken': csrfToken,
        },
      });

      const createdProjectId = response.data.projInvestment_id;
      setProjectId(createdProjectId);

      alert('Formulario enviado con éxito');
      setModalOpen(true);
      resetForm(); // Reinicia el formulario
    } catch (error) {
      // Determinamos si hay respuesta del servidor y capturamos el mensaje de error
      let errorMsg = 'Formulario no enviado. Valida que todos los campos estén llenos y tu conexión a internet.';

      if (error.response) {
        if (error.response.data && typeof error.response.data === 'object') {
          // Si es un objeto, mostramos los errores del servidor detalladamente
          errorMsg = `Error al enviar el formulario: ${JSON.stringify(error.response.data)}`;
        } else {
          // Si es un string, lo mostramos directamente
          errorMsg = `Error al enviar el formulario: ${error.response.data}`;
        }
      } else {
        errorMsg = `Error al enviar el formulario: ${error.message}`;
      }

      // Mostramos el mensaje de error al usuario
      setErrorMessage(errorMsg);

      setErrors({
        general: (
          <div>
            <ErrorIcon style={{ color: 'red', marginRight: '5px' }} />
            {errorMsg}
          </div>
        ),
      });
    } finally {
      setLoading(false); // Oculta el loader después de enviar
      setSubmitting(false); // Finaliza el estado de envío
    }
  };


  return (
    <section className={styles.formularioContainer}>
      <div className={styles.banner}>
        <h1>Anteproyecto para el Presupuesto de Inversión 2025</h1>
      </div>

      {loading && <Preloader />}
      {errorMessage && <div className={styles.errorMessage}>{errorMessage}</div>}

      <Formik
        initialValues={{
          nombre_dependencia: '',
          area_adscripcion: '',
          nombre_registrante: '',
          apellido_paterno: '',
          apellido_materno: '',
          correo: '',
          telefono: '',
          extension: '',
          fecha_registro: fechaHoy,
          ejercicio_fiscal: '',
          dependencia: '',
          organismo: '',
          unidad_responsable: '',
          unidad_presupuestal: '',
          nombre_proyecto: '',
          descripcion_proyecto: '',
          situacion_actual: '',
          tipo_obra: '',
          calendario_ejecucion: '',
          beneficio_social: '',
          beneficio_economico: '',
          numero_beneficiarios: '',
          inversion_presupuestada: '',
          cobertura: '',
          regiones: [],
          municipios: [],
          ods: '',
          plan_estatal: '',
          objetivo_ped: '',
          estrategia_ped: '',
          linea_accion_ped: '',
          indicador_ped: '',
          programa_sectorial: '',
          objetivo_programa: '',
          propuesta_campana: '',
          cual_propuesta: '',
          prioridad: '',
          expediente_tecnico: '',
          estudios_factibilidad: [],
          analisis_alternativas: [],
          validacion_normativa: [],
          liberacion_derecho_via: [],
          analisis_costo_beneficio: [],
          expediente_tecnico_docu: [],
          proyecto_ejecutivo: [],
          manifestacion_impacto_ambiental: [],
          fotografia_render_proyecto: [],
          otros_estudios: [],
        }}
        validationSchema={validationSchemaCedula}
        onSubmit={handleSubmit}
        validateOnChange={true}
        validateOnBlur={true}
      >
        {({ setFieldValue, values, isSubmitting, errors, isValid, touched }) => {
          const programasOptions = getProgramasOptions(values.organismo, values.dependencia);
          const objetivosOptions = getObjetivosOptions(values.organismo, values.dependencia, values.programa_sectorial);

          const objetivos = values.plan_estatal ? Acuerdos[values.plan_estatal]?.objetivos || [] : [];
          const estrategias = values.objetivo_ped ? Acuerdos[values.plan_estatal]?.estrategias[values.objetivo_ped] || [] : [];
          const lineasAccion = values.estrategia_ped ? Acuerdos[values.plan_estatal]?.lineasAccion[values.estrategia_ped] || [] : [];
          const indicadores = values.linea_accion_ped ? Acuerdos[values.plan_estatal]?.indicadores[values.linea_accion_ped] || [] : [];

          return (
            <Form>
              {/* Registro del Responsable del Proyecto */}
              <SectionTitle title="Registro del Responsable del Proyecto" />
              <div className={styles.formRow}>
                <CustomSelectField name="nombre_dependencia" label="Nombre de la Dependencia u Organismo" options={dependenciasYOrganismos} placeholder="Selecciona una opción" tooltipText="Indica la dependencia o el organismo que presenta el proyecto." />
                <FieldGroup name="area_adscripcion" label="Área de Adscripción" type="text" tooltipText="Proporciona el área de adscripción del responsable del registro." />
              </div>
              <div className={styles.formRow}>
                <FieldGroup name="nombre_registrante" label="Nombre(s) de quien registra" type="text" tooltipText="Proporciona tu nombre como responsable de este registro." />
                <FieldGroup name="apellido_paterno" label="Apellido Paterno" type="text" tooltipText="Indica tu apellido paterno." />
                <FieldGroup name="apellido_materno" label="Apellido Materno" type="text" tooltipText="Indica tu apellido materno." />
              </div>
              <div className={styles.formRow}>
                <FieldGroup name="correo" label="Correo" type="email" tooltipText="Proporciona tu correo electrónic dando prioridad al institucional en caso de no contar con uno agregar el personal." />
                <FieldGroup name="telefono" label="Teléfono"
                  type="text" note="Debe ser un número de 10 dígitos" maxLength={10} tooltipText="Ingresa un número de teléfono válido de 10 dígitos." onChange={handleNumericInput('telefono', setFieldValue)} />
                <FieldGroup name="extension" label="Extensión (No es Obligatorio)" type="text" maxLength={10} tooltipText="Proporciona la extensión telefónica, si aplica." onChange={handleNumericInput('extension', setFieldValue)} />
              </div>

              {/* Datos Generales del Proyecto */}
              <SectionTitle title="Datos Generales del Proyecto" />
              <div className={styles.formRow}>
                <FieldGroup name="fecha_registro" label="Fecha de Registro" type="date" value={values.fecha_registro} tooltipText="Esta es la fecha en que estás registrando el proyecto y se agrega de manera automática tomando el dato del día en que se elabora." readOnly />
                <CustomSelectField
                  name="ejercicio_fiscal"
                  label="Ejercicio Fiscal"
                  options={['2020', '2021', '2022', '2023', '2024', '2025'].map((year) => ({ value: year, label: year }))}
                  placeholder="Selecciona una opción"
                  tooltipText="Selecciona el ejercicio fiscal al que corresponde el proyecto."
                />
              </div>
              <div className={styles.formRow}>
                <CustomSelectField
                  name="dependencia"
                  label="Dependencia"
                  options={dependencias.map((dep) => ({ value: dep, label: dep }))}
                  placeholder="Selecciona una opción"
                  onChange={(option) => {
                    setFieldValue('dependencia', option.value);
                    setFieldValue('programa_sectorial', '');
                    setFieldValue('objetivo_programa', '');
                  }}
                  tooltipText="Selecciona la dependencia que presenta el proyecto."
                />
                <CustomSelectField
                  name="organismo"
                  label="Organismo"
                  options={organismos.map((org) => ({ value: org, label: org }))}
                  placeholder="Selecciona una opción"
                  onChange={(option) => {
                    setFieldValue('organismo', option.value);
                    setFieldValue('programa_sectorial', '');
                    setFieldValue('objetivo_programa', '');
                  }}
                  tooltipText="Selecciona el organismo que presenta el proyecto, si aplica."
                />
              </div>
              <div className={styles.formRow}>
                <CustomSelectField
                  name="unidad_responsable"
                  label="Unidad Responsable"
                  options={Object.keys(unidadPresupuestalPorUnidadResponsable).map((unidad) => ({ value: unidad, label: unidad }))}
                  placeholder="Selecciona una opción"
                  onChange={(option) => {
                    setFieldValue('unidad_responsable', option.value);
                    setFieldValue('unidad_presupuestal', '');
                  }}
                  tooltipText="De acuerdo al catálogo emitido por la Secretaría de Hacienda, selecciona la unidad responsable del proyecto."
                />
                <CustomSelectField
                  name="unidad_presupuestal"
                  label="Unidad Presupuestal"
                  options={(unidadPresupuestalPorUnidadResponsable[values.unidad_responsable] || []).map((unidad) => ({ value: unidad, label: unidad }))}
                  placeholder="Selecciona una opción"
                  isDisabled={!values.unidad_responsable}
                  tooltipText="De acuerdo al catálogo emitido por la Secretaría de Hacienda, selecciona la unidad presupuestal correspondiente."
                />
              </div>
              <div className={styles.formRow}>
                <FieldGroup name="nombre_proyecto" label="Nombre del Proyecto" type="text" maxLength="250" note="Máximo 250 caracteres" tooltipText="Proporciona un nombre claro y conciso para el proyecto. Asegúrate de que el nombre refleje el objetivo principal del proyecto y sea fácil de identificar para futuras referencias, máximo 250 caracteres." />
              </div>

              {/* Descripción del Proyecto */}
              <SectionTitle title="Descripción del Proyecto" />
              <div className={styles.formRow}>
                <FieldGroup name="descripcion_proyecto" label="Descripción del Proyecto" as="textarea" maxLength="1000" note="Máximo 1000 caracteres" tooltipText="Describe de manera breve y precisa el propósito y alcance del proyecto. Esta descripción ayudará a entender qué se busca lograr con el proyecto y qué necesidades aborda, máximo 1000 caracteres." />
              </div>
              <div className={styles.formRow}>
                <FieldGroup name="situacion_actual" label="Análisis de la situación actual" as="textarea" maxLength="1000" note="Máximo 1000 caracteres" tooltipText="Proporciona un análisis de la situación actual que el proyecto busca resolver. Esto debe incluir detalles sobre el contexto actual y por qué se considera necesario el proyecto, máximo 1000 caracteres." />
              </div>
              <div className={styles.formRow}>
                <CustomSelectField
                  name="tipo_obra"
                  label="Tipo de Obra"
                  options={['Adecuación', 'Ampliación', 'Construcción', 'Equipamiento', 'Mantenimiento', 'Rehabilitación', 'Otra'].map((tipo) => ({ value: tipo, label: tipo }))}
                  placeholder="Selecciona una opción"
                  tooltipText="Indica el tipo de obra que se va a realizar en el proyecto. Esto permitirá identificar la naturaleza del proyecto."
                />
                <CustomSelectField
                  name="calendario_ejecucion"
                  label="Calendario de Ejecución"
                  options={[...Array(12).keys()].map((mes) => ({ value: mes + 1, label: `${mes + 1} meses` }))}
                  placeholder="Selecciona una opción"
                  tooltipText="Selecciona la duración estimada para la ejecución del proyecto en meses. Es importante proporcionar un calendario realista para una planificación efectiva."
                />
              </div>
              <div className={styles.formRow}>
                <FieldGroup name="beneficio_social" label="Beneficio Social" as="textarea" maxLength="500" note="Máximo 500 caracteres" tooltipText="Detalla cómo el proyecto beneficiará socialmente al Estado, Región o Municipio, asi como a la población. Asegúrate de resaltar los impactos positivos en términos de calidad de vida, equidad o bienestar social." />
              </div>
              <div className={styles.formRow}>
                <FieldGroup name="beneficio_economico" label="Beneficio Económico" as="textarea" maxLength="500" note="Máximo 500 caracteres" tooltipText="Especifica los beneficios económicos que el proyecto generará. Asegúrate de ser claro y proporcionar datos cuantificables si es posible." />
              </div>
              <FieldGroup
                name="numero_beneficiarios"
                label="Número Beneficiarios"
                type="text"
                onChange={(e) => {
                  const value = e.target.value.replace(/,/g, '');
                  if (!isNaN(value)) {
                    setFieldValue('numero_beneficiarios', value);
                    e.target.value = formatNumberWithCommas(value);
                  }
                }}
                value={formatNumberWithCommas(values.numero_beneficiarios)}
                note="Debe ser un número entero"
                tooltipText="Introduce el número estimado de personas que se beneficiarán directamente e indirectamente del proyecto."
              />

              {/* Estructura Financiera */}
              <SectionTitle title="Estructura Financiera" />
              <div className={styles.formRow}>
                <FieldGroup
                  name="inversion_presupuestada"
                  label="Inversión Presupuestada"
                  type="text"
                  onChange={(e) => {
                    const value = e.target.value.replace(/,/g, '');
                    if (!isNaN(value)) {
                      setFieldValue('inversion_presupuestada', value);
                      e.target.value = formatNumberWithCommas(value);
                    }
                  }}
                  value={formatNumberWithCommas(values.inversion_presupuestada)}
                  maxLength="250"
                  note="Debe ser un número positivo"
                  tooltipText="Indica el monto total de la inversión presupuestada para la ejecución del proyecto. Asegúrate de que el valor sea preciso y refleje todas las fases del proyecto."
                />
              </div>

              {/* Ubicación del Proyecto */}
              <SectionTitle title="Ubicación del Proyecto" />
              <div className={styles.formRow}>
                <CustomSelectField
                  name="cobertura"
                  label="Cobertura"
                  options={[
                    { value: 'Estatal', label: 'Estatal' },
                    { value: 'Regional', label: 'Regional' },
                    { value: 'Municipal', label: 'Municipal' },
                  ]}
                  placeholder="Selecciona una opción"
                  onChange={(option) => handleCoberturaChange(option, setFieldValue)}
                  tooltipText="Selecciona el ámbito de cobertura del proyecto: Estatal, Regional si cubre una o varias regiones, o Municipal si cubre uno o más municipios."
                />
              </div>
              {values.cobertura === 'Regional' && (
                <div className={styles.formRow}>
                  <CustomSelectField
                    name="regiones"
                    label="Regiones"
                    options={regionesOptions}
                    isMulti={true}
                    placeholder="Selecciona una o más regiones"
                    tooltipText="Selecciona la o las regiones geográficas donde el proyecto estará ubicado. Esto es relevante si el proyecto abarca más de un región dentro del estado."
                    onChange={(selectedOptions) => setFieldValue('regiones', selectedOptions.map(option => option.value))}
                  />
                </div>
              )}
              {values.cobertura === 'Municipal' && (
                <div className={styles.formRow}>
                  <CustomSelectField
                    name="municipios"
                    label="Municipios"
                    options={municipiosOptions}
                    isMulti={true}
                    placeholder="Selecciona uno o más municipios"
                    tooltipText="Selecciona los municipios específicos donde se implementará el proyecto."
                    onChange={(selectedOptions) => setFieldValue('municipios', selectedOptions.map(option => option.value))}
                  />
                </div>
              )}

              {/* Alineación Estratégica */}
              <SectionTitle title="Alineación Estratégica" />
              <div className={styles.formRow}>
                <CustomSelectField
                  name="ods"
                  label="Objetivos de Desarrollo Sostenible"
                  options={ODS.map((objetivo, index) => ({ value: objetivo, label: objetivo }))}
                  placeholder="Selecciona una opción"
                  tooltipText="Selecciona el Objetivo de Desarrollo Sostenible (ODS) de la ONU al que el proyecto contribuye. Los ODS están diseñados para abordar los mayores desafíos globales, como pobreza, desigualdad, y cambio climático."
                />
              </div>
              <div className={styles.formRow}>
                <CustomSelectField
                  name="plan_estatal"
                  label="Plan Estatal de Desarrollo"
                  options={Object.keys(Acuerdos).map((acuerdo, index) => ({ value: acuerdo, label: acuerdo }))}
                  placeholder="Selecciona una opción"
                  onChange={(option) => {
                    setFieldValue('plan_estatal', option.value);
                    setFieldValue('objetivo_ped', '');
                    setFieldValue('estrategia_ped', '');
                    setFieldValue('linea_accion_ped', '');
                    setFieldValue('indicador_ped', '');
                  }}
                  tooltipText="Selecciona el acuerdo dentro del Plan Estatal de Desarrollo (PED) que respalda el proyecto. Este plan guía las políticas y proyectos prioritarios a nivel estatal."
                />
              </div>
              <div className={styles.formRow}>
                <CustomSelectField
                  name="objetivo_ped"
                  label="Objetivo del PED"
                  options={objetivos.map((objetivo, index) => ({ value: objetivo, label: objetivo }))}
                  placeholder="Selecciona una opción"
                  isDisabled={!values.plan_estatal}
                  onChange={(option) => {
                    setFieldValue('objetivo_ped', option.value);
                    setFieldValue('estrategia_ped', '');
                    setFieldValue('linea_accion_ped', '');
                    setFieldValue('indicador_ped', '');
                  }}
                  tooltipText="Selecciona el objetivo dentro del Plan Estatal de Desarrollo que está directamente relacionado con el proyecto. Esto ayudará a justificar la alineación del proyecto con las políticas estatales."
                />
                <CustomSelectField
                  name="estrategia_ped"
                  label="Estrategia del PED"
                  options={estrategias.map((estrategia, index) => ({ value: estrategia, label: estrategia }))}
                  placeholder="Selecciona una opción"
                  isDisabled={!values.objetivo_ped}
                  onChange={(option) => {
                    setFieldValue('estrategia_ped', option.value);
                    setFieldValue('linea_accion_ped', '');
                    setFieldValue('indicador_ped', '');
                  }}
                  tooltipText="Elige la estrategia que el proyecto apoya dentro del Plan Estatal de Desarrollo. Esto muestra cómo el proyecto contribuirá a las metas del estado."
                />
              </div>
              <div className={styles.formRow}>
                <CustomSelectField
                  name="linea_accion_ped"
                  label="Línea de Acción del PED"
                  options={lineasAccion.map((linea, index) => ({ value: linea, label: linea }))}
                  placeholder="Selecciona una opción"
                  isDisabled={!values.estrategia_ped}
                  onChange={(option) => {
                    setFieldValue('linea_accion_ped', option.value);
                    setFieldValue('indicador_ped', '');
                  }}
                  tooltipText="Selecciona la línea de acción específica que el proyecto apoya dentro del Plan Estatal de Desarrollo."
                />
                <CustomSelectField
                  name="indicador_ped"
                  label="Indicador Estratégico del PED"
                  options={indicadores.map((indicador, index) => ({ value: indicador, label: indicador }))}
                  placeholder="Selecciona una opción"
                  isDisabled={!values.linea_accion_ped}
                  tooltipText="Proporciona el indicador estratégico relacionado con el objetivo seleccionado."
                />
              </div>
              <div className={styles.formRow}>
                <CustomSelectField
                  name="programa_sectorial"
                  label="Programa Sectorial/Especial/Institucional"
                  options={programasOptions}
                  placeholder="Selecciona una opción"
                  onChange={(option) => {
                    setFieldValue('programa_sectorial', option.value);
                    setFieldValue('objetivo_programa', '');
                  }}
                  isDisabled={!values.dependencia && !values.organismo}
                  tooltipText="Selecciona el Programa Sectorial, Especial o Institucional al que se adhiere el proyecto. Esto refuerza la alineación con políticas más amplias."
                />
                <CustomSelectField
                  name="objetivo_programa"
                  label="Objetivo del Programa"
                  options={objetivosOptions}
                  placeholder="Selecciona una opción"
                  isDisabled={!values.programa_sectorial}
                  tooltipText="Selecciona el objetivo específico dentro del programa que el proyecto contribuye. Esto proporciona claridad sobre las metas del proyecto dentro de su contexto."
                />
              </div>
              <div className={styles.formRow}>
                <CustomSelectField
                  name="propuesta_campana"
                  label="¿Se relaciona con alguna propuesta de campaña?"
                  options={[
                    { value: 'Sí', label: 'Sí' },
                    { value: 'No', label: 'No' },
                  ]}
                  placeholder="Selecciona una opción"
                  onChange={(option) => {
                    setFieldValue('propuesta_campana', option.value);
                    if (option.value === 'No') {
                      setFieldValue('cual_propuesta', 'No aplica');
                    } else {
                      setFieldValue('cual_propuesta', '');
                    }
                  }}
                  tooltipText="Indica si el proyecto está relacionado con alguna propuesta de campaña del Gobernador."
                />
                <CustomSelectField
                  name="cual_propuesta"
                  label="¿Cuál?"
                  options={
                    values.propuesta_campana === 'Sí'
                      ? propuestaCampana.map((propuesta, index) => ({ value: propuesta, label: propuesta }))
                      : [{ value: 'No aplica', label: 'No aplica' }]
                  }
                  placeholder="Selecciona una opción"
                  isDisabled={values.propuesta_campana !== 'Sí'}
                  tooltipText="Si el proyecto está relacionado con una propuesta de campaña, especifica cuál."
                />
              </div>

              {/* Campo Prioridad */}
              <div className={styles.formRow}>
                <CustomSelectField
                  name="prioridad"
                  label="Prioridad"
                  options={[...Array(100).keys()].map((num) => ({ value: num + 1, label: `${num + 1}` }))}
                  placeholder="Selecciona una opción"
                  tooltipText="Establece la prioridad del proyecto, siendo 1 la más alta. Es importante no repetir números en caso de registrar varios proyectos. Este orden de prioridad es utilizado para evaluar los proyectos."
                />
              </div>

              {/* Anexos del proyecto  */}
              <SectionTitle title="Anexos del proyecto " />
              <div className={styles.formRow}>
                <CustomSelectField
                  name="expediente_tecnico"
                  label="¿Cuenta con expediente técnico Validado?"
                  options={[
                    { value: 'Sí', label: 'Sí' },
                    { value: 'No', label: 'No' },
                  ]}
                  placeholder="Selecciona una opción"
                  tooltipText="Indica si el proyecto ya cuenta con un expediente técnico validado. Un expediente técnico validado es un requisito para garantizar que el proyecto ha sido aprobado en términos técnicos."
                />
              </div>
              <DocumentUploadSection applies={applies} handleApplyChange={handleApplyChange} values={values} setFieldValue={setFieldValue} />

              {Object.keys(errors).length > 0 && touched && !isValid && (
                <div className={styles.errorMessage}>
                  <ErrorIcon style={{ color: 'red', marginRight: '5px' }} />
                  <p>Por favor, revisa el formulario. Los siguientes campos tienen errores:</p>
                  <ul>
                    {Object.keys(errors).map((field) => (
                      <li key={field} className={styles.errorItem}>
                        {field}: {errors[field]}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {errors.general && <div className={styles.errorMessage}>{errors.general}</div>}

              <div className={styles.formRowButton}>
                <button type="submit" className={styles.submitButton} disabled={isSubmitting || loading}>
                  {loading ? 'Enviando...' : 'Enviar'}
                </button>
              </div>
            </Form>
          );
        }}
      </Formik>

      {/* Modal para mostrar el ID del proyecto */}
      <ProjectCreationModal
        isOpen={isModalOpen}
        onRequestClose={() => setModalOpen(false)}
        projectId={projectId}
      />
    </section>
  );
};

// Componente FieldGroup para simplificar la creación de campos, ahora con soporte para Tooltip
const FieldGroup = ({ label, name, note, tooltipText, ...props }) => (
  <div className={styles.formGroup}>
    <label htmlFor={name} style={{ display: 'flex', alignItems: 'center' }}>
      {label}
      {tooltipText && (
        <div className={styles.tooltipIconContainer}>
          <div className={styles.tooltipIconSupport}>
            <ContactSupportIcon style={{ marginLeft: '5px', cursor: 'pointer', color: 'var(--doradoOsc)' }} />
            <TooltipHelp id={`${name}-tooltip`} text={tooltipText} />
          </div>
        </div>
      )}
    </label>
    <Field id={name} name={name} {...props} />
    {note && <p className={styles.fieldNote}>{note}</p>}
    <ErrorMessage name={name} component="div" className={styles.error} />
  </div>
);

// Componente CustomSelectField modificado para integrar React Select con Formik y mostrar tooltip
const CustomSelectField = ({ label, options, name, placeholder, isDisabled = false, tooltipText = '', isMulti = false, onChange }) => {
  const [field, , helpers] = useField(name);

  const handleChange = (selectedOptions) => {
    if (isMulti) {
      const selectedValues = selectedOptions ? selectedOptions.map(option => option.value) : [];
      helpers.setValue(selectedValues);
    } else {
      helpers.setValue(selectedOptions ? selectedOptions.value : '');
    }
    if (onChange) {
      onChange(selectedOptions);
    }
  };

  const selectedOption = options ? (isMulti ? options.filter(option => field.value.includes(option.value)) : options.find(option => option.value === field.value)) : '';

  return (
    <div className={styles.formGroup} style={{ borderRadius: '15px' }}>
      <label htmlFor={name} style={{ display: 'flex', alignItems: 'center' }}>
        {label}
        {tooltipText && (
          <div className={styles.tooltipIconContainer}>
            <div className={styles.tooltipIconSupport}>
              <ContactSupportIcon style={{ marginLeft: '5px', cursor: 'pointer', color: 'var(--doradoOsc)' }} />
              <TooltipHelp id={`${name}-tooltip`} text={tooltipText} />
            </div>
          </div>
        )}
      </label>
      <Select
        className={styles.formSelect}
        id={name}
        options={options}
        name={name}
        value={selectedOption}
        onChange={handleChange}
        placeholder={placeholder}
        isDisabled={isDisabled}
        isMulti={isMulti}
        menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
        styles={{
          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
          control: (base) => ({ ...base, borderRadius: '15px' }),
        }}
        menuPlacement="auto"
      />
      <ErrorMessage name={name} component="div" className={styles.error} />
    </div>
  );
};

export default CedulaRegistroForm;
