# Visualizador de Trayectoria GPS Profesional

Sistema avanzado para visualizar y analizar recorridos de vehículos con datos GPS en tiempo real.

## 🚀 Características Principales

### ✅ Funcionalidades Implementadas

1. **Carga de Datos GPS**
   - Upload de archivos CSV con datos GPS
   - Parsing automático con soporte para múltiples formatos de columnas
   - Soporte para columnas: Latitud/Longitud, Velocidad, Fecha, Evento, Batería

2. **Mapa Interactivo**
   - Visualización de ruta completa usando Leaflet
   - Marcador animado del vehículo (círculo rojo)
   - El mapa sigue automáticamente al vehículo durante la reproducción
   - Ajuste automático de zoom para mostrar toda la ruta

3. **Reproducción en Tiempo Real**
   - Control Play/Pause para iniciar/pausar la animación
   - Slider de tiempo para navegación manual
   - Actualización dinámica de velocidad y hora
   - Animación suave con intervalos de 50ms

4. **Panel de Estadísticas**
   - Puntos totales del recorrido
   - Velocidad máxima alcanzada
   - Hora de inicio y fin del viaje
   - Estado actual del vehículo (velocidad, hora, ubicación)

5. **Interfaz Profesional**
   - Diseño responsive (mobile-first)
   - Componentes shadcn/ui
   - Modo claro y oscuro
   - Iconos Lucide
   - Sticky footer

## 📋 Formato del Archivo CSV

El visualizador es flexible y soporta múltiples formatos de columnas:

### Columnas Esperadas:
- **Latitud**: Puede ser "Latitud", "Latitude", o "lat"
- **Longitud**: Puede ser "Longitud", "Longitude", o "lng"
- **Velocidad**: Puede ser "Velocidad", "Speed", o "speed"
- **Fecha**: Puede ser "Fecha", "Time", o "timestamp"
- **Opcionales**: Evento, Batería, etc.

### Ejemplo de CSV:
```csv
Fecha,Latitud,Longitud,Velocidad,Evento,Bateria
2025-01-15T08:00:00.000Z,40.7128,-74.0060,0,START,12.5
2025-01-15T08:01:00.000Z,40.7130,-74.0062,15,Moving,12.4
...
```

## 🎯 Cómo Usar

### 1. Abrir la Aplicación
- La aplicación se ejecuta en `http://localhost:3000`
- También puedes usar el Panel de Preview a la derecha

### 2. Cargar Datos GPS
- Haz clic en el botón de carga de archivo
- Selecciona tu archivo CSV con datos GPS
- O descarga el archivo de ejemplo: `/example-gps-data.csv`

### 3. Explorar la Ruta
- Observa el mapa con la ruta completa
- Usa el slider para navegar manualmente por el tiempo
- Presiona "▶ Reproducir" para iniciar la animación
- Presiona "⏸ Pausar" para detener la animación

### 4. Ver Estadísticas
- Panel izquierdo muestra estadísticas generales
- Estado actual muestra velocidad y hora en tiempo real
- Punto actual indica posición en la ruta

## 🎨 Tecnologías Utilizadas

- **Framework**: Next.js 16 con App Router
- **Lenguaje**: TypeScript 5
- **Mapas**: Leaflet.js
- **Parsing CSV**: PapaParse
- **Componentes**: shadcn/ui (Radix UI + Tailwind CSS)
- **Iconos**: Lucide React
- **Estilos**: Tailwind CSS 4

## 🔧 Instalación y Desarrollo

```bash
# Instalar dependencias
bun install

# Ejecutar servidor de desarrollo
bun run dev

# Verificar calidad de código
bun run lint
```

## 📱 Diseño Responsivo

El visualizador se adapta automáticamente a diferentes tamaños de pantalla:

- **Desktop**: Sidebar izquierdo + mapa grande
- **Tablet**: Layout ajustado con controles compactos
- **Mobile**: Stacked layout con controles accesibles

## 🚨 Características Planificadas

### Mejoras Futuras:
1. **Gráfico de Velocidad**: Visualización con Chart.js
2. **Segmentación de Viajes**: Detección automática de paradas y cambios de ruta
3. **Eventos en Timeline**: Marcadores para excesos de velocidad, paradas, ignition
4. **Exportar Video**: Guardar el playback como video/GIF
5. **Reporte PDF**: Generación de reportes certificables
6. **API Backend**: Procesamiento avanzado de datos en el servidor

## 💡 Consejos de Uso

1. **Archivos Grandes**: El visualizador maneja eficientemente miles de puntos
2. **Formato CSV**: Asegúrate de que las columnas tengan los nombres correctos
3. **Navegación**: Usa el slider para saltar a puntos específicos del recorrido
4. **Zoom**: El mapa se ajusta automáticamente al cargar los datos

## 📄 Licencia

Este proyecto es parte del ecosistema Next.js y utiliza tecnologías open-source.

## 🤝 Soporte

Para preguntas o problemas, consulta la documentación oficial de:
- [Next.js](https://nextjs.org/docs)
- [Leaflet](https://leafletjs.com/reference.html)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com)
