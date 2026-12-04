// Datos de las especies registradas.
// Para agregar una especie: copiá un bloque entre llaves { ... }, pegalo
// después de una coma, y cambiá los datos.
// El "id" va en minúsculas, sin espacios ni tildes.

const ESPECIES = [
  {
    id: "puma",
    nombreComun: "Puma",
    nombreCientifico: "Puma concolor",

    registro: {
      fecha: "Marzo de 2026",
      lugar: "Güirá Oga, Puerto Iguazú, Misiones",
      condicion: "Animal en cautiverio"
    },

    fotos: [
      {
        archivo: "img/Puma-01.jpg",
        descripcion: "Retrato"
      },
      {
        archivo: "img/Puma-02.jpg",
        descripcion: "Cuerpo Completo"
      }
    ],

    // Lo que observaste vos. Para agregar una, sacá las // de la línea de abajo.
    observaciones: [
      // { texto: "Escribí acá lo que observaste." }
    ],

    // Tus interpretaciones o ideas que todavía no están comprobadas.
    hipotesis: [],

    // Información de fuentes. Cada ítem lleva su fuente.
    publicado: [
      {
        texto: "Clasificación: clase Mammalia, orden Carnivora, familia Felidae, género Puma. Fue descrito por Linnaeus en 1771 con el nombre Felis concolor.",
        fuente: {
          titulo: "Mammal Diversity Database: Puma concolor",
          url: "https://mammaldiversity.org/taxon/1006017"
        }
      },
      {
        texto: "Distribución: ocupa gran parte de América, desde Canadá hasta el sur de Sudamérica, e incluye a la Argentina.",
        fuente: {
          titulo: "Mammal Diversity Database: Puma concolor",
          url: "https://mammaldiversity.org/taxon/1006017"
        }
      },
      {
        texto: "Estado de conservación global: Preocupación Menor (LC) en la Lista Roja de la UICN.",
        fuente: {
          titulo: "Mammal Diversity Database: Puma concolor",
          url: "https://mammaldiversity.org/taxon/1006017"
        }
      },
      {
        texto: "Estado de conservación en Argentina: Preocupación Menor (LC) según la categorización SAREM 2019. La ficha señala que el puma puede estar sufriendo retracciones puntuales en algunas regiones por persecución directa.",
        fuente: {
          titulo: "SAREM (2019). Categorización de los mamíferos de Argentina: Puma concolor",
          url: "https://cma.sarem.org.ar/sites/default/files/pdf_fichas/Puma%20concolor.pdf"
        }
      },
      {
        texto: "Hábitos: es más activo al amanecer y al atardecer. Es solitario y se alimenta sobre todo de ungulados, que caza al acecho y por emboscada.",
        fuente: {
          titulo: "World Land Trust: Puma (Cougar)",
          url: "https://www.worldlandtrust.org/species/puma-cougar/"
        }
      }
    ]
  },
    {
    id: "guanaco",
    nombreComun: "Guanaco",
    nombreCientifico: "Lama guanicoe",

    registro: {
      fecha: "Noviembre 2026",
      lugar: "Bubalcó, Río Negro",
      condicion: "Animal en cautiverio"
    },

    fotos: [
      {
        archivo: "img/guanaco.jpg",
        descripcion: "Guanaco de cuerpo completo"
      }
    ],

        observaciones: [
      {
        texto: "El macho se aproximó con postura imponente cuando me acerqué."
      }
    ],

    hipotesis: [
      {
        texto: "Interpretación: es una conducta territorial."
      }
    ],

    publicado: [
      {
        texto: "Clasificación: clase Mammalia, orden Cetartiodactyla, familia Camelidae. Fue descrito por Müller en 1776. Localmente también se lo conoce como luan.",
        fuente: {
          titulo: "SAREM (2019). Categorización de los mamíferos de Argentina: Lama guanicoe",
          url: "https://cma.sarem.org.ar/sites/default/files/pdf_fichas/Lama%20guanicoe.pdf"
        }
      },
      {
        texto: "Es el camélido silvestre más grande de Sudamérica.",
        fuente: {
          titulo: "Rinaldi García et al. (2025). Notas sobre Mamíferos Sudamericanos 7:e25.1143",
          url: "https://ojs.sarem.org.ar/index.php/nms/article/download/1143/269/10070"
        }
      },
      {
        texto: "Es una especie social y monomórfica (machos y hembras similares) que habita una gran variedad de ambientes.",
        fuente: {
          titulo: "Phenological drivers of ungulate migration in South America (guanacos)",
          url: "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9375948/"
        }
      },
      {
        texto: "Estado de conservación en Argentina: Preocupación Menor (LC) a nivel nacional. La subpoblación de Buenos Aires y La Pampa está categorizada En Peligro Crítico (CR).",
        fuente: {
          titulo: "SAREM (2019). Categorización de los mamíferos de Argentina: Lama guanicoe",
          url: "https://cma.sarem.org.ar/sites/default/files/pdf_fichas/Lama%20guanicoe.pdf"
        }
      },
      {
        texto: "Estado de conservación global: Preocupación Menor (LC) en la evaluación de la UICN de 2016.",
        fuente: {
          titulo: "SAREM (2019). Categorización de los mamíferos de Argentina: Lama guanicoe",
          url: "https://cma.sarem.org.ar/sites/default/files/pdf_fichas/Lama%20guanicoe.pdf"
        }
      },
      {
        texto: "Se estima que su población en Argentina se redujo entre un 90 y un 97% desde la colonización europea.",
        fuente: {
          titulo: "SAREM (2019). Ficha de Lama guanicoe (versión en CORE)",
          url: "https://core.ac.uk/download/343665468.pdf"
        }
      },
    ]
  },
  {
    id: "pavo-real-leucismo",
    nombreComun: "Pavo real (con leucismo)",
    nombreCientifico: "Pavo cristatus",

    registro: {
      fecha: "Noviembre 2026",
      lugar: "Bubalcó, Río Negro",
      condicion: "Animal en cautiverio"
    },

    fotos: [
      {
        archivo: "img/pavoleu.jpg",
        descripcion: "Pavo real con leucismo cuerpo completo"
      },
      {
        archivo: "img/retrato-pavoleu.jpg",
        descripcion: "Retrato pavo real con leucismo"
      }
    ],

        observaciones: [
      {
        texto: "Los ojos conservan su color normal por lo que no es albinismo."
      }
    ],

    hipotesis: [
      {
        texto: "El leucismo es una ausencia hereditaria de células pigmentarias, total o parcial, que deja el plumaje blanco o pálido. A diferencia del albinismo, los ojos conservan su color normal.",
        fuente: {
          titulo: "British Trust for Ornithology: Plumage abnormalities, leucism",
          url: "https://www.bto.org/our-science/projects/gbw/gardens-wildlife/garden-birds/behaviour/plumage/leucism"
        }
      },
    ],

    publicado: [
      {
        texto: "Clasificación: clase Aves, orden Galliformes, familia Phasianidae, género Pavo. Fue descrito por Linneo en 1758. En español se lo llama pavo real común.",
        fuente: {
          titulo: "Ecoregistros: Pavo cristatus",
          url: "https://www.ecoregistros.org/sheet/Pavo-cristatus&idusuario=2255"
        }
      },
      {
        texto: "Es nativo del subcontinente indio (India, Sri Lanka, Pakistán, Nepal, Bangladesh y Bután).",
        fuente: {
          titulo: "BirdLife International: Indian Peafowl, rango y origen",
          url: "https://datazone.birdlife.org/species/factsheet/indian-peafowl-pavo-cristatus/details"
        }
      },
      {
        texto: "Fue introducido en muchos otros países, entre ellos la Argentina, y por eso aquí no es una especie nativa.",
        fuente: {
          titulo: "Wikipedia: Indian peafowl",
          url: "https://wikipedia.com/wiki/Blue_Peafowl"
        }
      },
      {
        texto: "Estado de conservación global: Preocupación Menor (LC). Se considera una especie común y de población estable.",
        fuente: {
          titulo: "BirdLife International: Indian Peafowl, estado de conservación",
          url: "https://datazone.birdlife.org/species/factsheet/indian-peafowl-pavo-cristatus/text"
        }
      },
      {
        texto: "Hábitos: busca alimento y anida en el suelo, pero duerme en lo alto de los árboles. Es omnívoro: come semillas, plantas, frutos, insectos y algunos reptiles pequeños.",
        fuente: {
          titulo: "BirdForum Opus: Indian Peafowl",
          url: "https://www.birdforum.net/opus/Indian%20Peafowl"
        }
      },
    ]
  }
];
