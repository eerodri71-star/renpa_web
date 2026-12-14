<div align="center">
  <img src="icon-192.png" width="104" alt="AIS Andalucía">
  <h1>AIS Andalucía</h1>
  <p><strong>Consulta, análisis y gestión de información territorial de las Áreas de Influencia Socioeconómica de Espacios Naturales Protegidos de Andalucía</strong></p>
  <p>Visor web · Versión 2.0</p>
  <p>
    <a href="https://eerodri71-star.github.io/renpa_web/"><strong>Acceder al visor web ↗</strong></a>
    &nbsp;·&nbsp;
    <a href="https://eerodri71-star.github.io/renpa_movil/">Versión móvil</a>
  </p>
  <p>🌿 Andalucía &nbsp;·&nbsp; 🗺️ Información territorial &nbsp;·&nbsp; 📍 Marca Parque Natural</p>
</div>

---

## Sobre AIS Andalucía

AIS Andalucía es una herramienta digital concebida para facilitar la consulta y el análisis territorial de los espacios naturales protegidos de Andalucía y apoyar la planificación, la gestión y la dinamización socioeconómica de sus áreas de influencia.

Integra en un único entorno información cartográfica de los **785 municipios andaluces**, las figuras de protección incluidas en el visor y los establecimientos de la Marca Parque Natural de Andalucía.

El visor web está orientado a la consulta desde ordenador, el análisis de superficies, la exploración cartográfica y el apoyo al trabajo técnico. No requiere instalar software ni crear una cuenta.

## Funcionalidades

| Modalidad de consulta | Qué permite hacer |
| :--- | :--- |
| 🏘️ **Municipio** | Identificar los espacios protegidos que intersectan un término municipal y consultar superficies y porcentajes de ocupación. |
| 🌿 **Espacio natural** | Consultar su delimitación, superficie y distribución entre municipios. |
| 📍 **Punto** | Identificar las figuras de protección de una ubicación a partir de coordenadas, del mapa o del GPS (con permiso del dispositivo). |
| 🗺️ **Provincia** | Analizar la distribución territorial de los espacios protegidos y las superficies de ocupación. |
| 🧭 **Explorar Andalucía** | Navegar por la cartografía y consultar las diferentes figuras de protección. |
| 🍃 **Marca Parque Natural de Andalucía** | Localizar establecimientos y consultar sus productos y servicios certificados. |

Las consultas territoriales incluyen filtros por figuras de protección, leyenda, control de capas y transparencia, mapas base y opciones de exportación CSV. También es posible guardar consultas favoritas en el dispositivo y compartir consultas territoriales.

## Marca Parque Natural de Andalucía

El módulo MPNA facilita el conocimiento de la distribución territorial de los establecimientos certificados y sirve de apoyo a las actuaciones de promoción, dinamización socioeconómica y captación de nuevas empresas.

| Categoría | Información disponible |
| :--- | :--- |
| 🟢 **Producto Natural** | Productos y familias de certificación. |
| 🟠 **Producto Artesanal** | Productos elaborados y familias de certificación. |
| 🔵 **Turismo de Naturaleza** | Servicios y actividades certificados. |

Se pueden combinar filtros por provincia, municipio (con autocompletado), espacio asociado, categoría, familia y nombre de empresa o producto. Cada establecimiento dispone de una ficha con su dirección, localización y certificaciones.

El catálogo distingue establecimientos por localización y espacio certificado. Una misma empresa puede disponer de varios establecimientos; cuando un establecimiento tiene varias categorías en un mismo espacio, se representa mediante los iconos correspondientes sin duplicar su recuento total. Las adscripciones a los espacios protegidos proceden del listado de la Marca, no de una asignación automática por proximidad.
## Cómo empezar

1. Abre el [visor web de AIS Andalucía](https://eerodri71-star.github.io/renpa_web/).
2. Selecciona una modalidad de consulta desde la pantalla de inicio.
3. Busca el ámbito territorial que te interese o explora directamente el mapa.
4. Consulta los resultados, ajusta las capas o exporta los datos territoriales en CSV cuando corresponda.

Para trabajar en local, abre la carpeta del visor con Visual Studio Code y ejecuta `index.html` con Live Server. Se recomienda utilizar un navegador actualizado. Los mapas base externos y la recepción de nuevas ediciones requieren conexión.

## Fuentes de información y alcance

- Cartografía de la Red de Información Ambiental de Andalucía (**REDIAM**): espacios naturales protegidos, Red Natura 2000, reservas de la biosfera y ZEPIM.
- Cartografía de términos municipales de Andalucía (**DERA**).
- Listado de empresas, productos y servicios certificados de la Marca Parque Natural de Andalucía.

La aplicación utiliza cartografía de trabajo derivada de estas fuentes, con correcciones documentadas y cálculos de intersección espacial. Los resultados tienen carácter informativo y de apoyo técnico: no sustituyen las delimitaciones oficiales ni la determinación jurídica de las Áreas de Influencia Socioeconómica. La delimitación de trabajo de la ZEC de Despeñaperros es provisional hasta su validación oficial.

Consulta las fuentes originales en [REDIAM](https://www.juntadeandalucia.es/medioambiente/portal/acceso-rediam) y [DERA — Instituto de Estadística y Cartografía de Andalucía](https://www.juntadeandalucia.es/institutodeestadisticaycartografia/).
## Información técnica

Aplicación web desarrollada en HTML, CSS y JavaScript, publicada mediante GitHub Pages. Los datos cartográficos se preparan previamente mediante operaciones SIG y se distribuyen en archivos locales optimizados para la consulta. El catálogo MPNA se actualiza a través del repositorio de datos compartidos.

| Repositorio | Contenido |
| :--- | :--- |
| [renpa_web](https://github.com/eerodri71-star/renpa_web) | Visor web de escritorio. |
| [renpa_movil](https://github.com/eerodri71-star/renpa_movil) | Aplicación web progresiva para móviles. |
| [renpa_datos](https://github.com/eerodri71-star/renpa_datos) | Datos públicos compartidos de la aplicación. |

Los gestores internos, los listados originales de empresas y los historiales privados de revisión se mantienen fuera de los repositorios públicos.

---

<div align="center">
  <strong>AIS Andalucía</strong><br>
  <em>Información territorial al servicio de la conservación y la dinamización socioeconómica.</em>
</div>
