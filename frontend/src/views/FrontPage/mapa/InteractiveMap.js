'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import { getProjects } from '@/shared/api/projectsApi';
import { normalizeArrayResponse } from '@/shared/utils/normalizeApiResponse';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import { municipios_proyectos } from './municipios';
import styles from './InteractiveMap.module.css';

// URL base para los íconos
const iconBaseUrl = "/img_banco/mapa_ico/";

const sectorIcons = {
    Agua: `${iconBaseUrl}Agua.png`,
    "Comunicaciones y Transportes": `${iconBaseUrl}Comunicaciones y Transportes.png`,
    Cultura: `${iconBaseUrl}Cultura.png`,
    Deportes: `${iconBaseUrl}Deportes.png`,
    Educación: `${iconBaseUrl}Educación.png`,
    "Urbanización y Vivienda": `${iconBaseUrl}Urbanización y Vivienda.png`,
};

const InteractiveMap = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [selectedSector, setSelectedSector] = useState('');
    const mapRef = useRef(null);
    const markersRef = useRef(L.markerClusterGroup());
    const zoomHintTimerRef = useRef(null);
    const [projects, setProjects] = useState([]);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [showZoomHint, setShowZoomHint] = useState(false);

    useEffect(() => {
        // Inicializa el mapa
        mapRef.current = L.map('map', {
            // center: [20.5791, -98.9621],
            center: [20.361216627531842, -99.23418728144819],
            zoom: 11,
            zoomControl: false,
            scrollWheelZoom: false,
            minZoom: 8,
            maxZoom: 18
        });

        // Añade la capa base al mapa
        L.tileLayer('http://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
            maxZoom: 20,
            subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
        }).addTo(mapRef.current);

        mapRef.current.attributionControl.setPrefix('');

        const showCtrlScrollHint = () => {
            setShowZoomHint(true);
            if (zoomHintTimerRef.current) {
                clearTimeout(zoomHintTimerRef.current);
            }
            zoomHintTimerRef.current = setTimeout(() => {
                setShowZoomHint(false);
            }, 1800);
        };

        const mapContainer = mapRef.current.getContainer();
        const handleMapWheel = (event) => {
            if (event.target?.closest?.(`.${styles.sidebar}`)) return;

            if (!event.ctrlKey) {
                showCtrlScrollHint();
                return;
            }

            event.preventDefault();
            event.stopPropagation();
            setShowZoomHint(false);

            const map = mapRef.current;
            if (!map) return;

            const zoomDirection = event.deltaY < 0 ? 1 : -1;
            const currentZoom = map.getZoom();
            const nextZoom = Math.max(
                map.getMinZoom(),
                Math.min(map.getMaxZoom(), currentZoom + zoomDirection)
            );

            if (nextZoom !== currentZoom) {
                const mousePosition = L.DomEvent.getMousePosition(event, map.getContainer());
                map.setZoomAround(mousePosition, nextZoom);
            }
        };

        mapContainer.addEventListener('wheel', handleMapWheel, { passive: false });

        // Añadir las áreas geográficas al mapa
        const geojson = L.geoJson(municipios_proyectos, {
            style: {
                fillColor: 'rgba(0, 0, 0, 0.4)',
                weight: 1,
                opacity: 0.7,
                color: '#fff',
                fillOpacity: 0.6
            },
        }).addTo(mapRef.current);

        document.getElementById('selectorMunicipio').addEventListener('change', function () {
            const selectedMunicipio = this.value;
            geojson.eachLayer(function (layer) {
                geojson.resetStyle(layer);
                if (layer.feature.properties.NOMGEO === selectedMunicipio) {
                    layer.setStyle({
                        color: '#691B32',
                        fillColor: '#691B32',
                        fillOpacity: 0.2,
                        weight: 5
                    });
                    mapRef.current.fitBounds(layer.getBounds());
                }
            });
        });

        // Rellenar selector de municipios con opciones
        const selectorMunicipio = document.getElementById('selectorMunicipio');
        municipios_proyectos.features
            .map(municipio => municipio.properties.NOMGEO)
            .sort()
            .forEach(municipio => {
                const option = document.createElement('option');
                option.value = municipio;
                option.textContent = municipio;
                selectorMunicipio.appendChild(option);
            });

        // Ajusta el tamaño del mapa después de la transición
        setTimeout(() => mapRef.current.invalidateSize(), 300);

        // Obtener los datos de los proyectos
        const fetchData = async () => {
            try {
                const extraIds = [
                    '0191b2025562',
                    '0193d2025553',
                    '0191b2025547',
                    '0191b2025530',
                    '0191b2025512',
                    '0191b2025499',
                    '0191b2025490',
                    '0191b2025485',
                    '0191b2025478',
                    '0191b2025469'
                ];
                const response = await getProjects({ projectIds: extraIds });
                const projectRows = normalizeArrayResponse(response.data);

                const filteredProjects = projectRows.filter(
                    project =>
                        extraIds.includes(project.project_id?.toString())
                );
                setProjects(filteredProjects);
                if (filteredProjects.length === 0) {
                    alert('No se encontraron proyectos con estatus "Vinculado".');
                }
            } catch (error) {
                console.error('Error fetching project data:', error);
            }
        };

        fetchData();

        return () => {
            mapContainer.removeEventListener('wheel', handleMapWheel);
            if (zoomHintTimerRef.current) {
                clearTimeout(zoomHintTimerRef.current);
            }
            mapRef.current.remove();
        };
    }, []);

    const addMarkers = useCallback(() => {
        markersRef.current.clearLayers();
        projects
            .filter(project => !selectedSector || project.sector === selectedSector)
            .forEach(project => {
                if (project.latitud && project.longitud) {
                    const iconUrl = sectorIcons[project.sector] || `${iconBaseUrl}default.png`;

                    const customIcon = L.icon({
                        iconUrl: iconUrl,
                        iconSize: [60, 60],
                        iconAnchor: [40, 40],
                        popupAnchor: [0, -32]
                    });

                    const popupContent = `
                    <div class="${styles.popupContent}">
                        <strong class="${styles.popupProjectName}">${project.nombre_proyecto}</strong><br>
                        <span class="${styles.popupLabel}">Tipo de Proyecto:</span> ${project.tipo_proyecto}<br>
                        <span class="${styles.popupLabel}">Sector:</span> ${project.sector}<br>
                        <span class="${styles.popupLabel}">Municipio:</span> ${project.municipio}<br>
                        <span class="${styles.popupLabel}">Descripción:</span> ${project.descripcion}<br>
                        <span class="${styles.popupLabel}">Beneficiarios:</span> ${project.beneficiarios}<br>                       
                    </div>
                    `;

                    const marker = L.marker([project.latitud, project.longitud], { icon: customIcon })
                        .bindPopup(popupContent)
                        .on('click', function () {
                            mapRef.current.setView([project.latitud, project.longitud], mapRef.current.getZoom(), {
                                animate: true
                            });
                            this.openPopup();
                        });

                    markersRef.current.addLayer(marker);
                }
            });
        mapRef.current.addLayer(markersRef.current);
    }, [projects, selectedSector]);

    useEffect(() => {
        if (projects.length > 0) {
            addMarkers();
        }
    }, [projects, selectedSector, addMarkers]);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
        setTimeout(() => mapRef.current.invalidateSize(), 300);
    };

    const toggleFullScreen = () => {
        if (!isFullScreen) {
            if (mapRef.current) {
                mapRef.current.getContainer().requestFullscreen();
            }
        } else {
            if (document.fullscreenElement) {
                document.exitFullscreen();
            }
        }
        setIsFullScreen(!isFullScreen);
    };

    useEffect(() => {
        const handleFullScreenChange = () => {
            if (!document.fullscreenElement) {
                setIsFullScreen(false);
            }
        };

        document.addEventListener('fullscreenchange', handleFullScreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullScreenChange);
        };
    }, []);

    return (
        <section className={styles.mapContainer}>
            <div id='map' className={styles.map}>
                <button
                    id="toggleSidebar"
                    onClick={toggleSidebar}
                    className={`${styles.toggleSidebar} ${isSidebarOpen ? styles.open : ''}`}
                >
                    {isSidebarOpen ? 'Cerrar' : 'Abrir panel de información'}
                </button>

                {/* Icono de Pantalla Completa */}
                <div className={styles.fullscreenButton} onClick={toggleFullScreen}>
                    {isFullScreen ? (
                        <FullscreenExitIcon />
                    ) : (
                        <FullscreenIcon />
                    )}
                </div>

                <div className={`${styles.zoomHint} ${showZoomHint ? styles.visible : ''}`} role="status" aria-live="polite">
                    Para hacer zoom usa Ctrl + scroll
                </div>

                <div className={`${styles.sidebar} ${isSidebarOpen ? styles.open : ''}`}>
                    <p className={styles.sidebarTitle}>Proyectos</p>
                    <label htmlFor="selectorMunicipio">Selecciona por municipio:</label>
                    <select id="selectorMunicipio">
                        <option value="">-- Selecciona por municipio --</option>
                    </select>
                    <label htmlFor="sectorFilter">Filtrar por sector:</label>
                    <select
                        id="sectorFilter"
                        value={selectedSector}
                        onChange={(e) => setSelectedSector(e.target.value)}
                    >
                        <option value="">Todos los Sectores</option>
                        {Object.keys(sectorIcons).map(sector => (
                            <option key={sector} value={sector}>{sector}</option>
                        ))}
                    </select>
                </div>
            </div>
            <div className={styles.mapText}>
                <h2><span>Explora</span> Nuestros <span>Proyectos</span> en el <span>Mapa</span> Interactivo</h2>
                <p>Descubre nuestros proyectos más destacados alrededor de Hidalgo. Navega por el mapa y conoce cómo estamos transformando comunidades con soluciones innovadoras y sostenibles. ¡Haz clic en los marcadores para obtener más detalles sobre cada iniciativa!</p>
            </div>
        </section>
    );
}

export default InteractiveMap;
