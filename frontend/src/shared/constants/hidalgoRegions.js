export const HIDALGO_REGIONS = Object.freeze([
  {
    id: 1,
    name: 'Tula',
    municipalities: [
      'Ajacuba',
      'Atitalaquia',
      'Atotonilco de Tula',
      'Tepeji del Rio de Ocampo',
      'Tepetitlan',
      'Tetepango',
      'Tezontepec de Aldama',
      'Tlahuelilpan',
      'Tlaxcoapan',
      'Tula de Allende',
    ],
  },
  {
    id: 2,
    name: 'Tulancingo',
    municipalities: [
      'Acatlan',
      'Acaxochitlan',
      'Agua Blanca de Iturbide',
      'Cuautepec de Hinojosa',
      'Huehuetla',
      'Metepec',
      'San Bartolo Tutotepec',
      'Santiago Tulantepec',
      'Singuilucan',
      'Tenango de Doria',
      'Tulancingo de Bravo',
    ],
  },
  {
    id: 3,
    name: 'Pachuca',
    municipalities: [
      'Pachuca de Soto',
      'San Agustin Tlaxiaca',
      'Zapotlan de Juarez',
    ],
  },
  {
    id: 4,
    name: 'Huejutla',
    municipalities: [
      'Atlapexco',
      'Calnali',
      'Huautla',
      'Huazalingo',
      'Huejutla de Reyes',
      'Jaltocan',
      'Lolotla',
      'San Felipe Orizatlan',
      'Tlanchinol',
      'Xochiatipan',
      'Yahualica',
    ],
  },
  {
    id: 5,
    name: 'M. de la Reforma',
    aliases: ['Mineral de la Reforma'],
    municipalities: [
      'Epazoyucan',
      'Huasca de Ocampo',
      'Mineral del Chico',
      'Mineral del Monte',
      'Omitlan de Juarez',
      'Mineral de la Reforma',
    ],
  },
  {
    id: 6,
    name: 'Tizayuca',
    municipalities: [
      'Villa de Tezontepec',
      'Tizayuca',
      'Tolcayuca',
      'Zempoala',
    ],
  },
  {
    id: 7,
    name: 'Actopan',
    municipalities: [
      'Actopan',
      'El Arenal',
      'Francisco I. Madero',
      'Mixquiahuala de Juarez',
      'Progreso de Obregon',
      'San Salvador',
      'Santiago de Anaya',
    ],
  },
  {
    id: 8,
    name: 'Ixmiquilpan',
    municipalities: [
      'Alfajayucan',
      'Cardonal',
      'Chilcuautla',
      'Ixmiquilpan',
      'Nicolas Flores',
      'Tasquillo',
      'Zimapan',
    ],
  },
  {
    id: 9,
    name: 'Zacualtipan',
    municipalities: [
      'Atotonilco el Grande',
      'Eloxochitlan',
      'Juarez Hidalgo',
      'San Agustin Metzquititlan',
      'Metztitlan',
      'Molango de Escamilla',
      'Tepehuacan',
      'Tianguistengo',
      'Tlahuiltepa',
      'Xochicoatlan',
      'Zacualtipan',
    ],
  },
  {
    id: 10,
    name: 'Apan',
    municipalities: [
      'Almoloya',
      'Apan',
      'Emiliano Zapata',
      'Tepeapulco',
      'Tlanalapa',
    ],
  },
  {
    id: 11,
    name: 'Huichapan',
    municipalities: [
      'Chapantongo',
      'Huichapan',
      'Nopala de Villagran',
      'Tecozautla',
    ],
  },
  {
    id: 12,
    name: 'Jacala',
    municipalities: [
      'Chapulhuacan',
      'Jacala de Ledezma',
      'La Mision',
      'Pacula',
      'Pisaflores',
    ],
  },
]);

export const normalizeTerritoryText = (value) => (
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
);

export const getRegionByName = (regionName) => {
  const normalizedRegionName = normalizeTerritoryText(regionName);

  return HIDALGO_REGIONS.find((region) => {
    const names = [region.name, ...(region.aliases || [])];
    return names.some((name) => normalizeTerritoryText(name) === normalizedRegionName);
  }) || null;
};

export const getRegionByMunicipality = (municipalityName) => {
  const normalizedMunicipalityName = normalizeTerritoryText(municipalityName);

  return HIDALGO_REGIONS.find((region) => (
    region.municipalities.some((municipality) => (
      normalizeTerritoryText(municipality) === normalizedMunicipalityName
    ))
  )) || null;
};
