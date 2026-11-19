import type {
  CosmeticRarity,
  CrabSpecies,
  DecorKind,
  EvolutionBranch,
  EvolutionTier,
  FoodKind,
  HabitatTier,
  LifeStage,
  MapLevel,
  SeasonType,
  ShopItemId,
  TerrariumStyleId,
  TidePhase,
  WeatherType,
} from './types';

export interface SpeciesGuideEntry {
  id: CrabSpecies;
  commonName: string;
  scientificName: string;
  rarity: 'Inicial' | 'Poco común' | 'Rara' | 'Legendaria';
  habitatOrigin: string;
  passiveNacarPerCycle: number;
  pearlReward: number;
  diet: string;
  burrowStyle: string;
  behaviorFact: string;
  story: string;
  curiosities: [string, string, string];
  accentHex: string;
}

export const SPECIES_GUIDE: Record<CrabSpecies, SpeciesGuideEntry> = {
  FIDDLER: {
    id: 'FIDDLER',
    commonName: 'Cangrejo Violinista',
    scientificName: 'Uca pugnax',
    rarity: 'Inicial',
    habitatOrigin: 'Marismas intermareales y manglares fangosos',
    passiveNacarPerCycle: 1.2,
    pearlReward: 4,
    diet: 'Detritus y microalgas de la arena húmeda',
    burrowStyle: 'Madriguera cilíndrica con tapón de arena y bolitas alrededor',
    behaviorFact:
      'Los machos agitan su enorme pinza coral para cortejar y defender territorio. Al comer raspan la película orgánica y escupen pelotillas limpias de arena.',
    story:
      'Rescatado de una marisma amenazada, el pequeño violinista marca el pulso del terrario desde el amanecer. Su pinza hipertrofiada no sirve para cazar: es un instrumento de señales rítmicas con el que coreografía bailes de cortejo frente a la poza.',
    curiosities: [
      'Su pinza gigante puede alcanzar el 50% de todo su peso corporal; si la pierde en un duelo, la otra pinza pequeña crece hasta convertirse en una nueva pinza gigante tras varias mudas.',
      'Golpea la pinza contra el suelo para enviar vibraciones sísmicas por la arena: las hembras "escuchan" el ritmo con sus patas antes de elegir pareja.',
      'Su reloj biológico interno está tan sincronizado con la Luna que cambia de tono oscuro a pálido según el ciclo de la marea incluso dentro de un terrario sin mar.',
    ],
    accentHex: '#D95D39',
  },
  LAND_RED: {
    id: 'LAND_RED',
    commonName: 'Cangrejo Rojo Terrestre',
    scientificName: 'Gecarcinus ruricola',
    rarity: 'Inicial',
    habitatOrigin: 'Bosques costeros húmedos y suelos de turba',
    passiveNacarPerCycle: 1.5,
    pearlReward: 4,
    diet: 'Hojas de mangle caídas, materia vegetal y calcio',
    burrowStyle: 'Túnel profundo coronado por una chimenea de barro húmedo',
    behaviorFact:
      'Excava galerías que oxigenan la tierra del manglar (bioturbación). Durante la muda permanece sellado bajo tierra hasta endurecer su nuevo caparazón.',
    story:
      'Arquitecto incansable del suelo húmedo, este cangrejo terrestre pasa semanas bajo tierra remodelando galerías. Cuando llueve o se rocía el recinto, sale a recoger hojas secas para enriquecer el sustrato de toda la colonia.',
    curiosities: [
      'En la naturaleza protagoniza migraciones masivas nocturnas hacia el mar donde millones de ejemplares cruzan islas enteras guiados por la humedad y los ciclos lunares.',
      'Respira mediante "branquias-pulmón" esponjosas: no puede vivir sumergido mucho tiempo, pero muere si el aire pierde humedad.',
      'Antes de mudar en su cámara sellada, reabsorbe calcio de su viejo caparazón y forma "gastrolitos" (piedritas calcáreas en su estómago) para endurecer la nueva coraza.',
    ],
    accentHex: '#A63A3A',
  },
  HERMIT: {
    id: 'HERMIT',
    commonName: 'Ermitaño Costero',
    scientificName: 'Coenobita clypeatus',
    rarity: 'Inicial',
    habitatOrigin: 'Orillas arenosas y bosques litorales con conchas',
    passiveNacarPerCycle: 1.8,
    pearlReward: 4,
    diet: 'Hojas, detritus orgánico y conchas ricas en calcio',
    burrowStyle: 'Se entierra en arena húmeda para mudar y buscar conchas mayores',
    behaviorFact:
      'Protege su abdomen blando dentro de conchas vacías. Necesita humedad constante para respirar por sus branquias modificadas y mucho calcio tras cada ecdisis.',
    story:
      'Llegó al terrario cargando una caracola heredada que ya le queda justa. Aunque parece un cangrejo común, pertenece a una rama evolutiva distinta que aprendió a convertir restos de moluscos en armadura portátil.',
    curiosities: [
      'Cuando encuentra una concha vacía demasiado grande, espera a otros ermitaños y forman una "fila por tamaño" para intercambiarse las casas en cadena en cuestión de segundos.',
      'Es primo lejano de los cangrejos verdaderos: su abdomen blando en espiral es un recuerdo evolutivo previo al fenómeno de la carcinización.',
      'Puede almacenar agua salobre dentro de su propia concha como cantimplora personal para humedecer sus branquias lejos de la poza.',
    ],
    accentHex: '#C28A5B',
  },
  GHOST: {
    id: 'GHOST',
    commonName: 'Cangrejo Fantasma',
    scientificName: 'Ocypode quadrata',
    rarity: 'Poco común',
    habitatOrigin: 'Dunas altas de arena clara y playas soleadas',
    passiveNacarPerCycle: 2.6,
    pearlReward: 6,
    diet: 'Detritus de duna, restos de marea y calcio',
    burrowStyle: 'Galería profunda en arena alta y dunas secas',
    behaviorFact:
      'Corredor veloz con caparazón arena pálido que se camufla en las dunas altas. Posee grandes ojos en pedúnculos y excava túneles profundos para huir del calor.',
    story:
      'Al ampliar la zona alta de arena seca, estos velocistas pálidos aparecieron casi invisibles sobre el sustrato claro. Sus largos pedúnculos oculares vigilan 360 grados mientras patrullan en busca de restos orgánicos.',
    curiosities: [
      'Es uno de los crustáceos más rápidos del planeta: corre de lado hasta a 16 km/h cambiando de dirección al instante.',
      'Produce sonidos parecidos a gruñidos o chasquidos frotando crestas de sus pinzas ("estridulación") e incluso usando su propio estómago calcificado para resonar.',
      'Sus ojos compuestos en forma de periscopio tienen visión panorámica de 360°, aunque distingue mejor el movimiento que los detalles quietos.',
    ],
    accentHex: '#E6D5B8',
  },
  MANGROVE_TREE: {
    id: 'MANGROVE_TREE',
    commonName: 'Cangrejo de Manglar',
    scientificName: 'Aratus pisonii',
    rarity: 'Poco común',
    habitatOrigin: 'Dosel y raíces aéreas de mangle rojo',
    passiveNacarPerCycle: 3.3,
    pearlReward: 7,
    diet: 'Hojas frescas de mangle y película orgánica',
    burrowStyle: 'Trepa a las raíces aéreas del mangle cuando sube la marea',
    behaviorFact:
      'Especialista arborícola de caparazón verdoso moteado. Durante tormentas o mareas excepcionales se aferra a las raíces de los mangles en lugar de enterrarse.',
    story:
      'Conquistador de las alturas del vivero, este acróbata verde oliva prefiere las ramas del mangle al barro. Cuando sube el agua o cae el riego fuerte, escala las raíces aéreas hasta quedar fuera del alcance del oleaje.',
    curiosities: [
      'Sus patas terminan en uñas muy afiladas y cortas diseñadas como crampones para caminar boca abajo por troncos húmedos.',
      'Es omnívoro oportunista: además de morder brotes tiernos de mangle, caza pequeños insectos que se posan en las hojas.',
      'Si siente una sombra amenazante desde arriba, salta directamente al agua desde varios metros de altura sin hacerse daño.',
    ],
    accentHex: '#4E8A5B',
  },
  DECORATOR: {
    id: 'DECORATOR',
    commonName: 'Cangrejo Decorador',
    scientificName: 'Camposcia retusa',
    rarity: 'Rara',
    habitatOrigin: 'Arrecifes someros y pozas con esponjas y corales',
    passiveNacarPerCycle: 4.4,
    pearlReward: 9,
    diet: 'Algas incrustantes, detritus y pólipos sueltos',
    burrowStyle: 'Camuflaje vivo con fragmentos de coral y algas sobre el dorso',
    behaviorFact:
      'Recorta trozos de algas, esponjas y corales y los engancha en su caparazón cubierto de pelillos en gancho para volverse indistinguible del fondo.',
    story:
      'Maestro del disfraz viviente, este cangrejo recolecta pequeños fragmentos de tu decoración natural para armarse un jardín ambulante en la espalda. Cuantos más corales y algas coloques, más orgulloso exhibe su armadura viva.',
    curiosities: [
      'Su caparazón está cubierto de "setas" microscópicas con forma de gancho que funcionan exactamente igual que el velcro natural.',
      'Primero mastica suavemente el borde de cada alga o esponja para ablandarla y luego la presiona contra su espalda hasta que queda fijada y sigue creciendo viva.',
      'Al cambiar de entorno o de muda, se despoja de su disfraz viejo y vuelve a "vestirse" con materiales del nuevo rincón.',
    ],
    accentHex: '#2DD4BF',
  },
  BLUE_ESTUARY: {
    id: 'BLUE_ESTUARY',
    commonName: 'Cangrejo Azul de Estuario',
    scientificName: 'Cardisoma guanhumi',
    rarity: 'Rara',
    habitatOrigin: 'Estuarios profundos y bancos arcillosos costeros',
    passiveNacarPerCycle: 5.4,
    pearlReward: 10,
    diet: 'Hojas caídas, calcio mineral y materia vegetal',
    burrowStyle: 'Cámara ancha y húmeda en tierra arcillosa profunda',
    behaviorFact:
      'Especie grande de tono azul pizarra que alcanza el nivel freático con sus galerías. Sus mudas generan exuvias valiosas ricas en nácar y calcio.',
    story:
      'Imponente y sereno, el cangrejo azul excava hasta alcanzar el agua subterránea del recinto. Sus pesadas mudas requieren abundante calcio, pero devuelven exuvias de enorme valor nacarado para sostener toda la colonia.',
    curiosities: [
      'A diferencia de los juveniles de tono pardo-violáceo, los adultos desarrollan un azul cobalto brillante tras años de mudas lentas.',
      'Sus madrigueras pueden superar el metro y medio de profundidad en la costa hasta tocar el agua freática para mantener húmedas sus branquias.',
      'Una sola de sus pinzas puede superar la longitud de su propio caparazón y ejercer presión suficiente para triturar semillas duras.',
    ],
    accentHex: '#4F7FA8',
  },
  COCONUT: {
    id: 'COCONUT',
    commonName: 'Cangrejo de los Cocos',
    scientificName: 'Birgus latro',
    rarity: 'Legendaria',
    habitatOrigin: 'Islas tropicales, palmares costeros y estuarios abiertos',
    passiveNacarPerCycle: 7.5,
    pearlReward: 15,
    diet: 'Frutos ricos, hojas gruesas, calcio y restos orgánicos',
    burrowStyle: 'Guarida amplia tapizada con fibras vegetales y raíces',
    behaviorFact:
      'El artrópodo terrestre más grande del mundo. Aunque nace usando conchas como un ermitaño, al madurar calcifica su propio abdomen y abandona la concha.',
    story:
      'Cúspide de la evolución terrestre entre los crustáceos: este coloso comenzó su vida dentro de una minúscula caracola marina antes de abandonar las conchas para forjar una coraza propia impenetrable y trepar palmeras.',
    curiosities: [
      'Es un ejemplo asombroso de evolución desde ermitaño hacia forma de cangrejo gigante (carcinización): puede superar los 4 kg de peso y medir hasta 1 metro de pata a pata.',
      'Sus pinzas ejercen una fuerza de mordida cercana a los 3,300 Newtons, comparable a la mandíbula de muchos carnívoros grandes, capaz de abrir cocos duros.',
      'Posee un olfato extraordinariamente desarrollado: casi el 40% de su cerebro está dedicado a rastrear aromas de fruta madura y alimento a kilómetros de distancia.',
    ],
    accentHex: '#A855F7',
  },
};

export const STAGE_LABELS: Record<LifeStage, string> = {
  JUVENIL: 'Juvenil',
  SUBADULTO: 'Subadulto',
  ADULTO: 'Adulto',
  REPRODUCTOR: 'Reproductor',
};

export const TIDE_LABELS: Record<TidePhase, string> = {
  MAREA_BAJA: 'Marea baja · Amanecer',
  SOL_ALTO: 'Sol alto · Forrajeo y refugio',
  MAREA_CRECIENTE: 'Marea creciente · Atardecer',
  MAREA_ALTA: 'Marea alta · Reposo bajo arena',
};

export const TERRARIUM_TIDE_LABELS: Record<TidePhase, string> = {
  MAREA_BAJA: 'Mañana · Luz suave de lámpara',
  SOL_ALTO: 'Mediodía · Calor de terrario',
  MAREA_CRECIENTE: 'Tarde · Humedad templada',
  MAREA_ALTA: 'Noche · Reposo en sustrato',
};

export const WEATHER_LABELS: Record<WeatherType, { title: string; effect: string }> = {
  DESPEJADO: {
    title: 'Brisa despejada',
    effect: 'Visibilidad clara y mareas regulares',
  },
  TORMENTA_VERANO: {
    title: 'Tormenta de verano',
    effect: 'Lluvia intensa, neblina y humedad alta; cangrejos buscan refugio',
  },
  MAREA_EXCEPCIONAL: {
    title: 'Marea alta excepcional',
    effect: 'Pleamar extrema; arrastra conchas y obliga a enterrarse o trepar',
  },
  OLA_CALOR: {
    title: 'Ola de calor costera',
    effect: 'Evaporación rápida; riesgo de arena reseca sellando madrigueras',
  },
};

export const TERRARIUM_WEATHER_LABELS: Record<WeatherType, { title: string; effect: string }> = {
  DESPEJADO: {
    title: 'Microclima estable',
    effect: 'Humedad y temperatura equilibradas dentro del terrario',
  },
  TORMENTA_VERANO: {
    title: 'Neblina de aspersor',
    effect: 'Vapor húmedo intenso en el cristal; hidrata el sustrato y branquias',
  },
  MAREA_EXCEPCIONAL: {
    title: 'Riego abundante',
    effect: 'Nivel alto en la poza de agua; deposita conchas frescas en el borde',
  },
  OLA_CALOR: {
    title: 'Lámpara de calor alta',
    effect: 'El foco reseca la arena superficial; rocía agua para evitar sellados',
  },
};

export const DAYS_PER_SEASON = 3;

export const SEASON_ORDER: SeasonType[] = ['PRIMAVERA', 'VERANO', 'OTONO', 'INVIERNO'];

export interface SeasonInfo {
  id: SeasonType;
  label: string;
  accentHex: string;
  foodEffectDesc: string;
  moltEffectDesc: string;
  leafDropMult: number;
  biofilmMult: number;
  evapMult: number;
  moltRateMult: number;
  growthMult: number;
  terrainPalette: [string, string, string, string];
  foliagePalette: [string, string, string];
  waterStops: [string, string, string];
  ambientWash: [number, number, number, number];
}

export const SEASON_INFO: Record<SeasonType, SeasonInfo> = {
  PRIMAVERA: {
    id: 'PRIMAVERA',
    label: 'Primavera',
    accentHex: '#86EFAC',
    foodEffectDesc: 'Brote costero: +25% hojas de mangle y +30% microalgas',
    moltEffectDesc: 'Clima templado: +20% ritmo de muda y +15% crecimiento',
    leafDropMult: 1.25,
    biofilmMult: 1.3,
    evapMult: 0.95,
    moltRateMult: 1.2,
    growthMult: 1.15,
    terrainPalette: ['#584E39', '#877C5B', '#CDBB91', '#9B936E'],
    foliagePalette: ['#326B43', '#438452', '#5AA160'],
    waterStops: ['rgba(42, 134, 140, 0.56)', 'rgba(26, 100, 110, 0.80)', 'rgba(14, 62, 72, 0.94)'],
    ambientWash: [130, 210, 150, 0.05],
  },
  VERANO: {
    id: 'VERANO',
    label: 'Verano',
    accentHex: '#FDE68A',
    foodEffectDesc: 'Sol intenso: +20% microalgas, mayor evaporación',
    moltEffectDesc: 'Metabolismo cálido: +35% ritmo de muda y +20% crecimiento',
    leafDropMult: 1.0,
    biofilmMult: 1.2,
    evapMult: 1.25,
    moltRateMult: 1.35,
    growthMult: 1.2,
    terrainPalette: ['#69543B', '#9D825D', '#DFC697', '#B09973'],
    foliagePalette: ['#2C5E3B', '#3B7548', '#528E4C'],
    waterStops: ['rgba(36, 132, 142, 0.55)', 'rgba(22, 98, 112, 0.80)', 'rgba(12, 58, 70, 0.94)'],
    ambientWash: [242, 186, 92, 0.07],
  },
  OTONO: {
    id: 'OTONO',
    label: 'Otoño',
    accentHex: '#FDBA74',
    foodEffectDesc: 'Caída de hojarasca: +75% hojas de mangle, -15% microalgas',
    moltEffectDesc: 'Brisa fresca: -10% ritmo de muda',
    leafDropMult: 1.75,
    biofilmMult: 0.85,
    evapMult: 0.9,
    moltRateMult: 0.9,
    growthMult: 0.95,
    terrainPalette: ['#624735', '#926B4D', '#CAA87E', '#977E60'],
    foliagePalette: ['#855427', '#A56A2C', '#C78238'],
    waterStops: ['rgba(44, 106, 114, 0.58)', 'rgba(28, 78, 88, 0.82)', 'rgba(17, 49, 58, 0.95)'],
    ambientWash: [212, 128, 62, 0.08],
  },
  INVIERNO: {
    id: 'INVIERNO',
    label: 'Invierno',
    accentHex: '#93C5FD',
    foodEffectDesc: 'Escasez invernal: -45% hojas caídas y -45% microalgas',
    moltEffectDesc: 'Letargo frío: -35% ritmo de muda y -22% crecimiento',
    leafDropMult: 0.55,
    biofilmMult: 0.55,
    evapMult: 0.65,
    moltRateMult: 0.65,
    growthMult: 0.78,
    terrainPalette: ['#464B4F', '#6B7275', '#ACA99E', '#7A8082'],
    foliagePalette: ['#27423E', '#355752', '#476E64'],
    waterStops: ['rgba(46, 102, 126, 0.60)', 'rgba(27, 72, 96, 0.84)', 'rgba(15, 44, 64, 0.95)'],
    ambientWash: [110, 152, 205, 0.11],
  },
};

export interface HabitatTierInfo {
  tier: HabitatTier;
  name: string;
  subtitle: string;
  description: string;
  advanceCost: number;
  nacarBonusLabel: string;
  enclosureStyle: 'GLASS_TERRARIUM' | 'ROCK_POOL' | 'MANGROVE_PEN' | 'OPEN_ESTUARY';
}

export const HABITAT_TIERS: Record<HabitatTier, HabitatTierInfo> = {
  1: {
    tier: 1,
    name: 'Santuario Costero',
    subtitle: 'Nivel ecológico 1 · Terrario y Playa activos',
    description:
      'Tu terrario de cristal alberga una colonia íntima y la costa abierta acoge más ejemplares. Amplía cada hábitat para hacer crecer el santuario.',
    advanceCost: 110,
    nacarBonusLabel: 'Base ×1.0',
    enclosureStyle: 'GLASS_TERRARIUM',
  },
  2: {
    tier: 2,
    name: 'Reserva Rocosa',
    subtitle: 'Nivel ecológico 2 · Ecosistema fortalecido',
    description:
      'Desbloquea al Cangrejo Decorador y otorga +25% de nácar permanente, mudas más vigorosas y mayor capacidad en la playa.',
    advanceCost: 165,
    nacarBonusLabel: 'Legado ×1.25',
    enclosureStyle: 'ROCK_POOL',
  },
  3: {
    tier: 3,
    name: 'Vivero de Manglar',
    subtitle: 'Nivel ecológico 3 · Biodiversidad tropical',
    description:
      'Habilita al legendario Cangrejo de los Cocos con +50% de nácar permanente en Terrario y Playa.',
    advanceCost: 220,
    nacarBonusLabel: 'Legado ×1.50',
    enclosureStyle: 'MANGROVE_PEN',
  },
  4: {
    tier: 4,
    name: 'Estuario Maestro',
    subtitle: 'Nivel ecológico 4 · Santuario en plenitud',
    description:
      'Máximo esplendor del santuario con +75% de nácar permanente, playa amplia y cambio libre entre Terrario y Playa.',
    advanceCost: 260,
    nacarBonusLabel: 'Legado ×1.75+',
    enclosureStyle: 'OPEN_ESTUARY',
  },
};

export interface TerrariumStyleInfo {
  id: TerrariumStyleId;
  name: string;
  subtitle: string;
  description: string;
  rarity: CosmeticRarity;
  accentHex: string;
  frameColor: string;
  cornerColor: string;
  glassStroke: string;
  tableStops: [string, string, string];
  lampGlow: string;
  lampBarDay: string;
  lampBarNight: string;
  unlockHint: string;
}

export const TERRARIUM_STYLES: Record<TerrariumStyleId, TerrariumStyleInfo> = {
  CLASSIC_WOOD: {
    id: 'CLASSIC_WOOD',
    name: 'Cristal y Cedro',
    subtitle: 'Terrario clásico de taller',
    description: 'Cristal transparente con moldura de madera cálida sobre mesa de estudio.',
    rarity: 'COMUN',
    accentHex: '#D9A066',
    frameColor: '#6D482F',
    cornerColor: '#4A2F1D',
    glassStroke: 'rgba(186, 230, 253, 0.44)',
    tableStops: ['#140E0B', '#291E17', '#140E0B'],
    lampGlow: 'rgba(254, 240, 199, 0.16)',
    lampBarDay: 'rgba(254, 240, 138, 0.85)',
    lampBarNight: 'rgba(96, 165, 250, 0.7)',
    unlockHint: 'Disponible siempre',
  },
  SLATE_GROTTO: {
    id: 'SLATE_GROTTO',
    name: 'Gruta de Pizarra',
    subtitle: 'Terrario rocoso de poza',
    description: 'Bisel de piedra pizarra oscura con cristal frío y luz mineral de cueva.',
    rarity: 'RARO',
    accentHex: '#67E8F9',
    frameColor: '#475569',
    cornerColor: '#1E293B',
    glassStroke: 'rgba(103, 232, 249, 0.45)',
    tableStops: ['#0B1117', '#16202B', '#090E14'],
    lampGlow: 'rgba(165, 243, 252, 0.18)',
    lampBarDay: 'rgba(165, 243, 252, 0.86)',
    lampBarNight: 'rgba(56, 189, 248, 0.72)',
    unlockHint: 'Disponible siempre',
  },
  BOTANIC_OAK: {
    id: 'BOTANIC_OAK',
    name: 'Vivero Botánico',
    subtitle: 'Invernadero de roble y musgo',
    description: 'Marco de roble vivo con reflejos verdosos y lámpara de crecimiento foliar.',
    rarity: 'RARO',
    accentHex: '#6EE7B7',
    frameColor: '#4D6B4A',
    cornerColor: '#2E432D',
    glassStroke: 'rgba(167, 243, 208, 0.44)',
    tableStops: ['#0D1610', '#18291E', '#0B130E'],
    lampGlow: 'rgba(187, 247, 208, 0.18)',
    lampBarDay: 'rgba(167, 243, 208, 0.86)',
    lampBarNight: 'rgba(52, 211, 153, 0.72)',
    unlockHint: 'Disponible siempre',
  },
  MOON_REEF: {
    id: 'MOON_REEF',
    name: 'Arrecife Lunar',
    subtitle: 'Terrario nocturno bioluminiscente',
    description: 'Bisel nocturno azul índigo con destellos lunares y cristal zafiro.',
    rarity: 'EPICO',
    accentHex: '#C4B5FD',
    frameColor: '#4338CA',
    cornerColor: '#1E1B4B',
    glassStroke: 'rgba(196, 181, 253, 0.48)',
    tableStops: ['#0B0D1B', '#181B36', '#090B17'],
    lampGlow: 'rgba(196, 181, 253, 0.2)',
    lampBarDay: 'rgba(221, 214, 254, 0.86)',
    lampBarNight: 'rgba(167, 139, 250, 0.85)',
    unlockHint: 'Disponible siempre',
  },
  CORAL_PALACE: {
    id: 'CORAL_PALACE',
    name: 'Palacio Nacarado',
    subtitle: 'Edición real de coral rosa y oro',
    description: 'Moldura de oro rosa y nácar marino con iluminación cálida de arrecife.',
    rarity: 'LEGENDARIO',
    accentHex: '#F9A8D4',
    frameColor: '#9D4E63',
    cornerColor: '#5B2333',
    glassStroke: 'rgba(251, 207, 232, 0.5)',
    tableStops: ['#1A0F14', '#2D1A22', '#150B10'],
    lampGlow: 'rgba(253, 230, 138, 0.2)',
    lampBarDay: 'rgba(253, 230, 138, 0.92)',
    lampBarNight: 'rgba(249, 168, 212, 0.8)',
    unlockHint: 'Disponible siempre',
  },
};

export const TERRARIUM_STYLE_LIST: TerrariumStyleInfo[] = [
  TERRARIUM_STYLES.CLASSIC_WOOD,
  TERRARIUM_STYLES.SLATE_GROTTO,
  TERRARIUM_STYLES.BOTANIC_OAK,
  TERRARIUM_STYLES.MOON_REEF,
  TERRARIUM_STYLES.CORAL_PALACE,
];

export interface EvolutionNodeInfo {
  id: string;
  branch: Exclude<EvolutionBranch, 'NONE'>;
  tier: Exclude<EvolutionTier, 0>;
  moltsRequired: number;
  title: string;
  visualDesc: string;
  survivalEffect: string;
  accentHex: string;
}

export const EVOLUTION_TREE: Record<Exclude<EvolutionBranch, 'NONE'>, { name: string; focusDesc: string; nodes: EvolutionNodeInfo[] }> = {
  ARMORED: {
    name: 'Rama Coraza',
    focusDesc: 'Defensa calcificada frente a depredadores y escasez',
    nodes: [
      {
        id: 'ARMORED_1',
        branch: 'ARMORED',
        tier: 1,
        moltsRequired: 2,
        title: 'Caparazón Calcificado',
        visualDesc: 'Placas dorsales nacaradas y reborde grueso en el escudo.',
        survivalEffect: '-40% daño de aves depredadoras · +35% nácar en exuvias.',
        accentHex: '#F59E0B',
      },
      {
        id: 'ARMORED_2',
        branch: 'ARMORED',
        tier: 2,
        moltsRequired: 4,
        title: 'Exoesqueleto Espinoso',
        visualDesc: 'Espinas laterales quitinosas y cresta dorsal blindada.',
        survivalEffect: 'Inmune a captura letal aérea · -35% desgaste por hambre/sequía.',
        accentHex: '#FBBF24',
      },
    ],
  },
  AMPHIBIOUS: {
    name: 'Rama Branquial',
    focusDesc: 'Adaptación anfibia profunda y retención hídrica',
    nodes: [
      {
        id: 'AMPHIBIOUS_1',
        branch: 'AMPHIBIOUS',
        tier: 1,
        moltsRequired: 2,
        title: 'Branquias Retentivas',
        visualDesc: 'Branquias turquesa iridiscentes y anillos celestes.',
        survivalEffect: '-45% deshidratación bajo olas de calor · +0.18 profundidad segura.',
        accentHex: '#38BDF8',
      },
      {
        id: 'AMPHIBIOUS_2',
        branch: 'AMPHIBIOUS',
        tier: 2,
        moltsRequired: 4,
        title: 'Pulmón Estuarino Áureo',
        visualDesc: 'Aura acuática luminosa y pedúnculos oculares dorados.',
        survivalEffect: '+40% velocidad de vadeo en agua · Regenera salud sumergido.',
        accentHex: '#22D3EE',
      },
    ],
  },
  AGILE: {
    name: 'Rama Ágil',
    focusDesc: 'Velocidad de escape, ecdisis acelerada y vitalidad',
    nodes: [
      {
        id: 'AGILE_1',
        branch: 'AGILE',
        tier: 1,
        moltsRequired: 2,
        title: 'Quelípedos Sensoriales',
        visualDesc: 'Pinzas estilizadas bicolores y franjas esmeralda.',
        survivalEffect: '+30% velocidad al correr y huir · +30% velocidad de crecimiento.',
        accentHex: '#4ADE80',
      },
      {
        id: 'AGILE_2',
        branch: 'AGILE',
        tier: 2,
        moltsRequired: 4,
        title: 'Apex Bioluminiscente',
        visualDesc: 'Marcas dorsales bioluminiscentes y destello jade.',
        survivalEffect: '+45% velocidad de muda · Mayor fertilidad y evasión rápida.',
        accentHex: '#34D399',
      },
    ],
  },
};

export const MAP_LEVEL_INFO: Record<
  MapLevel,
  { name: string; description: string; upgradeCost: number; maxCrabsBonus: number }
> = {
  1: {
    name: 'Nivel 1 · Sector Inicial',
    description: 'Espacio inicial del recinto actual.',
    upgradeCost: 0,
    maxCrabsBonus: 0,
  },
  2: {
    name: 'Nivel 2 · Zona de Arena Alta',
    description: 'Amplía el recinto hacia la arena alta (+1 lugar en Terrario, +2 en Playa) con Cangrejo Fantasma.',
    upgradeCost: 60,
    maxCrabsBonus: 2,
  },
  3: {
    name: 'Nivel 3 · Rincón de Manglar',
    description: 'Abre las raíces húmedas (+1 lugar en Terrario, +2 en Playa) con Cangrejo de Manglar.',
    upgradeCost: 105,
    maxCrabsBonus: 4,
  },
  4: {
    name: 'Nivel 4 · Recinto al Máximo',
    description: 'Desbloquea toda el área del hábitat (+1 lugar en Terrario, +2 en Playa) y atrae al Cangrejo Azul.',
    upgradeCost: 150,
    maxCrabsBonus: 6,
  },
};

export interface ShopCatalogEntry {
  id: ShopItemId;
  title: string;
  description: string;
  cost: number;
  currency: 'NACAR' | 'PERLAS';
  category: 'EXPANSION' | 'ESPECIE' | 'EQUIPO' | 'IMPULSO';
  minHabitatTier?: HabitatTier;
}

export const SHOP_CATALOG: ShopCatalogEntry[] = [
  {
    id: 'EXPAND_MAP',
    title: 'Expandir recinto actual',
    description: 'Hace crecer el área del hábitat actual (+1 espacio en Terrario o +2 en Playa) con nueva fauna.',
    cost: 75,
    currency: 'NACAR',
    category: 'EXPANSION',
  },
  {
    id: 'BOOST_FRENZY',
    title: 'Frenesí de Nácar (×2 · 45s)',
    description: 'Duplica toda la cosecha de nácar (pasiva y clics). Gratis cada 90s o recarga inmediata con Perlas.',
    cost: 8,
    currency: 'PERLAS',
    category: 'IMPULSO',
  },
  {
    id: 'BOOST_MOLT',
    title: 'Pulso de Ecdisis (×2.5 · 45s)',
    description: 'Acelera el crecimiento y las mudas bajo tierra. Gratis cada 110s o recarga inmediata con Perlas.',
    cost: 10,
    currency: 'PERLAS',
    category: 'IMPULSO',
  },
  {
    id: 'TIME_SKIP',
    title: 'Salto Temporal (+120s)',
    description: 'Adelanta instantáneamente 2 minutos de cosecha pasiva de nácar, crecimiento y maduración.',
    cost: 12,
    currency: 'PERLAS',
    category: 'IMPULSO',
  },
  {
    id: 'AUTO_COLLECTOR',
    title: 'Pinza Recolectora Automática',
    description: 'Asistente permanente: recoge conchas/frascos, limpia branquias y extrae exuvias maduras automáticamente.',
    cost: 24,
    currency: 'PERLAS',
    category: 'EQUIPO',
  },
  {
    id: 'UPGRADE_SHOVEL',
    title: 'Pala de precisión',
    description: 'Amplía el radio de excavación, revela vibraciones subterráneas y duplica hallazgos de nácar.',
    cost: 65,
    currency: 'NACAR',
    category: 'EQUIPO',
  },
  {
    id: 'MIST_SPRINKLER',
    title: 'Aspersor de bruma',
    description: 'Mantiene la humedad del hábitat estable incluso durante lámpara alta u olas de calor.',
    cost: 85,
    currency: 'NACAR',
    category: 'EQUIPO',
  },
  {
    id: 'CALCIUM_ROCK',
    title: 'Roca calcárea marina',
    description: 'Coloca un arrecife de calcio que nutre el caparazón de los cangrejos cercanos.',
    cost: 55,
    currency: 'NACAR',
    category: 'EQUIPO',
  },
  {
    id: 'ADOPT_GHOST',
    title: 'Pareja de Cangrejo Fantasma',
    description: 'Introduce 2 ejemplares veloces adaptados a la arena alta (+2.6 nácar/ciclo).',
    cost: 60,
    currency: 'NACAR',
    category: 'ESPECIE',
  },
  {
    id: 'ADOPT_MANGROVE',
    title: 'Pareja de Cangrejo de Manglar',
    description: 'Introduce 2 trepadores que suben a raíces durante crecidas (+3.3 nácar/ciclo).',
    cost: 75,
    currency: 'NACAR',
    category: 'ESPECIE',
  },
  {
    id: 'ADOPT_DECORATOR',
    title: 'Pareja de Cangrejo Decorador',
    description: 'Introduce 2 maestros del camuflaje vivo con corales y esponjas (+4.4 nácar/ciclo).',
    cost: 110,
    currency: 'NACAR',
    category: 'ESPECIE',
    minHabitatTier: 2,
  },
  {
    id: 'ADOPT_BLUE',
    title: 'Pareja de Cangrejo Azul',
    description: 'Introduce 2 colosos azul cobalto de exuvias muy valiosas (+5.4 nácar/ciclo).',
    cost: 125,
    currency: 'NACAR',
    category: 'ESPECIE',
  },
  {
    id: 'ADOPT_COCONUT',
    title: 'Pareja de Cangrejo de los Cocos',
    description: 'Especie legendaria: el artrópodo terrestre más grande (+7.5 nácar/ciclo).',
    cost: 195,
    currency: 'NACAR',
    category: 'ESPECIE',
    minHabitatTier: 3,
  },
];

export interface PlayStoreComparisonRow {
  aspect: string;
  playStoreRef: string;
  cangrejalApproach: string;
}

export const PLAYSTORE_COMPARISON: PlayStoreComparisonRow[] = [
  {
    aspect: 'Bucle principal',
    playStoreRef: 'Crab Evolution (Tapps) y Crab War: toques activos + producción pasiva por especie.',
    cangrejalApproach: 'Cada cangrejo genera nácar pasivo según su especie/mutación, combinado con toques, excavación y cuidado ecológico.',
  },
  {
    aspect: 'Economía dual y "monetización" justa',
    playStoreRef: 'Moneda blanda (Oro/Vitalidad) + moneda rara (Gemas/Perlas) + cofres y potenciadores ×2 por tiempo limitado (en móvil vía anuncios/IAP).',
    cangrejalApproach: 'Mismo sistema dual sin pagos reales: Nácar blando + Perlas raras obtenidas por descubrimientos, frascos de marea y logros, más Frenesí ×2 y Saltos Temporales.',
  },
  {
    aspect: 'Curva de dificultad y muros',
    playStoreRef: 'Crab War / Evolution Idle: inicio veloz que escala exponencialmente en costos y resistencia hasta exigir mejoras o reinicio.',
    cangrejalApproach: 'Los costos de expansión y exigencias de humedad/calcio escalan con cada Hábitat (1→4) y ciclo, superables con evolución, boosters y mudanzas.',
  },
  {
    aspect: 'Prestigio y reinicio de bioma',
    playStoreRef: 'Reencarnación / Viaje evolutivo: reinicias el progreso local a cambio de multiplicador permanente.',
    cangrejalApproach: 'Avanzar del Terrario de Cristal (1–3) al Modo Playa (4) reinicia la expansión conservando especies descubiertas, árbol evolutivo y bono permanente.',
  },
  {
    aspect: 'Enfoque temático',
    playStoreRef: 'Fantasía o mutaciones absurdas (cangrejos espaciales/mitológicos) o acuarios mixtos.',
    cangrejalApproach: '100% cangrejos reales y carcinización biológica: al desbloquear cada especie descubres su historia natural y 3 datos curiosos verídicos.',
  },
];

export const DECOR_LABELS: Record<DecorKind, { label: string; cost: number; hint: string; zone: 'WATER_OR_SHORE' | 'ANY' }> = {
  CORAL: {
    label: 'Coral abanico',
    cost: 18,
    hint: 'Colócalo en agua poco profunda o borde húmedo (+felicidad y atractivo)',
    zone: 'WATER_OR_SHORE',
  },
  DECOR_ROCK: {
    label: 'Roca costera',
    cost: 14,
    hint: 'Colócala en arena o poza de marea; da cobijo visual y bienestar',
    zone: 'ANY',
  },
  SEAGRASS: {
    label: 'Vegetación acuática',
    cost: 16,
    hint: 'Algas y pastos marinos en la orilla húmeda o bajo el agua',
    zone: 'WATER_OR_SHORE',
  },
};

export const FOOD_LABELS: Record<FoodKind, { label: string; cost: number; hint: string }> = {
  DETRITUS: {
    label: 'Algas y detritus',
    cost: 4,
    hint: 'Nutre rápido a violinistas, fantasmas y juveniles',
  },
  MANGROVE_LEAF: {
    label: 'Hoja de mangle',
    cost: 5,
    hint: 'Alimento duradero para rojos, manglares, azules y ermitaños',
  },
  CALCIUM: {
    label: 'Polvo de concha',
    cost: 7,
    hint: 'Esencial para la ecdisis (muda) y endurecer el caparazón',
  },
};

export const CRAB_NAMES_ES = [
  'Coral',
  'Mangle',
  'Brisa',
  'Guijarro',
  'Estero',
  'Conchita',
  'Salitre',
  'Duna',
  'Ámbar',
  'Arena',
  'Marea',
  'Juncos',
  'Ostra',
  'Espuma',
  'Barro',
  'Nácar',
  'Caracol',
  'Bahía',
  'Turquesa',
  'Arrecife',
  'Alga',
  'Delta',
];
