const RUTA_DATOS = "data/libros.json";

const catalogo = document.querySelector("#catalogo");
const tarjetaContenido = document.querySelector("#tarjeta-contenido");
const estadoCatalogo = document.querySelector("#estado-catalogo");
const formularioBusqueda = document.querySelector("#busqueda-form");
const entradaBusqueda = document.querySelector("#busqueda-input");
const filtrosCategoria = document.querySelector("#categoria");
const filtrosIdioma = document.querySelector("#idioma");
const botonFiltros = document.querySelector("#aplicar-filtros");
const botonMostrarFiltros = document.querySelector("#filtros-toggle");
const contenedorPrincipal = document.querySelector("#main-content");

const categoriasCatalogo = {
    programacion: {
        nombre: "Programación",
        terminos: ["programming", "programacion", "programmation", "programmeren", "programacao"]
    },
    lenguajes: {
        nombre: "Lenguajes de programación",
        terminos: [
            "programming languages",
            "program language",
            "langage de programmation",
            "lenguaje de programacion",
            "linguagem de programacao"
        ]
    },
    c: {
        nombre: "C",
        terminos: [
            "c (computer program language)",
            "c (langage de programmation)",
            "c (lenguaje de programacion",
            "c (programmeertaal)"
        ]
    },
    cpp: {
        nombre: "C++",
        terminos: ["c++", "c plus plus", "c[plus plus]"]
    },
    java: {
        nombre: "Java",
        terminos: ["java"]
    },
    python: {
        nombre: "Python",
        terminos: ["python"]
    },
    computacion: {
        nombre: "Ciencias de la computación",
        terminos: ["computer science"]
    },
    informatica: {
        nombre: "Computación e informática",
        terminos: ["computers", "computer technology", "computer programs"]
    },
    software: {
        nombre: "Software",
        terminos: ["software"]
    },
    nonfiction: {
        nombre: "No ficción",
        terminos: ["nonfiction", "non fiction"]
    },
    microprocesadores: {
        nombre: "Microprocesadores",
        terminos: ["microprocessor"]
    }
};

const nombresIdiomas = {
    eng: "Inglés",
    spa: "Español",
    fre: "Francés",
    fra: "Francés",
    ger: "Alemán",
    deu: "Alemán",
    ita: "Italiano",
    por: "Portugués",
    pol: "Polaco",
    hin: "Hindi",
    ind: "Indonesio"
};

let libros = [];
let librosVisibles = [];
let textoBusqueda = "";
let categoriasSeleccionadas = [];
let idiomasSeleccionados = [];

function normalizar(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function crearElemento(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto) elemento.textContent = texto;
    return elemento;
}

function mostrarCatalogo(lista = librosVisibles) {
    catalogo.replaceChildren();

    if (lista.length === 0) {
        estadoCatalogo.textContent = "No se encontraron libros con esos criterios.";
        return;
    }

    const fragmento = document.createDocumentFragment();

    lista.forEach(libro => {
        const tarjeta = crearElemento("article", "libro");
        const titulo = crearElemento("h3", "libro-titulo", libro.titulo);
        const autores = crearElemento(
            "p",
            "libro-autores",
            libro.autores?.length ? libro.autores.join(", ") : "Autor desconocido"
        );
        const boton = crearElemento("button", "libro-seleccionar", "Ver detalles");
        boton.type = "button";
        boton.dataset.libroId = libro.id ?? "";

        if (libro.imagen) {
            const portada = document.createElement("img");
            portada.src = libro.imagen;
            portada.alt = `Portada de ${libro.titulo}`;
            portada.loading = "lazy";
            portada.className = "libro-portada";
            tarjeta.append(portada);
        } else {
            tarjeta.append(crearElemento("div", "libro-portada libro-portada-vacia", "Sin portada"));
        }

        tarjeta.append(titulo, autores);
        if (libro.fechaPublicacion) {
            tarjeta.append(crearElemento("p", "libro-fecha", String(libro.fechaPublicacion)));
        }
        tarjeta.append(boton);
        fragmento.append(tarjeta);
    });

    catalogo.append(fragmento);
    estadoCatalogo.textContent = `${lista.length} libros`;
}

function mostrarSeleccion(libro) {
    tarjetaContenido.replaceChildren();

    if (!libro) {
        document.querySelector("#tarjeta").hidden = true;
        return;
    }

    document.querySelector("#tarjeta").hidden = false;
    tarjetaContenido.append(crearElemento("h2", "", libro.titulo));
    if (libro.imagen) {
        const portada = document.createElement("img");
        portada.src = libro.imagen;
        portada.alt = `Portada de ${libro.titulo}`;
        portada.className = "detalle-portada";
        tarjetaContenido.append(portada);
    }

    const categorias = libro.categorias ?? [];
    const isbn = libro.isbn ?? [];
    const datos = [
        ["Autor(es)", libro.autores?.join(", ")],
        ["Editorial", libro.editorial],
        ["Año de publicación", libro.fechaPublicacion],
        ["Idioma", nombresIdiomas[libro.idioma] ?? libro.idioma],
        ["Categorías", categorias.slice(0, 6).join(", ") +
            (categorias.length > 6 ? ` y ${categorias.length - 6} más` : "")],
        ["ISBN", isbn.slice(0, 3).map(item => item.identifier).join(", ") +
            (isbn.length > 3 ? ` y ${isbn.length - 3} más` : "")]
    ];

    datos.forEach(([etiqueta, valor]) => {
        if (valor) {
            tarjetaContenido.append(
                crearElemento("p", "", `${etiqueta}: ${valor}`)
            );
        }
    });

    if (libro.descripcion) {
        tarjetaContenido.append(crearElemento("p", "", libro.descripcion));
    }
    if (libro.enlace) {
        const enlace = crearElemento("a", "", "Ver en Open Library");
        enlace.href = libro.enlace;
        enlace.target = "_blank";
        enlace.rel = "noopener noreferrer";
        tarjetaContenido.append(enlace);
    }
}

function coincideCategoria(libro, categoria) {
    const terminos = categoriasCatalogo[categoria]?.terminos ?? [];
    const materias = (libro.categorias ?? []).map(normalizar);

    return materias.some(materia =>
        terminos.some(termino => materia.includes(normalizar(termino)))
    );
}

function cargarFiltrosCategoria() {
    const categorias = Object.entries(categoriasCatalogo)
        .map(([id, categoria]) => ({
            id,
            nombre: categoria.nombre,
            cantidad: libros.filter(libro => coincideCategoria(libro, id)).length
        }))
        .filter(categoria => categoria.cantidad > 0)
        .sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre));
    const fragmento = document.createDocumentFragment();

    categorias.forEach(categoria => {
        const etiqueta = document.createElement("label");
        const casilla = document.createElement("input");
        casilla.type = "checkbox";
        casilla.value = categoria.id;
        etiqueta.append(
            casilla,
            document.createTextNode(` ${categoria.nombre} (${categoria.cantidad})`)
        );
        fragmento.append(etiqueta);
    });

    filtrosCategoria.replaceChildren(
        crearElemento("legend", "", "Materias del catálogo"),
        fragmento
    );
}

function aplicarFiltros() {
    categoriasSeleccionadas = Array.from(
        filtrosCategoria.querySelectorAll("input:checked"),
        input => input.value
    );
    idiomasSeleccionados = Array.from(
        filtrosIdioma.querySelectorAll("input:checked"),
        input => input.value
    );
    actualizarCatalogo();

    if (window.matchMedia("(max-width: 700px)").matches) {
        cerrarFiltros();
    }
}

function cerrarFiltros() {
    contenedorPrincipal.classList.remove("filtros-abiertos");
    botonMostrarFiltros.setAttribute("aria-expanded", "false");
    botonMostrarFiltros.querySelector(".texto-filtro").textContent =
        " ";
}

function alternarFiltros() {
    const abierto = contenedorPrincipal.classList.toggle("filtros-abiertos");
    botonMostrarFiltros.setAttribute("aria-expanded", String(abierto));
    botonMostrarFiltros.querySelector(".texto-filtro").textContent = abierto ? " " : " ";
}

function buscarLibros() {
    textoBusqueda = normalizar(entradaBusqueda.value);
    actualizarCatalogo();
}

function actualizarCatalogo() {
    librosVisibles = libros.filter(libro => {
        const textoLibro = normalizar(
            `${libro.titulo} ${(libro.autores ?? []).join(" ")}`
        );
        const coincideBusqueda = !textoBusqueda || textoLibro.includes(textoBusqueda);
        const coincideCategorias = categoriasSeleccionadas.length === 0 ||
            categoriasSeleccionadas.some(categoria => coincideCategoria(libro, categoria));
        const idioma = normalizar(libro.idioma);
        const coincideIdioma = idiomasSeleccionados.length === 0 ||
            idiomasSeleccionados.includes(idioma);

        return coincideBusqueda && coincideCategorias && coincideIdioma;
    });

    mostrarCatalogo();
}

function cargarFiltrosIdioma() {
    const idiomas = [...new Set(
        libros.map(libro => libro.idioma).filter(Boolean)
    )].sort();
    const fragmento = document.createDocumentFragment();

    idiomas.forEach(idioma => {
        const etiqueta = document.createElement("label");
        const casilla = document.createElement("input");
        casilla.type = "checkbox";
        casilla.value = normalizar(idioma);
        etiqueta.append(
            casilla,
            document.createTextNode(` ${nombresIdiomas[idioma] ?? idioma}`)
        );
        fragmento.append(etiqueta);
    });

    filtrosIdioma.replaceChildren(fragmento);
}

async function cargarCatalogo() {
    try {
        const respuesta = await fetch(RUTA_DATOS);
        if (!respuesta.ok) {
            throw new Error(`No se pudo cargar el catálogo (HTTP ${respuesta.status}).`);
        }

        const datos = await respuesta.json();
        if (!Array.isArray(datos)) {
            throw new Error("El archivo de catálogo no contiene una lista de libros válida.");
        }

        libros = datos;
        librosVisibles = libros;
        cargarFiltrosCategoria();
        cargarFiltrosIdioma();
        mostrarSeleccion(null);
        mostrarCatalogo();
    } catch (error) {
        console.error("Error al cargar el catálogo:", error);
        estadoCatalogo.textContent =
            "No se pudo cargar el catálogo. Comprueba que data/libros.json exista y abre la página desde un servidor local.";
    }
}

catalogo.addEventListener("click", evento => {
    const boton = evento.target.closest("[data-libro-id]");
    if (!boton) return;

    const libro = libros.find(item => item.id === boton.dataset.libroId);
    mostrarSeleccion(libro);
    document.querySelector("#tarjeta").scrollIntoView({ behavior: "smooth" });
});

formularioBusqueda.addEventListener("submit", evento => {
    evento.preventDefault();
    buscarLibros();
});
entradaBusqueda.addEventListener("input", buscarLibros);
botonFiltros.addEventListener("click", aplicarFiltros);
botonMostrarFiltros.addEventListener("click", alternarFiltros);

cargarCatalogo();
