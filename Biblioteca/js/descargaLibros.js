/* Script para descargar la lista de libros desde la API */
/* Cargar la lista de libros desde la API y mostrarlos en tarjetas.*/

const fs = require("node:fs/promises");
const path = require("node:path");

// Configuración
const BUSQUEDA = "programming";
const CANTIDAD = 30;

// API de búsqueda de Open Library
const API_URL = "https://openlibrary.org/search.json";
const COVERS_URL = "https://covers.openlibrary.org/b/id";
const REINTENTOS = 2;

const esperar = (milisegundos) =>
    new Promise(resolve => setTimeout(resolve, milisegundos));

async function consultarAPI(url) {
    for (let intento = 0; intento <= REINTENTOS; intento++) {
        const respuesta = await fetch(url);

        if (respuesta.ok) {
            return respuesta;
        }

        if ((respuesta.status === 429 || respuesta.status >= 500) &&
            intento < REINTENTOS) {
            await esperar(1000 * (intento + 1));
            continue;
        }

        throw new Error(`Error HTTP: ${respuesta.status}`);
    }
}

// Función principal
async function descargarLibros() {

    try {

        const url = new URL(API_URL);

        url.searchParams.set("q", BUSQUEDA);
        url.searchParams.set("limit", CANTIDAD);
        url.searchParams.set(
            "fields",
            "key,title,author_name,publisher,first_publish_year,publish_year,isbn,subject,language,cover_i"
        );

        // Consultar API
        const respuesta = await consultarAPI(url);

        const datos = await respuesta.json();

        // Transformar los resultados
        const libros = (Array.isArray(datos.docs) ? datos.docs : []).map(item => {
            const portada = item.cover_i
                ? `${COVERS_URL}/${item.cover_i}-M.jpg`
                : null;
            const isbn = Array.isArray(item.isbn) ? item.isbn : [];
            const autores = Array.isArray(item.author_name) ? item.author_name : [];
            const editoriales = Array.isArray(item.publisher) ? item.publisher : [];
            const idiomas = Array.isArray(item.language) ? item.language : [];
            const fechaPublicacion = item.first_publish_year ??
                (Array.isArray(item.publish_year) ? item.publish_year[0] : null);

            return {
                id: item.key || null,
                titulo: item.title || "Sin título",
                subtitulo: null,
                autores,
                editorial: editoriales[0] || null,
                fechaPublicacion,
                descripcion: null,
                isbn: isbn.map(identificador => ({
                    type: "ISBN",
                    identifier: identificador
                })),
                categorias: Array.isArray(item.subject) ? item.subject : [],
                idioma: idiomas[0]?.split("/").pop() || null,
                imagen: portada,
                enlace: item.key ? `https://openlibrary.org${item.key}` : null
            };
        });

        // Crear carpeta data si no existe
        const directorioData = path.join(__dirname, "..", "data");
        const archivoSalida = path.join(directorioData, "libros.json");

        await fs.mkdir(directorioData, { recursive: true });

        // Guardar JSON
        await fs.writeFile(
            archivoSalida,
            JSON.stringify(libros, null, 4),
            "utf-8"
        );

        console.log(`${libros.length} libros descargados.`);
        console.log(`Archivo guardado en ${archivoSalida}`);

    } catch (error) {

        console.error("Error al descargar libros:", error);
        process.exitCode = 1;

    }

}

// Ejecutar
descargarLibros();
