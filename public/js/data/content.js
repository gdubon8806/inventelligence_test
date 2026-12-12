/* ============================================================
   data/content.js — Contenido del sitio y del plan de marketing
   Todo el texto sale del Segundo Avance (secciones 4.1 a 4.6).
   ============================================================ */
(function (App) {
  const C = {};

  /* ---------- 4.1 Propuesta de valor ---------- */
  C.valueProposition = 'Inventelligence te dice qué comprar, cuánto y cuándo, y te explica por qué. Así reduces los productos agotados y el dinero inmovilizado en mercancía, sin conocimientos técnicos ni software costoso.';

  C.problems = [
    {
      icon: 'alert', tone: 'alto', title: 'Quiebres de stock',
      text: 'El producto se agota antes de que llegue el nuevo pedido. Pierdes la venta y el cliente compra en otro lugar.',
    },
    {
      icon: 'box', tone: 'exceso', title: 'Exceso de inventario',
      text: 'Compras más de lo necesario. El dinero queda inmovilizado en mercancía de baja rotación, con riesgo de vencimiento u obsolescencia.',
    },
  ];

  C.steps = [
    { icon: 'upload', title: 'Carga tu CSV', text: 'Sube tus ventas históricas, existencias y el tiempo de entrega de cada proveedor.' },
    { icon: 'shield', title: 'Validamos tus datos', text: 'El sistema revisa columnas, números y productos repetidos antes de calcular.' },
    { icon: 'chart', title: 'Pronóstico por producto', text: 'Calcula la demanda esperada y detecta lo que está por agotarse o acumularse.' },
    { icon: 'sparkles', title: 'La IA te explica', text: 'Recibes la orden sugerida con su explicación en lenguaje sencillo.' },
    { icon: 'user', title: 'Tú decides', text: 'Apruebas, ajustas o rechazas. El sistema nunca compra de forma automática.' },
  ];

  C.features = [
    { icon: 'trend', title: 'Pronóstico de demanda', text: 'Basado en tus ventas históricas. Las semanas más recientes pesan más.' },
    { icon: 'alert', title: 'Alertas claras', text: 'Señala los productos próximos a agotarse y los que podrían acumularse.' },
    { icon: 'cart', title: 'Orden de compra sugerida', text: 'Cuánto pedir de cada producto según la entrega del proveedor y un colchón de seguridad.' },
    { icon: 'sparkles', title: 'Explicación con IA', text: 'Cada recomendación viene explicada en lenguaje sencillo, sin fórmulas.' },
    { icon: 'shield', title: 'Cifras verificables', text: 'La IA no inventa números: solo explica los resultados que calcula el sistema.' },
    { icon: 'eye', title: 'Modo bodega con realidad aumentada', text: 'Apunta el celular a la etiqueta del estante y ve encima qué pedir y cuánto.' },
  ];

  C.benefits = [
    { icon: 'trend', title: 'Vende más', text: 'Ten disponibles los productos cuando tus clientes los buscan.' },
    { icon: 'money', title: 'Cuida tu dinero', text: 'Evita comprar mercancía que se quedará en bodega.' },
    { icon: 'clock', title: 'Ahorra tiempo', text: 'Deja de revisar hojas de cálculo durante horas cada semana.' },
    { icon: 'shield', title: 'Decide con confianza', text: 'Cada recomendación viene explicada y la decisión final siempre es tuya.' },
  ];

  C.comparison = {
    columns: ['Excel o registro manual', 'Sistemas ERP', 'Inventelligence'],
    rows: [
      ['Pronóstico de demanda', 'No; depende de la intuición', 'Sí', 'Sí, con base en ventas históricas'],
      ['Explicación de resultados', 'El usuario interpreta los datos solo', 'Reportes técnicos', 'Explicación en lenguaje sencillo con IA'],
      ['Facilidad de implementación', 'Alta', 'Baja; requiere integración y capacitación', 'Alta; basta con un archivo CSV'],
      ['Costo', 'Bajo', 'Alto', 'Accesible para pymes'],
      ['Control de la decisión', 'Del usuario', 'Puede automatizar compras', 'Siempre del usuario (humano en el control)'],
    ],
  };

  /* ---------- 4.2 Segmentos (páginas SEO por segmento) ---------- */
  C.segments = [
    {
      id: 'ferreteria', slug: 'control-inventario-ferreteria', icon: 'tool',
      name: 'Ferreterías', keyword: 'control de inventario para ferretería',
      title: 'Control de inventario para ferreterías',
      why: 'Manejan cientos de productos con rotación muy distinta entre sí.',
      intro: 'Cemento, tornillería, pintura, tubería… En una ferretería conviven productos que se venden todos los días con otros que pasan meses en el estante. El asistente te dice cuáles reponer ya y cuáles dejar de pedir.',
      pains: [
        'Te quedas sin cemento o tornillería un sábado, justo cuando más se vende.',
        'Artículos como candados o llaves de paso pasan meses en bodega.',
        'Cada proveedor tarda distinto en entregar y es difícil calcular cuándo pedir.',
      ],
      examples: ['Cemento gris 42.5 kg', 'Tornillo drywall (caja 100)', 'Pintura látex (galón)', 'Tubo PVC 1/2'],
    },
    {
      id: 'farmacia', slug: 'control-inventario-farmacia', icon: 'pill',
      name: 'Farmacias', keyword: 'control de inventario para farmacia',
      title: 'Control de inventario para farmacias',
      why: 'Los productos vencen; el exceso de inventario genera pérdidas directas.',
      intro: 'En una farmacia, comprar de más no solo inmoviliza dinero: el medicamento puede vencer en el estante. El asistente equilibra la disponibilidad con el riesgo de vencimiento.',
      pains: [
        'Medicamentos próximos a vencer porque se compró más de lo que se vende.',
        'En temporada de gripe se agotan jarabes y analgésicos.',
        'Clientes que se van a otra farmacia cuando falta un producto básico.',
      ],
      examples: ['Acetaminofén 500 mg', 'Jarabe para la tos', 'Amoxicilina 500 mg', 'Suero oral'],
    },
    {
      id: 'distribuidora', slug: 'control-inventario-distribuidora', icon: 'truck',
      name: 'Distribuidoras', keyword: 'sistema de control de inventarios para distribuidoras',
      title: 'Control de inventario para distribuidoras',
      why: 'Compran grandes volúmenes; un error de cantidad cuesta mucho dinero.',
      intro: 'Cuando compras por saco, fardo o contenedor, equivocarte en la cantidad cuesta caro. Además, los tiempos de entrega suelen ser largos. El asistente toma en cuenta ambas cosas.',
      pains: [
        'Proveedores con entregas de 10 a 15 días que obligan a pedir con mucha anticipación.',
        'Bodegas llenas de producto de baja rotación que ocupa espacio y capital.',
        'Clientes mayoristas que cancelan pedidos cuando no hay existencia.',
      ],
      examples: ['Arroz 25 lb (saco)', 'Frijol rojo 25 lb', 'Aceite vegetal (caja 12)', 'Papel higiénico (fardo)'],
    },
    {
      id: 'minimarket', slug: 'control-inventario-minimarket', icon: 'cart',
      name: 'Minimarkets', keyword: 'control de inventario para minimarket',
      title: 'Control de inventario para minimarkets y tiendas de conveniencia',
      why: 'Alta rotación; un producto agotado es una venta perdida al instante.',
      intro: 'En un minimarket el cliente no espera: si no hay agua, refresco o leche, compra en la tienda de enfrente. El asistente vigila los productos de alta rotación todos los días.',
      pains: [
        'Bebidas, leche y pan se agotan en horas pico.',
        'Snacks y artículos varios se acumulan y se vencen.',
        'Pedidos hechos “al ojo” cuando pasa el camión del proveedor.',
      ],
      examples: ['Agua purificada 600 ml', 'Refresco 3 L', 'Leche entera 1 L', 'Pan de molde'],
    },
  ];

  /* ---------- Preguntas frecuentes (objeciones del buyer persona) ---------- */
  C.faq = [
    { q: '¿Es complicado de usar?', a: 'No. Solo necesitas un archivo CSV con tus ventas y existencias, que puedes exportar desde Excel. El asistente te muestra la conclusión y su motivo, no fórmulas.' },
    { q: '¿Cuánto me va a costar?', a: 'La demostración es gratuita y se hace con tus propios datos. Estamos definiendo planes accesibles para pymes; te los compartimos por WhatsApp después de la demostración.' },
    { q: '¿Puedo confiar en lo que recomienda?', a: 'Cada recomendación viene con su explicación y con las cifras que la respaldan. La IA no inventa números: solo explica lo que calculó el sistema. Y la decisión final siempre es tuya.' },
    { q: '¿El sistema compra por mí?', a: 'Nunca. El asistente sugiere una orden de compra; tú la apruebas, la ajustas o la rechazas.' },
    { q: '¿Qué datos necesito?', a: 'Por cada producto: código (SKU), nombre, existencia actual, días que tarda el proveedor en entregar y las ventas de las últimas semanas. El costo unitario es opcional.' },
    { q: '¿Qué pasa con mis datos?', a: 'En la demostración, tus datos se procesan en tu propio navegador y no se envían a ningún servidor. Cuando se usa la IA generativa, solo se envían las cifras resumidas del producto que estás revisando.' },
  ];

  /* ---------- Blog (marketing de contenidos, pilar educativo) ---------- */
  C.blog = [
    {
      slug: 'que-es-el-punto-de-reorden', pillar: 'Educativo', readTime: 4, date: '2026-11-18',
      title: 'Qué es el punto de reorden, explicado con un ejemplo',
      description: 'El punto de reorden te dice en qué momento hacer el pedido para no quedarte sin producto. Te lo explicamos con el caso de una ferretería.',
      body: `
        <p>El <strong>punto de reorden</strong> es la cantidad de existencias a la que debes hacer un nuevo pedido para que el producto no se agote mientras esperas al proveedor. No es una fecha: es un nivel de stock.</p>
        <h2>La idea en una frase</h2>
        <p>Si el proveedor tarda 5 días en entregar, necesitas tener en bodega lo que vas a vender en esos 5 días, más un pequeño colchón por si las ventas suben.</p>
        <h2>Un ejemplo con tornillos</h2>
        <p>Carlos tiene una ferretería en San Pedro Sula. Vende unas <strong>133 cajas de tornillo drywall por semana</strong>, es decir, unas <strong>19 al día</strong>. Su proveedor tarda <strong>5 días</strong> en entregar.</p>
        <ul>
          <li>Demanda durante la entrega: 19 × 5 = <strong>95 cajas</strong>.</li>
          <li>Colchón de seguridad (por si una semana vende más): unas <strong>10 cajas</strong>.</li>
          <li>Punto de reorden: 95 + 10 = <strong>105 cajas</strong>.</li>
        </ul>
        <p>Cuando su existencia baja de 105 cajas, debe pedir. Si espera a tener 40, como le pasó la semana pasada, el producto se le agotará antes de que llegue el camión.</p>
        <h2>¿Y el colchón de seguridad?</h2>
        <p>Las ventas nunca son iguales todas las semanas. El colchón (también llamado stock de seguridad) crece cuando tus ventas son más variables y cuando el proveedor tarda más. Así cubres las semanas “buenas” sin llenar la bodega.</p>
        <div class="callout">Inventelligence calcula el punto de reorden de cada producto por ti y te avisa cuando una existencia está por debajo.</div>`,
    },
    {
      slug: 'como-saber-cuanto-pedir-al-proveedor', pillar: 'Educativo', readTime: 5, date: '2026-12-02',
      title: 'Cómo saber cuánto pedir al proveedor (sin adivinar)',
      description: 'Pedir “lo mismo que la vez pasada” provoca faltantes y excesos. Aprende un método sencillo para calcular cuánto comprar.',
      body: `
        <p>Muchos negocios hacen sus pedidos según la experiencia o repitiendo lo que pidieron la última vez. Funciona… hasta que las ventas cambian. Este es un método sencillo para decidir cuánto pedir.</p>
        <h2>1. Calcula cuánto vendes al día</h2>
        <p>Toma las ventas de las últimas 8 semanas. Dale más peso a las semanas recientes: si las ventas vienen subiendo, tu pedido también debe subir.</p>
        <h2>2. Define hasta cuándo debe alcanzar el pedido</h2>
        <p>El pedido debe cubrir dos cosas: los días que tarda el proveedor en entregar y los días hasta tu próxima revisión de inventario. Si revisas cada semana y el proveedor tarda 5 días, el pedido debe alcanzar para unos 12 días.</p>
        <h2>3. Suma un colchón de seguridad</h2>
        <p>Agrega unas unidades extra para cubrir las semanas en que vendes más de lo normal.</p>
        <h2>4. Resta lo que ya tienes</h2>
        <p><strong>Cantidad a pedir = (venta diaria × días a cubrir) + colchón − existencia actual.</strong></p>
        <p>Si el resultado es cero o negativo, no necesitas pedir todavía.</p>
        <h2>Un error común</h2>
        <p>Pedir de más “para no quedarse corto” parece prudente, pero inmoviliza dinero que podrías usar en productos que sí rotan. En farmacias, además, el exceso puede vencerse.</p>
        <div class="callout">El asistente hace este cálculo para cada producto y te explica el resultado en lenguaje sencillo. Tú solo apruebas o ajustas.</div>`,
    },
    {
      slug: 'senales-de-que-estas-comprando-de-mas', pillar: 'Problema e identificación', readTime: 3, date: '2026-12-09',
      title: '3 señales de que estás comprando de más',
      description: 'El exceso de inventario no siempre se nota. Estas tres señales indican que tienes dinero estancado en bodega.',
      body: `
        <p>Quedarse sin producto se nota de inmediato. Comprar de más, en cambio, pasa desapercibido… hasta que revisas cuánto dinero tienes en bodega.</p>
        <h2>1. Tienes productos para más de dos meses</h2>
        <p>Si con tu existencia actual podrías vender durante más de 60 días sin volver a comprar, ese producto probablemente está sobrestockeado.</p>
        <h2>2. Las ventas bajan, pero sigues pidiendo lo mismo</h2>
        <p>Cuando un producto pierde demanda y el pedido no cambia, el inventario crece semana a semana sin que nadie lo note.</p>
        <h2>3. Te falta efectivo para lo que sí se vende</h2>
        <p>Es la señal más clara: tienes la bodega llena, pero no te alcanza para reponer los productos de alta rotación.</p>
        <div class="callout">El asistente marca como “posible exceso” los productos con demasiados días de cobertura y te dice cuánto dinero tienen inmovilizado.</div>`,
    },
    {
      slug: 'plantilla-de-inventario-en-excel', pillar: 'Educativo', readTime: 3, date: '2026-12-11',
      title: 'Plantilla de inventario en Excel (descargable y gratis)',
      description: 'Descarga una plantilla de inventario lista para llenar en Excel con ventas semanales, existencias y tiempos de entrega.',
      body: `
        <p>Si hoy controlas tu inventario en cuadernos o en varias hojas de cálculo, el primer paso es ordenar la información en una sola tabla. Esta plantilla te sirve para eso y, además, es el formato que usa el asistente.</p>
        <h2>Qué columnas trae</h2>
        <ul>
          <li><strong>sku</strong>: código del producto.</li>
          <li><strong>producto</strong> y <strong>categoria</strong>.</li>
          <li><strong>stock_actual</strong>: unidades en bodega hoy.</li>
          <li><strong>lead_time_dias</strong>: días que tarda el proveedor en entregar.</li>
          <li><strong>costo_unitario</strong>: opcional, para calcular el valor de las órdenes.</li>
          <li><strong>sem1 a sem8</strong>: unidades vendidas en cada una de las últimas 8 semanas (sem8 es la más reciente).</li>
        </ul>
        <p><a class="btn btn--primary" href="data/plantilla_inventario.csv" download>Descargar plantilla (CSV para Excel)</a></p>
        <h2>Cómo llenarla</h2>
        <p>Abre el archivo en Excel, borra las filas de ejemplo y escribe tus productos. Al guardar, elige el formato <em>CSV (delimitado por comas)</em>. Luego cárgalo en la demostración del asistente.</p>
        <div class="callout">¿Ya la llenaste? Súbela a la <a href="#/demo">demostración gratuita</a> y mira qué productos necesitas reponer.</div>`,
    },
  ];

  /* ---------- 4.3 Herramientas de marketing digital ---------- */
  C.tools = [
    { name: 'Meta Ads', icon: 'target', use: 'Anuncios segmentados en Facebook e Instagram para propietarios de pymes en Honduras.', goal: 'Reconocimiento, interés y tráfico a la página.' },
    { name: 'Herramientas SEO', icon: 'search', use: 'Palabras clave, títulos y descripciones optimizadas en cada página del sitio.', goal: 'Visitas orgánicas sin costo por clic.' },
    { name: 'TikTok Ads', icon: 'play', use: 'Videos cortos con errores frecuentes y demostraciones del asistente.', goal: 'Reconocimiento de marca y atención de nuevos usuarios.' },
    { name: 'Canva', icon: 'layers', use: 'Diseño de anuncios, historias, infografías y banners con identidad uniforme.', goal: 'Comunicación visual clara y consistente.' },
    { name: 'Sitio web / landing page', icon: 'file', use: 'Centro de información y conversión: propuesta de valor, demo y formulario.', goal: 'Convertir visitantes en solicitudes de demostración.' },
  ];

  /* ---------- 4.4 Canales (Tabla 1) ---------- */
  C.channels = [
    { canal: 'Facebook', papel: 'Descubrimiento y comunidad', contenido: 'Consejos de inventario, publicaciones en grupos de comerciantes, anuncios con Meta Ads', frecuencia: '3 publicaciones por semana', cta: 'Solicitar demostración' },
    { canal: 'Instagram', papel: 'Descubrimiento visual', contenido: 'Carruseles educativos, reels de demostración, historias con encuestas', frecuencia: '3 publicaciones y 4 historias por semana', cta: 'Escribir por WhatsApp' },
    { canal: 'TikTok', papel: 'Atracción e interés', contenido: 'Videos cortos de errores frecuentes y demostraciones del asistente', frecuencia: '3 videos por semana', cta: 'Visitar la página web' },
    { canal: 'WhatsApp Business', papel: 'Atención y cierre', contenido: 'Respuestas a consultas, envío de demostraciones, seguimiento a leads', frecuencia: 'Respuesta el mismo día hábil', cta: 'Agendar demostración' },
    { canal: 'LinkedIn', papel: 'Credibilidad (complementario)', contenido: 'Avances del proyecto y artículos para distribuidoras', frecuencia: '1 publicación por semana', cta: 'Visitar la página web' },
    { canal: 'Página web', papel: 'Centro de información y conversión', contenido: 'Propuesta de valor, funcionalidades, blog y formulario', frecuencia: 'Blog quincenal', cta: 'Llenar el formulario' },
  ];

  /* ---------- 4.4 Fases (Tabla 2) ---------- */
  C.phases = [
    { fase: 'Lanzamiento', periodo: 'Mes 1', objetivo: 'Dar a conocer el proyecto', acciones: 'Crear y completar los perfiles, publicar las primeras piezas educativas y activar campañas de alcance en Meta Ads y TikTok Ads.' },
    { fase: 'Consideración', periodo: 'Meses 2 y 3', objetivo: 'Generar interés y leads', acciones: 'Publicar demostraciones, usar anuncios de clic a WhatsApp y volver a mostrar anuncios a quienes ya visitaron la página.' },
    { fase: 'Conversión y fidelización', periodo: 'Mes 4 en adelante', objetivo: 'Convertir demostraciones en usuarios y obtener recomendaciones', acciones: 'Dar seguimiento por WhatsApp, compartir resultados de negocios piloto (con su permiso) y crear contenido para quienes ya usan el asistente.' },
  ];

  /* ---------- 4.4 Palabras clave (Tabla 3) ---------- */
  C.keywords = [
    { kw: 'software de inventario para pymes', intent: 'Comercial', page: 'Página principal', href: '#/' },
    { kw: 'sistema de control de inventarios', intent: 'Comercial', page: 'Funcionalidades', href: '#/?s=funcionalidades' },
    { kw: 'control de inventario para ferretería', intent: 'Comercial, por segmento', page: 'Segmento ferreterías', href: '#/control-inventario-ferreteria' },
    { kw: 'control de inventario para farmacia', intent: 'Comercial, por segmento', page: 'Segmento farmacias', href: '#/control-inventario-farmacia' },
    { kw: 'cómo saber cuánto pedir al proveedor', intent: 'Informativa', page: 'Artículo de blog', href: '#/blog/como-saber-cuanto-pedir-al-proveedor' },
    { kw: 'qué es el punto de reorden', intent: 'Informativa', page: 'Artículo de blog', href: '#/blog/que-es-el-punto-de-reorden' },
    { kw: 'plantilla de inventario en Excel', intent: 'Informativa (captación)', page: 'Artículo con plantilla descargable', href: '#/blog/plantilla-de-inventario-en-excel' },
  ];

  /* ---------- 4.4 Pilares de contenido (Tabla 4) ---------- */
  C.pillars = [
    { pilar: 'Educativo', proposito: 'Enseñar buenas prácticas de inventario', ejemplo: '"3 señales de que estás comprando de más", "Qué es el punto de reorden explicado con un ejemplo"', peso: 40 },
    { pilar: 'Demostración', proposito: 'Mostrar el asistente funcionando', ejemplo: 'Video de carga de un CSV y lectura de la orden sugerida con su explicación', peso: 25 },
    { pilar: 'Problema e identificación', proposito: 'Que el cliente se reconozca en la situación', ejemplo: '"Un sábado sin cemento": historia corta del ferretero Carlos', peso: 15 },
    { pilar: 'Comunidad', proposito: 'Generar conversación y escuchar al público', ejemplo: 'Encuestas: "¿Cada cuánto revisas tu inventario?", preguntas frecuentes', peso: 10 },
    { pilar: 'Promocional', proposito: 'Invitar a la acción', ejemplo: 'Invitación a la demostración gratuita, presentación de planes', peso: 10 },
  ];

  /* ---------- 4.4 Calendario editorial (Tabla 5) ---------- */
  C.calendar = [
    { dia: 'Lunes', tipo: 'Consejo educativo', ejemplo: 'Carrusel: "Cómo calcular cuánto pedir"', canales: 'Facebook, Instagram' },
    { dia: 'Martes', tipo: 'Video de error frecuente', ejemplo: '"El error que deja tu estante vacío"', canales: 'TikTok, Reels' },
    { dia: 'Miércoles', tipo: 'Artículo de blog (quincenal) y su difusión', ejemplo: 'Artículo sobre el punto de reorden', canales: 'Sitio web, Facebook, LinkedIn' },
    { dia: 'Jueves', tipo: 'Demostración del asistente', ejemplo: 'Orden sugerida explicada paso a paso', canales: 'TikTok, Reels, Estado de WhatsApp' },
    { dia: 'Viernes', tipo: 'Interacción con la comunidad', ejemplo: 'Encuesta o pregunta abierta', canales: 'Historias de Instagram, Facebook' },
  ];

  /* ---------- 4.6 KPIs ---------- */
  C.kpis = [
    { id: 'alcance', name: 'Alcance e impresiones', what: 'Personas distintas que ven los anuncios y veces que estos se muestran.', formula: 'Frecuencia = impresiones ÷ alcance', source: 'Meta Ads, TikTok Ads', target: '40,000 personas y 100,000 impresiones; frecuencia de 2 a 3' },
    { id: 'ctr', name: 'Tasa de clics (CTR)', what: 'Porcentaje de quienes ven un anuncio y hacen clic.', formula: 'Clics ÷ impresiones × 100', source: 'Meta Ads, TikTok Ads', target: '≥ 1 %' },
    { id: 'cpc', name: 'Costo por clic (CPC)', what: 'Dinero invertido por cada visita generada a la página.', formula: 'Inversión ÷ clics', source: 'Meta Ads, TikTok Ads', target: '≤ US$0.40' },
    { id: 'organico', name: 'Visitas orgánicas (SEO)', what: 'Visitantes que llegan desde los buscadores, sin anuncios.', formula: 'Conteo de visitas desde buscadores', source: 'Herramientas SEO y estadísticas del sitio', target: '150 visitas en el mes 1, con crecimiento cada mes' },
    { id: 'leads', name: 'Leads (registros)', what: 'Personas que solicitan información o una demostración.', formula: 'Conteo de formularios enviados', source: 'Formulario del sitio', target: '≥ 40 leads por mes' },
    { id: 'conversion', name: 'Tasa de conversión', what: 'Porcentaje de visitantes de la página que se convierten en lead.', formula: 'Leads ÷ visitas × 100', source: 'Sitio web y seguimiento de cada plataforma', target: '≥ 4 %' },
    { id: 'cpa', name: 'Costo por adquisición (CPA)', what: 'Costo promedio de conseguir un lead.', formula: 'Inversión publicitaria ÷ leads', source: 'Meta Ads, TikTok Ads', target: '≤ US$10 por lead' },
  ];

  C.kpiTargets = {
    reach: 40000, impressions: 100000, freqMin: 2, freqMax: 3,
    ctr: 1, cpc: 0.40, organic: 150, leads: 40, conversion: 4, cpa: 10,
  };

  /* ---------- 4.6 Seguimiento y ajustes ---------- */
  C.adjustments = [
    { id: 'ctrBajo', signal: 'Alcance alto y CTR bajo', diagnosis: 'El mensaje o el diseño no atrae al público', action: 'Probar otro titular o imagen creada en Canva mediante una prueba A/B' },
    { id: 'convBaja', signal: 'CTR alto y conversión baja', diagnosis: 'La página no convence al visitante', action: 'Acortar el formulario y agregar una demostración visual en la página' },
    { id: 'cpcAlto', signal: 'CPC alto en un canal', diagnosis: 'Segmentación demasiado amplia o mucha competencia', action: 'Afinar el público o mover presupuesto al otro canal' },
    { id: 'frecAlta', signal: 'Frecuencia mayor a 3', diagnosis: 'El público ya se saturó del anuncio', action: 'Renovar las piezas y ampliar la segmentación' },
    { id: 'seoBajo', signal: 'Pocas visitas orgánicas', diagnosis: 'El sitio aún no aparece en los resultados de búsqueda', action: 'Reforzar palabras clave, títulos y descripciones, y publicar contenido educativo sobre inventarios' },
    { id: 'cpaAlto', signal: 'CPA mayor a US$10', diagnosis: 'La inversión no es eficiente', action: 'Pausar los anuncios de peor resultado y concentrar el presupuesto en el canal con menor CPA' },
  ];

  /* ---------- 4.5 Propuesta publicitaria ---------- */
  C.ads = {
    feed: {
      primaryText: '¿Otra vez te quedaste sin cemento un sábado? 😩 Inventelligence analiza tus ventas y te dice qué reponer, cuánto y cuándo… y te explica por qué. Tú decides. 👉 Pide tu demostración gratuita con tus propios datos.',
      headline: 'Anticipa la demanda de tu negocio',
      description: 'Demostración gratuita · Solo necesitas un CSV',
      cta: 'Enviar mensaje',
    },
    story: {
      question: '¿Cada cuánto revisas tu inventario?',
      options: ['Cada semana', 'Cuando algo se agota 😅'],
    },
    tiktok: {
      caption: 'El error que deja tu estante vacío 🛒 #pymes #inventario #negocioshonduras #emprendedores',
      sound: 'Sonido original · Inventelligence',
      script: [
        { t: '0–3 s', escena: 'Gancho', texto: '“¿Te ha pasado que un cliente pide cemento… y no hay?”', visual: 'Estante vacío, texto grande en pantalla.' },
        { t: '3–10 s', escena: 'Problema', texto: '“Pediste lo mismo de siempre, pero esta semana vendiste más.”', visual: 'Cuaderno de pedidos y calculadora.' },
        { t: '10–22 s', escena: 'Demostración', texto: '“Subes tu CSV y el asistente te dice: pide 120 cajas, el proveedor tarda 5 días y te alcanzan para 2.”', visual: 'Grabación de pantalla del asistente con la explicación.' },
        { t: '22–30 s', escena: 'Llamado a la acción', texto: '“Pide tu demostración gratis. Link en el perfil.”', visual: 'Logo y botón de WhatsApp.' },
      ],
    },
    banner: {
      title: 'Controla mejor tu inventario',
      text: 'Anticipa la demanda y decide con ayuda de la inteligencia artificial.',
      cta: 'Solicitar demostración',
    },
  };

  App.content = C;
})(window.App = window.App || {});
