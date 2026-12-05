/* Carta de ejemplo. Para cargar un local real: copiar este archivo como cartas/<nombre>.js,
   cambiar los datos y abrir las páginas con ?l=<nombre>. "canal" tiene que ser único por local. */
window.CARTA = {
  nombre: "La Farola",
  tagline: "Bar y cocina · local de ejemplo",
  canal: "d7k2xq9fm4",
  mesas: 12,
  secciones: [
    { nombre: "Para picar", items: [
      { id: "papas", nombre: "Papas fritas de la casa", desc: "Cortadas a cuchillo, con alioli.", precio: 290, tags: ["Vegetariano", "Para compartir"] },
      { id: "rabas", nombre: "Rabas", desc: "Con limón y salsa tártara.", precio: 520, tags: ["Para compartir"] },
      { id: "provo", nombre: "Provoleta a la plancha", desc: "Con orégano, tomates secos y pan tostado.", precio: 390, tags: ["Vegetariano"] },
      { id: "empas", nombre: "Empanadas de carne (3)", desc: "Cortada a cuchillo, al horno.", precio: 330 },
      { id: "picada", destacado: true, nombre: "Picada para dos", desc: "Quesos, fiambres, aceitunas, escabeche y pan casero.", precio: 890, tags: ["Para compartir"] }
    ]},
    { nombre: "Platos", items: [
      { id: "chivito", destacado: true, nombre: "Chivito canadiense al plato", desc: "Lomo, panceta, jamón, muzzarella, huevo y fritas.", precio: 690 },
      { id: "mila", nombre: "Milanesa napolitana", desc: "De ternera, con papas fritas o ensalada.", precio: 620 },
      { id: "burger", nombre: "Hamburguesa La Farola", desc: "180 g, cheddar, cebolla caramelizada y pepinos. Con fritas.", precio: 560 },
      { id: "noquis", nombre: "Ñoquis con tuco", desc: "Caseros, con tuco de cocción lenta.", precio: 450 },
      { id: "calabaza", nombre: "Ensalada tibia de calabaza", desc: "Calabaza asada, rúcula, queso de cabra y semillas.", precio: 430, tags: ["Vegetariano", "Sin gluten"] },
      { id: "muzza", nombre: "Pizza muzzarella", desc: "Al horno de barro, para dos.", precio: 420, tags: ["Vegetariano"] },
      { id: "faina", nombre: "Fainá", desc: "La porción.", precio: 120, tags: ["Vegetariano"] }
    ]},
    { nombre: "Bebidas", items: [
      { id: "pinta", nombre: "Cerveza tirada", desc: "Pinta. Rubia, roja o IPA.", precio: 240 },
      { id: "litro", nombre: "Cerveza de litro", desc: "Bien fría, para la mesa.", precio: 330 },
      { id: "medio", nombre: "Medio y medio", desc: "La copa.", precio: 260 },
      { id: "tannat", nombre: "Tannat de la casa", desc: "La copa.", precio: 250 },
      { id: "gin", destacado: true, nombre: "Gin tonic", desc: "Con pepino o pomelo.", precio: 380 },
      { id: "limonada", nombre: "Limonada con menta y jengibre", desc: "Jarra chica.", precio: 190 },
      { id: "refresco", nombre: "Refresco", desc: "Línea Coca-Cola, 350 ml.", precio: 130 },
      { id: "agua", nombre: "Agua", desc: "Con o sin gas, 500 ml.", precio: 110 }
    ]},
    { nombre: "Postres y café", items: [
      { id: "flan", nombre: "Flan casero", desc: "Con dulce de leche o crema.", precio: 230 },
      { id: "chaja", destacado: true, nombre: "Chajá", desc: "Merengue, durazno y crema.", precio: 260 },
      { id: "helado", nombre: "Helado artesanal", desc: "Dos bochas a elección.", precio: 210 },
      { id: "cafe", nombre: "Café", desc: "Expreso.", precio: 110 },
      { id: "cortado", nombre: "Cortado", desc: "", precio: 120 }
    ]}
  ]
};
