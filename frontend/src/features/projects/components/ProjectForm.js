'use client';

import React, { createContext, useContext, useState } from 'react';
import { Field, ErrorMessage, useField, useFormikContext } from 'formik';
import Select from 'react-select';
import { municipiosDeHidalgo, unidadesResponsables, dependencias, organismos, ramoPresupuestalOptions, municipiosPorRegion, unidadPresupuestalPorUnidadResponsable, programaPresupuestarioOptions, indicadoresEstrategicosOptions, aplicaOptions, sectorOptions, tipoProyectoOptions, programasSectorialesOptions, modalidadEjecucionOptions, tipoLocalidadOptions, planNacionalOptions, acuerdosTransversalesOptions, odsOptions } from '@/utils';
import SectionTitle from '@/views/Client/componentsForm/SectionTitle';
import DocumentUploadSection from '@/features/projects/components/DocumentUploadSection';
import TooltipHelp from '@/views/Client/componentsForm/TooltipHelp';
import ContactSupportIcon from '@mui/icons-material/ContactSupport';
import { PROJECT_DOCUMENT_FIELDS, VALIDATOR_EVIDENCE_FIELD } from '@/features/projects/projectFormConfig';
import { PROJECT_STATUSES } from '@/shared/projectStatus';
import ConfirmActionDialog from '@/shared/components/ConfirmActionDialog';
import styles from '@/views/Client/componentsForm/FormStyles.module.css';

const ProjectFormContext = createContext(null);

const REQUIRED_FIELDS = new Set([
  'area_adscripcion', 'nombre_registrante', 'apellido_paterno', 'apellido_materno',
  'correo', 'telefono', 'nombre_proyecto', 'tipo_entidad', 'tipo_proyecto', 'sector',
  'impacto', 'unidad_responsable', 'unidad_presupuestal', 'ramo_presupuestal', 'descripcion',
  'situacion_sin_proyecto', 'objetivos', 'metas', 'programa_presupuestario',
  'gasto_programable', 'beneficiarios', 'tiempo_ejecucion', 'modalidad_ejecucion',
  'normativa_aplicable', 'region', 'municipio', 'localidad', 'barrio_colonia',
  'latitud', 'longitud', 'tipo_localidad', 'plan_nacional', 'plan_estatal', 'ods',
  'indicadores_estrategicos', 'indicadores_socioeconomicos',
]);

const isRequiredField = (name, values) => REQUIRED_FIELDS.has(name) || (
  (name === 'dependencia' && values.tipo_entidad === 'Dependencia')
  || (name === 'organismo' && values.tipo_entidad === 'Organismo')
  || (name === 'municipio_ayuntamiento' && values.tipo_entidad === 'Ayuntamiento')
  || (name === 'plan_municipal' && values.tipo_entidad === 'Ayuntamiento')
);

const RequiredMark = () => (
  <span
    className={styles.requiredMark}
    aria-label="Campo obligatorio"
    data-tooltip="Campo obligatorio"
    role="img"
    tabIndex="0"
  >
    *
  </span>
);

const IMPACT_OPTIONS = ['Estatal', 'Regional', 'Metropolitano', 'Municipal']
  .map((value) => ({ value, label: value }));

const handleNumericInput = (fieldName, setFieldValue) => (e) => {
  const { value } = e.target;
  const onlyNums = value.replace(/[^0-9]/g, '');
  setFieldValue(fieldName, onlyNums);
};

const calculateTotalInvestment = (federal, estatal, municipal, otros) => {
  return (
    parseFloat(federal || 0) +
    parseFloat(estatal || 0) +
    parseFloat(municipal || 0) +
    parseFloat(otros || 0)
  ).toFixed(2); // Redondear a 2 decimales
};

const ProjectForm = ({
  setFieldValue,
  values,
  isSubmitting,
  adminMode = false,
  showValidatorEvidence = false,
  onDeleteValidatorEvidence,
  existingDocuments = {},
  formId,
  showSubmitButton = true,
  submitLabel = 'Enviar',
  confirmationTitle = '¿Enviar proyecto?',
  confirmationMessage = 'Verifica que la información sea correcta. Al confirmar se enviará el proyecto y sus documentos.',
  confirmationLabel = 'Sí, enviar',
}) => {
  const { setTouched, submitForm, validateForm } = useFormikContext();
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [entityType, setEntityType] = useState(values.tipo_entidad || '');
  const [selectedUnidadResponsable, setSelectedUnidadResponsable] = useState(values.unidad_responsable || '');
  const [selectedProgramaPresupuestario, setSelectedProgramaPresupuestario] = useState(values.gasto_programable || '');
  const [selectedRegion, setSelectedRegion] = useState(Array.isArray(values.region) ? values.region : []);
  const [selectedPlanEstatal, setSelectedPlanEstatal] = useState(values.plan_estatal || '');

  const [applies, setApplies] = useState(() => Object.fromEntries(
    PROJECT_DOCUMENT_FIELDS.map(({ field }) => [
      field,
      Boolean(existingDocuments[field]?.length || values[field]?.length),
    ]),
  ));

  // Manejadores de cambios
  const handleApplyChange = (field) => {
    setApplies((prevState) => ({
      ...prevState,
      [field]: !prevState[field],
    }));
  };

  const handleRegionChange = (selectedOptions, setFieldValue) => {
    const updatedValues = selectedOptions.map(option => option.value);
    setFieldValue('region', updatedValues);
    setSelectedRegion(updatedValues);
    // Reinicia el campo 'municipio' al cambiar las regiones seleccionadas
    setFieldValue('municipio', '');
  };

  const getRegionByMunicipio = (municipio) => {
    for (const region in municipiosPorRegion) {
      if (municipiosPorRegion[region].includes(municipio)) {
        return region;
      }
    }
    return '';
  };

  const handleMunicipioAyuntamientoChange = (option, setFieldValue) => {
    const municipioValue = option.value;
    // Se guarda el municipio en el campo municipio_ayuntamiento
    setFieldValue('municipio_ayuntamiento', municipioValue);
    // Se asigna el valor en formato array para que cumpla con la validación (se envuelve en array)
    setFieldValue('municipio', [municipioValue]);
    // Se determina la región correspondiente al municipio
    const region = getRegionByMunicipio(municipioValue);
    // Se guarda la región en el campo 'region' (en formato de array ya que es un select multi)
    setFieldValue('region', region ? [region] : []);
    // Actualizamos el estado local para 'selectedRegion'
    setSelectedRegion(region ? [region] : []);
  };


  const getMunicipiosOptions = () => {
    if (!selectedRegion || selectedRegion.length === 0) return [];

    // Combina los municipios de cada región seleccionada
    const allMunicipios = selectedRegion.reduce((acc, region) => {
      const municipios = municipiosPorRegion[region] || [];
      return [...acc, ...municipios];
    }, []);

    // Elimina duplicados
    const uniqueMunicipios = [...new Set(allMunicipios)];

    // Mapea los municipios al formato { value, label }
    return uniqueMunicipios.map(mun => ({ value: mun, label: mun }));
  };


  // const municipiosOptions = [{ value: 'No Aplica', label: 'No Aplica' }, ...municipiosDeHidalgo.map((mun) => ({ value: mun, label: mun }))];

  const getProgramasSIEValue = (tipo_entidad, dependencia, organismo) => {
    if (tipo_entidad === 'municipio_ayuntamiento') {
      return 'No Aplica';
    }

    if (tipo_entidad === 'Dependencia') {
      return programasSectorialesOptions[dependencia] || 'No Aplica';
    }

    if (tipo_entidad === 'Organismo') {
      return programasSectorialesOptions[organismo] || 'No Aplica';
    }

    return 'No Aplica';
  };

  const handleEntityTypeChange = (tipo_entidad, setFieldValue) => {
    setEntityType(tipo_entidad);

    if (tipo_entidad === 'Ayuntamiento') {
      // Se marcan como "No Aplica"
      setFieldValue('dependencia', 'No Aplica');
      setFieldValue('organismo', 'No Aplica');
      setFieldValue('programas_SIE', 'No Aplica');
    } else if (tipo_entidad === 'Dependencia') {
      // Si es Dependencia, los otros campos se marcan como "No Aplica"
      setFieldValue('municipio_ayuntamiento', 'No Aplica');
      setFieldValue('organismo', 'No Aplica');
    } else if (tipo_entidad === 'Organismo') {
      // Si es Organismo, los otros campos se marcan como "No Aplica"
      setFieldValue('municipio_ayuntamiento', 'No Aplica');
      setFieldValue('dependencia', 'No Aplica');
    }
  };

  // Extrae solo los encabezados de indicadoresEstrategicosOptions
  const planEstatalOptions = Object.keys(indicadoresEstrategicosOptions).map(key => ({
    value: key,
    label: key,
  }));

  // Maneja los cambios en plan_estatal
  const handlePlanEstatalChange = (selectedOption, setFieldValue) => {
    const selectedValue = selectedOption ? selectedOption.value : '';
    setSelectedPlanEstatal(selectedValue); // Actualiza el estado de plan_estatal
    setFieldValue('plan_estatal', selectedValue);
    setFieldValue('indicadores_estrategicos', ''); // Resetea el campo indicadores_estrategicos al cambiar plan_estatal
  };

  // Obtiene las opciones de indicadores_estrategicos según el plan_estatal seleccionado
  const getIndicadoresEstrategicosOptions = () => {
    return selectedPlanEstatal
      ? (indicadoresEstrategicosOptions[selectedPlanEstatal] || []).map(option => ({
        value: option,
        label: option,
      }))
      : [];
  };

  const requestSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const errors = await validateForm();
    if (Object.keys(errors).length > 0) {
      await setTouched(Object.fromEntries(Object.keys(errors).map((field) => [field, true])), true);
      return;
    }

    setConfirmSubmitOpen(true);
  };

  const confirmSubmit = () => {
    setConfirmSubmitOpen(false);
    submitForm();
  };

  return (
    <ProjectFormContext.Provider value={{ adminMode, setFieldValue, values }}>
    <form id={formId} className={styles.projectForm} encType="multipart/form-data" onSubmit={requestSubmit}>
      {/* Datos Generales del Proyecto */}
      <SectionTitle title="Generalidades del Proyecto" />
      <div className={styles.formRow}>
        <FieldGroup name="fecha_registro" label="Fecha de Registro" type="date" value={values.fecha_registro} tooltipHelp="Esta es la fecha en que estás registrando el proyecto y se agrega de manera automática tomando el dato del día en que se elabora." readOnly />
      </div>

      <div className={styles.formRow}>
        <CustomSelectField
          name="tipo_entidad"
          label="Tipo de Entidad"
          options={[
            { value: 'Dependencia', label: 'Dependencia' },
            { value: 'Organismo', label: 'Organismo' },
            { value: 'Ayuntamiento', label: 'Ayuntamiento' },
          ]}
          placeholder="Selecciona una opción"
          tooltipHelp="Selecciona el tipo de entidad para el proyecto."
          onChange={(option) => {
            setFieldValue('tipo_entidad', option.value);
            handleEntityTypeChange(option.value, setFieldValue);
          }}
        />

        {entityType === 'Dependencia' && (
          <CustomSelectField
            name="dependencia"
            label="Dependencia"
            options={dependencias.map(dep => ({ value: dep, label: dep }))}
            placeholder="Selecciona una opción"
            tooltipHelp="Selecciona la dependencia que gestiona el proyecto."
            onChange={(option) => {
              setFieldValue('dependencia', option.value);
              setFieldValue('programas_SIE', getProgramasSIEValue('Dependencia', option.value, values.organismo));
            }}
          />
        )}

        {entityType === 'Organismo' && (
          <CustomSelectField
            name="organismo"
            label="Organismo"
            options={organismos.map(org => ({ value: org, label: org }))}
            placeholder="Selecciona una opción"
            tooltipHelp="Selecciona el organismo encargado del proyecto."
            onChange={(option) => {
              setFieldValue('organismo', option.value);
              setFieldValue('programas_SIE', getProgramasSIEValue('Organismo', values.dependencia, option.value));
            }}
          />
        )}

        {entityType === 'Ayuntamiento' && (
          <CustomSelectField
            name="municipio_ayuntamiento"
            label="Ayuntamiento"
            options={municipiosDeHidalgo.map(mun => ({ value: mun, label: mun }))}
            placeholder="Selecciona una opción"
            tooltipHelp="Selecciona el municipio que gestionará el proyecto."
            onChange={(option) => handleMunicipioAyuntamientoChange(option, setFieldValue)}
          />
        )}
        <FieldGroup
          name="nombre_proyecto"
          label="Nombre del Proyecto"
          tooltipHelp="Indica el nombre del proyecto."
        />
      </div>

      <div className={styles.formRow}>
        <FieldGroup
          name="descripcion"
          label="Descripción"
          as="textarea"
          maxLength="1000"
          tooltipHelp="Describe el proyecto. Máximo 1000 caracteres."
          note="Máximo 1000 caracteres."
        />
      </div>

      <div className={styles.formRow}>
        <CustomSelectField
          name="region"
          label="Región"
          options={Object.keys(municipiosPorRegion).map((region) => ({
            value: region,
            label: region,
          }))}
          isMulti
          placeholder="Seleccione una o más regiones"
          tooltipHelp="Selecciona la(s) región(es) donde se encuentra el proyecto."
          onChange={(selectedOptions) => handleRegionChange(selectedOptions, setFieldValue)}
          isDisabled={entityType === 'Ayuntamiento'}
        />

        <CustomSelectField
          name="municipio"
          label="Municipio"
          options={
            entityType === 'Ayuntamiento'
              ? (values.municipio ? [{ value: values.municipio, label: values.municipio }] : [])
              : getMunicipiosOptions()
          }
          placeholder="Seleccione uno o más municipios"
          tooltipHelp="Selecciona el/los municipio(s) correspondientes a la(s) región(es) seleccionada(s)."
          isDisabled={entityType === 'Ayuntamiento' || (!selectedRegion || selectedRegion.length === 0)}
          isMulti={entityType !== 'Ayuntamiento'}
        />

        <FieldGroup
          name="localidad"
          label="Localidad"
          tooltipHelp="Ingresa la localidad donde se llevará a cabo el proyecto. Máximo 250 caracteres."
          type="text"
          maxLength="250"
          placeholder="Localidad (máximo 250 caracteres)"
        />

        <FieldGroup
          name="barrio_colonia"
          label="Barrio/Colonia"
          tooltipHelp="Ingresa el barrio o colonia relacionado al proyecto. Máximo 250 caracteres."
          type="text"
          maxLength="250"
          placeholder="Barrio/Colonia (máximo 250 caracteres)"
        />
      </div>

      <div className={styles.formRow}>
        <FieldGroup
          name="latitud"
          label="Latitud"
          tooltipHelp="Ingresa la latitud geográfica del proyecto. Debe ser un valor numérico."
          type="number"
          step="any"
          placeholder="Latitud (ej. 20.1234)"
        />

        <FieldGroup
          name="longitud"
          label="Longitud"
          tooltipHelp="Ingresa la longitud geográfica del proyecto. Debe ser un valor numérico."
          type="number"
          step="any"
          placeholder="Longitud (ej. -99.5678)"
        />
        <CustomSelectField
          name="tipo_localidad"
          label="Tipo de Localidad"
          options={tipoLocalidadOptions}
          placeholder="Selecciona una opción"
          tooltipHelp="Ingresa el tipo de localidad(es) según corresponda"
        />
      </div>

      {/* Estructura Presupuestal */}
      <SectionTitle title="Estructura Presupuestal" />
      <div className={styles.formRow}>
        <CustomSelectField
          name="sector"
          label="Sector"
          options={sectorOptions.map(opt => ({ value: opt.value, label: opt.label }))}
          placeholder="Selecciona una opción"
          tooltipHelp="Selecciona el sector correspondiente."
          onChange={(option) => {
            setFieldValue('sector', option.value);
            const tipo_proyecto = tipoProyectoOptions[option.value] || '';
            setFieldValue('tipo_proyecto', tipo_proyecto);
          }}
        />
        <FieldGroup
          name="tipo_proyecto"
          label="Tipo de Proyecto"
          tooltipHelp="Este campo se llena automáticamente en base al sector seleccionado."
          readOnly
        />
        <CustomSelectField
          name="impacto"
          label="Impacto"
          options={IMPACT_OPTIONS}
          placeholder="Selecciona una opción"
          tooltipHelp="Selecciona el alcance territorial del proyecto."
        />
      </div>

      <div className={styles.formRow}>
        <CustomSelectField
          name="unidad_responsable"
          label="Unidad Responsable"
          options={unidadesResponsables.map(unidad => ({ value: unidad, label: unidad }))}
          placeholder="Selecciona una opción"
          tooltipHelp="Selecciona la unidad responsable del proyecto."
          onChange={(option) => {
            setFieldValue('unidad_responsable', option.value);
            setSelectedUnidadResponsable(option.value);
            setFieldValue('unidad_presupuestal', ''); // Resetea el campo unidad_presupuestal al cambiar la unidad_responsable
          }}
        />

        {selectedUnidadResponsable && (
          <CustomSelectField
            name="unidad_presupuestal"
            label="Unidad Presupuestal"
            options={unidadPresupuestalPorUnidadResponsable[selectedUnidadResponsable]?.map(unidad => ({ value: unidad, label: unidad })) || []}
            placeholder="Selecciona una opción"
            tooltipHelp="Selecciona la unidad presupuestal correspondiente."
            isDisabled={!selectedUnidadResponsable}
          />
        )}
        <CustomSelectFieldGrouped
          name="ramo_presupuestal"
          label="Ramo Presupuestal"
          options={ramoPresupuestalOptions}
          placeholder="Seleccione una opción"
          tooltipHelp="Selecciona el ramo presupuestal correspondiente."
        // note="Este campo es requerido para el registro del proyecto."
        />
      </div>

      {/* Datos Financieros */}
      <SectionTitle title="Fuentes de Financiamiento" />
      <p>Si no recibes financiamiento de alguna de las siguientes fuentes, por favor, déjalo en cero.</p>
      <div className={styles.formRow}>
        <FieldGroup
          name="inversion_federal"
          label="Inversión Federal"
          type="number"
          tooltipHelp="Indica la inversión de financiamiento federal."
          onChange={(e) => {
            const federalValue = e.target.value;
            setFieldValue('inversion_federal', federalValue);
            const total = calculateTotalInvestment(federalValue, values.inversion_estatal, values.inversion_municipal, values.inversion_otros);
            setFieldValue('inversion_total', total);
          }}
        />
        <FieldGroup
          name="inversion_estatal"
          label="Inversión Estatal"
          type="number"
          tooltipHelp="Indica la inversión de financiamiento estatal."
          onChange={(e) => {
            const estatalValue = e.target.value;
            setFieldValue('inversion_estatal', estatalValue);
            const total = calculateTotalInvestment(values.inversion_federal, estatalValue, values.inversion_municipal, values.inversion_otros);
            setFieldValue('inversion_total', total);
          }}
        />
        <FieldGroup
          name="inversion_municipal"
          label="Inversión Municipal"
          type="number"
          tooltipHelp="Indica la inversión de financiamiento municipal."
          onChange={(e) => {
            const municipalValue = e.target.value;
            setFieldValue('inversion_municipal', municipalValue);
            const total = calculateTotalInvestment(values.inversion_federal, values.inversion_estatal, municipalValue, values.inversion_otros);
            setFieldValue('inversion_total', total);
          }}
        />
        <FieldGroup
          name="inversion_otros"
          label="Otras Inversiones"
          type="number"
          tooltipHelp="Indica cualquier otro tipo de financiamiento."
          onChange={(e) => {
            const otrosValue = e.target.value;
            setFieldValue('inversion_otros', otrosValue);
            const total = calculateTotalInvestment(values.inversion_federal, values.inversion_estatal, values.inversion_municipal, otrosValue);
            setFieldValue('inversion_total', total);
          }}
        />
      </div>

      <div className={styles.formRow}>
        <FieldGroup
          name="inversion_total"
          label="Inversión Total"
          tooltipHelp="Este campo se calcula automáticamente sumando las fuentes de financiamiento."
          readOnly
        />
      </div>

      <SectionTitle title="Resumen del Proyecto" />
      <div className={styles.formRow}>
        <FieldGroup
          name="situacion_sin_proyecto"
          label="Situación Sin Proyecto"
          as="textarea"
          maxLength="1000"
          tooltipHelp="Describe la situación actual sin el proyecto. Máximo 1000 caracteres."
          note="Máximo 1000 caracteres."
        />
      </div>
      <div className={styles.formRow}>
        <FieldGroup
          name="objetivos"
          label="Objetivos"
          as="textarea"
          maxLength="500"
          tooltipHelp="Describe los objetivos del proyecto. Máximo 500 caracteres."
          note="Máximo 500 caracteres."
        />
        <FieldGroup
          name="metas"
          label="Metas Físicas"
          as="textarea"
          maxLength="500"
          tooltipHelp="Indica las metas del proyecto. Máximo 500 caracteres."
          note="Máximo 500 caracteres."
        />
      </div>

      <div className={styles.formRow}>
        <FieldGroup
          name="tiempo_ejecucion"
          label="Tiempo de Ejecución"
          type="number"
          tooltipHelp="Ingresa el tiempo estimado en meses que tomará la obra, incluyendo ejecución y entrega."
          note="Tiempo estimado en meses."
        />

        <CustomSelectField
          name="modalidad_ejecucion"
          label="Modalidad de Ejecución"
          options={modalidadEjecucionOptions}
          placeholder="Selecciona una opción"
          tooltipHelp="Ingresa el tiempo estimado en meses que tomará la obra, incluyendo ejecución y entrega."
          note="Tiempo estimado en meses."
        />
      </div>

      <div className={styles.formRow}>
        <FieldGroup
          name="beneficiarios"
          label="Número de Beneficiarios"
          type="number"
          tooltipHelp="Indica el número de beneficiarios del proyecto."
        />
        <CustomSelectField
          name="gasto_programable"
          label="Gasto Programable"
          options={Object.keys(programaPresupuestarioOptions).map(opt => ({ value: opt, label: opt }))}
          placeholder="Selecciona una opción"
          tooltipHelp="Selecciona el gasto programable."
          onChange={(option) => {
            setFieldValue('gasto_programable', option.value);
            setSelectedProgramaPresupuestario(option.value);
          }}
        />
        {selectedProgramaPresupuestario && (
          selectedProgramaPresupuestario === "23.Municipios" ? (
            // Campo de texto libre
            <FieldGroup
              name="programa_presupuestario"
              label="Programa Presupuestario"
              type="text"
              placeholder="Ingresa el programa presupuestario"
              tooltipHelp="Ingresa el programa presupuestario de forma libre"
            />
          ) : (
            // Campo select con opciones predeterminadas
            <CustomSelectField
              name="programa_presupuestario"
              label="Programa Presupuestario"
              options={programaPresupuestarioOptions[selectedProgramaPresupuestario] ? programaPresupuestarioOptions[selectedProgramaPresupuestario].map(opt => ({ value: opt, label: opt })) : []}
              placeholder="Selecciona una opción"
              tooltipHelp="Selecciona el programa presupuestario."
              isDisabled={!selectedProgramaPresupuestario}
              // options={programaPresupuestarioOptions[selectedProgramaPresupuestario]?.map(opt => ({ value: opt, label: opt })) || []}
              // placeholder="Selecciona una opción"
              // tooltipHelp="Selecciona el programa presupuestario."
              // isDisabled={!selectedProgramaPresupuestario}
            />
          )
        )}
      </div>

      <div className={styles.formRow}>
        <FieldGroup
          name="normativa_aplicable"
          label="Normativa Aplicable Vigente"
          as="textarea"
          maxLength="1500"
          tooltipHelp="Describe la normativa aplicable vigente. Máximo 1500 caracteres."
          note="Máximo 1500 caracteres."
        />
      </div>

      {/* Sección de Alineación Estratégica */}
      <SectionTitle title="Alineación Estratégica" />
      <div className={styles.formRow}>
        <CustomSelectField
          name="plan_nacional"
          label="Plan Nacional de Desarrollo"
          options={planNacionalOptions.map(opt => ({ value: opt, label: opt }))}
          placeholder="Selecciona el plan nacional"
          tooltipHelp="Selecciona el plan nacional de desarrollo al que se alinea el proyecto."
        />

        <CustomSelectField
          name="plan_estatal"
          label="Plan Estatal de Desarrollo"
          options={planEstatalOptions}
          placeholder="Selecciona el plan estatal"
          tooltipHelp="Selecciona el plan estatal de desarrollo al que se alinea el proyecto."
          onChange={(option) => handlePlanEstatalChange(option, setFieldValue)}
        />
      </div>

      {entityType === 'Ayuntamiento' ? (
        <FieldGroup
          name="plan_municipal"
          label="Plan Municipal"
          tooltipHelp="Ingresa el plan municipal de desarrollo."
          as="textarea"
          maxLength="500"
          placeholder="Máximo 500 caracteres"
        />
      ) : (
        <Field
          type="hidden"
          name="plan_municipal"
          value="No Aplica"
        />
      )}

      <div className={styles.formRow}>
        <CustomSelectField
          name="ods"
          label="Objetivos de Desarrollo Sostenible (ODS)"
          options={odsOptions.map(opt => ({ value: opt, label: opt }))}
          placeholder="Selecciona un objetivo de desarrollo sostenible"
          tooltipHelp="Selecciona los ODS al que se alinea el proyecto."
        />
        <CustomSelectField
          name="acuerdos_transversales"
          label="Acuerdos Transversales"
          options={acuerdosTransversalesOptions.map(opt => ({ value: opt, label: opt }))}
          placeholder="Selecciona un acuerdo transversal"
          tooltipHelp="Selecciona los acuerdos transversales relacionados con el proyecto."
        />
      </div>

      {entityType !== 'Ayuntamiento' && (
        <div className={styles.formRow}>
          <FieldGroup
            name="programas_SIE"
            label="Programas Sectoriales-Institucionales-Especiales"
            tooltipHelp="Este campo se llena automáticamente en base al tipo de entidad seleccionado."
            readOnly
            value={values.programas_SIE}
          />
        </div>
      )}

      <SectionTitle title="Mecanismos de Evaluación y Seguimiento a Proyectos " />
      <div className={styles.formRow}>
        <CustomSelectField
          name="indicadores_estrategicos"
          label="Indicadores Estratégicos"
          options={getIndicadoresEstrategicosOptions()}
          placeholder="Selecciona un indicador estratégico"
          tooltipHelp="Selecciona el indicador estratégico correspondiente al plan estatal seleccionado."
          isDisabled={!selectedPlanEstatal}
          onChange={(option) => setFieldValue('indicadores_estrategicos', option.value)}
        />
        <CustomSelectField
          name="indicadores_socioeconomicos"
          label="Indicadores Socioeconomicos"
          options={aplicaOptions}
          placeholder="Selecciona una opción"
          tooltipHelp="Elige Si en caso de aplicar en caso contrario elegir No"
        />
      </div>

      {/* Registro del Responsable del Proyecto */}
      <SectionTitle title="Registro del Responsable del Proyecto" />
      <div className={styles.formRow}>
        <FieldGroup name="area_adscripcion" label="Área de Adscripción" type="text" tooltipHelp="Proporciona el área de adscripción del responsable del registro." />
      </div>
      <div className={styles.formRow}>
        <FieldGroup name="nombre_registrante" label="Nombre(s) de quien registra" type="text" tooltipHelp="Proporciona tu nombre como responsable de este registro." />
        <FieldGroup name="apellido_paterno" label="Apellido Paterno" type="text" tooltipHelp="Indica tu apellido paterno." />
        <FieldGroup name="apellido_materno" label="Apellido Materno" type="text" tooltipHelp="Indica tu apellido materno." />
      </div>
      <div className={styles.formRow}>
        <FieldGroup name="correo" label="Correo" type="email" tooltipHelp="Proporciona tu correo electrónic dando prioridad al institucional en caso de no contar con uno agregar el personal." />
        <FieldGroup name="telefono" label="Teléfono"
          type="text" note="Debe ser un número de 10 dígitos" maxLength={10} tooltipHelp="Ingresa un número de teléfono válido de 10 dígitos." onChange={handleNumericInput('telefono', setFieldValue)} />
        <FieldGroup name="telefono_ext" label="Extensión (No es Obligatorio)" type="text" maxLength={10} tooltipHelp="Proporciona la extensión telefónica, si aplica." onChange={handleNumericInput('telefono_ext', setFieldValue)} />
      </div>

      {/* Documentación */}
      <SectionTitle title="Anexos del proyecto" />
      <DocumentUploadSection
        applies={applies}
        existingDocuments={existingDocuments}
        handleApplyChange={handleApplyChange}
        values={values}
        setFieldValue={setFieldValue}
      />

      {/* Observaciones y Comentarios */}
      <SectionTitle title="Observaciones y Comentarios" />
      <div className={styles.formRow}>
        <FieldGroup
          name="observaciones"
          label="Observaciones"
          as="textarea"
          maxLength="1000"
          tooltipHelp="Agrega información o aclaraciones importantes para complementar este registro. Máximo 1000 caracteres."
          note="Máximo 1000 caracteres."
        />
      </div>

      {adminMode && (
        <>
          <SectionTitle title="Administración y seguimiento" />
          <div className={styles.formRow}>
            <div className={`${styles.formGroup} ${styles.adminToggle}`}>
              <label htmlFor="isBlocked_project">
                <input
                  id="isBlocked_project"
                  type="checkbox"
                  checked={!Boolean(values.isBlocked_project)}
                  onChange={(event) => setFieldValue('isBlocked_project', !event.target.checked)}
                />
                {' '}Habilitar actualización del proyecto al usuario
              </label>
            </div>
            <FieldGroup
              name="porcentaje_avance"
              label="Porcentaje de avance"
              type="number"
              min="0"
              max="100"
            />
            <CustomSelectField
              name="estatus"
              label="Estatus"
              options={[...new Set([values.estatus, ...PROJECT_STATUSES].filter(Boolean))].map((status) => ({
                value: status,
                label: status,
              }))}
              placeholder="Selecciona un estatus"
            />
            <CustomSelectField
              name="situacion"
              label="Situación"
              options={['Vigente', 'Antecedente', 'Cancelado'].map((situation) => ({
                value: situation,
                label: situation,
              }))}
              placeholder="Selecciona una situación"
            />
          </div>
          <div className={styles.formRow}>
            <FieldGroup
              name="retroalimentacion"
              label="Retroalimentación"
              as="textarea"
              maxLength="2000"
              note="Comentarios generales para el usuario."
            />
          </div>
          {showValidatorEvidence && (
            <ValidatorEvidenceUpload
              existingDocuments={existingDocuments[VALIDATOR_EVIDENCE_FIELD.field] || []}
              files={values[VALIDATOR_EVIDENCE_FIELD.field] || []}
              setFiles={(files) => setFieldValue(VALIDATOR_EVIDENCE_FIELD.field, files)}
              onDeleteExisting={onDeleteValidatorEvidence}
            />
          )}
        </>
      )}

      {showSubmitButton && (
        <button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </button>
      )}
    </form>
    <ConfirmActionDialog
      open={confirmSubmitOpen}
      onClose={() => setConfirmSubmitOpen(false)}
      onConfirm={confirmSubmit}
      title={confirmationTitle}
      message={confirmationMessage}
      confirmLabel={confirmationLabel}
    />
    </ProjectFormContext.Provider>
  );
};

const VALIDATOR_EVIDENCE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.gif,.webp,.bmp,.tif,.tiff';

const ValidatorEvidenceUpload = ({ existingDocuments, files, setFiles, onDeleteExisting }) => {
  const [error, setError] = useState('');
  const available = Math.max(0, 5 - existingDocuments.length - files.length);

  const addFiles = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = '';

    if (selectedFiles.length > available) {
      setError(`Solo puedes agregar ${available} archivo${available === 1 ? '' : 's'} más; el límite total es 5.`);
      return;
    }

    setError('');
    setFiles([...files, ...selectedFiles]);
  };

  return (
    <div className={styles.validatorEvidence}>
      <label htmlFor="validator-evidence">Evidencia del reporte de validador compartido</label>
      <p>Adjunta hasta 5 archivos en total. Solo se aceptan imágenes o documentos PDF.</p>
      <input
        id="validator-evidence"
        type="file"
        accept={VALIDATOR_EVIDENCE_ACCEPT}
        multiple
        disabled={available === 0}
        onChange={addFiles}
      />
      {error && <div className={styles.error} role="alert">{error}</div>}
      {existingDocuments.length > 0 && (
        <FileList title="Evidencias guardadas" documents={existingDocuments} onDelete={onDeleteExisting} />
      )}
      {files.length > 0 && (
        <ul className={styles.validatorEvidenceList}>
          {files.map((file, index) => (
            <li key={`${file.name}-${file.lastModified}-${index}`}>
              <span>{file.name}</span>
              <button type="button" onClick={() => setFiles(files.filter((_, fileIndex) => fileIndex !== index))}>
                Eliminar
              </button>
            </li>
          ))}
        </ul>
      )}
      <small>{existingDocuments.length + files.length} de 5 archivos</small>
    </div>
  );
};

const FileList = ({ title, documents, onDelete }) => (
  <div>
    <strong>{title}:</strong>
    <ul className={styles.validatorEvidenceList}>
      {documents.map((document, index) => {
        const url = document.file || document.url;
        const name = document.name || document.nombre || url?.split('/').pop() || `Evidencia ${index + 1}`;
        return (
          <li key={document.id || url || index}>
            {url ? <a href={url} target="_blank" rel="noopener noreferrer">{name}</a> : name}
            {onDelete && document.id && <button type="button" onClick={() => onDelete(document.id)}>Eliminar</button>}
          </li>
        );
      })}
    </ul>
  </div>
);

const AdminFieldControls = ({ name }) => {
  const context = useContext(ProjectFormContext);
  const lockName = `isBlocked_${name}`;
  const observationName = `observacion_${name}`;

  if (!context?.adminMode || !Object.prototype.hasOwnProperty.call(context.values, lockName)) {
    return null;
  }

  return (
    <div className={styles.adminFieldControls}>
      <label htmlFor={lockName} className={styles.adminCheckboxLabel}>
        <input
          id={lockName}
          type="checkbox"
          checked={!Boolean(context.values[lockName])}
          onChange={(event) => context.setFieldValue(lockName, !event.target.checked)}
        />
        {' '}Habilitar actualización al usuario
      </label>
      {Object.prototype.hasOwnProperty.call(context.values, observationName) && (
        <Field
          as="textarea"
          name={observationName}
          placeholder="Observación o retroalimentación de este campo"
          rows="2"
          className={styles.adminObservation}
        />
      )}
    </div>
  );
};
/// Componente FieldGroup para simplificar la creación de campos, ahora con soporte para Tooltip y notas
const FieldGroup = ({ label, name, note, tooltipHelp, children, ...props }) => {
  const context = useContext(ProjectFormContext);

  return (
    <div className={styles.formGroup}>
      <label htmlFor={name} style={{ display: 'flex', alignItems: 'center' }}>
        {label}
        {isRequiredField(name, context?.values || {}) && <RequiredMark />}
      {tooltipHelp && (
        <div className={styles.tooltipIconContainer}>
          <div className={styles.tooltipIconSupport}>
            <ContactSupportIcon style={{ marginLeft: '5px', cursor: 'pointer', color: 'var(--doradoOsc)' }} />
            <TooltipHelp id={`${name}-tooltip`} text={tooltipHelp} />
          </div>
        </div>
      )}
      </label>
      {/* Si el campo tiene hijos (por ejemplo, un componente personalizado), los renderiza */}
      {children ? children : <Field id={name} name={name} {...props} />}
      {note && <p className={styles.fieldNote}>{note}</p>}
      <ErrorMessage name={name} component="div" className={styles.error} />
      <AdminFieldControls name={name} />
    </div>
  );
};

// Componente CustomSelectField modificado para integrar React Select con Formik y mostrar tooltip
const CustomSelectField = ({ label, options, name, placeholder, isDisabled = false, tooltipHelp = '', isMulti = false, onChange }) => {
  const [field, , helpers] = useField(name);
  const context = useContext(ProjectFormContext);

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

  const selectedValues = Array.isArray(field.value) ? field.value : [];
  const selectedOption = options ? (isMulti ? options.filter(option => selectedValues.includes(option.value)) : options.find(option => option.value === field.value)) : '';

  return (
    <div className={styles.formGroup} style={{ borderRadius: '15px' }}>
      <label htmlFor={name} style={{ display: 'flex', alignItems: 'center' }}>
        {label}
        {isRequiredField(name, context?.values || {}) && <RequiredMark />}
        {tooltipHelp && (
          <div className={styles.tooltipIconContainer}>
            <div className={styles.tooltipIconSupport}>
              <ContactSupportIcon style={{ marginLeft: '5px', cursor: 'pointer', color: 'var(--doradoOsc)' }} />
              <TooltipHelp id={`${name}-tooltip`} text={tooltipHelp} />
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
      <AdminFieldControls name={name} />
    </div>
  );
};

// Implementación del Select con optgroup
const CustomSelectFieldGrouped = ({ label, options, name, placeholder, isDisabled = false, tooltipHelp = '', onChange, note }) => {
  const [field, , helpers] = useField(name);

  const handleChange = (selectedOption) => {
    helpers.setValue(selectedOption ? selectedOption.value : '');
    if (onChange) {
      onChange(selectedOption);
    }
  };

  const selectedOption = options?.find(opt =>
    opt.options.some(option => option.value === field.value)
  )?.options.find(option => option.value === field.value);

  return (
    <FieldGroup
      label={label}
      name={name}
      note={note}
      tooltipHelp={tooltipHelp}
    >
      <Select
        options={options}
        value={selectedOption}
        onChange={handleChange}
        isDisabled={isDisabled}
        placeholder={placeholder}
        menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
        styles={{
          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
          control: (base) => ({ ...base, borderRadius: '15px' }),
        }}
      />
    </FieldGroup>
  );
};
export default ProjectForm;
