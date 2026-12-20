export const TREE_COLORS = { pino: '#1f5a43', esmeralda: '#17935f', bosque: '#143d2e', salvia: '#6f8f78', carmesi: '#b3202f', vino: '#6b1426', beige: '#d9c9a6', dorado: '#c9a45c' };
export const BAUBLE_COLORS = { rojo: '#d6283a', verde: '#1f9d6b', beige: '#eadcbc', oro: '#d9a93f', vino: '#7a1a2c', marfil: '#f6efe0' };
export const TOPPERS = ['star', 'diamond', 'heart', 'moon', 'flower'];
export const LIGHTS = ['warm', 'festive', 'off'];
export const FINISHES = ['glossy', 'matte', 'metal'];
export const BAUBLES = ['smooth', 'matte', 'faceted', 'holo'];
export const T = {
  pino: 'Pino', esmeralda: 'Esmeralda', bosque: 'Bosque', salvia: 'Salvia', carmesi: 'Carmesí', vino: 'Vino', beige: 'Beige', dorado: 'Dorado',
  rojo: 'Rojo', verde: 'Verde', oro: 'Oro', marfil: 'Marfil', glossy: 'Brillante', matte: 'Mate', metal: 'Metálico', holo: 'Holográfico',
  smooth: 'Liso', faceted: 'Facetado', star: 'Estrella', diamond: 'Diamante', heart: 'Corazón', moon: 'Luna', flower: 'Flor',
  warm: 'Cálidas', festive: 'Festivas', off: 'Sin luces', cube: 'Cubo', tall: 'Alto', flat: 'Plano', hatbox: 'Sombrerera',
  dots: 'Lunares', stripes: 'Rayas', plain: 'Liso', gold: 'Oro', red: 'Rojo', green: 'Verde', white: 'Blanco', silver: 'Plata', none: 'Ninguno',
  bear: 'Oso', reindeer: 'Reno', snowman: 'Muñeco de nieve', wax: 'Lacre', snow: 'Copo', kraft: 'Kraft', s: 'Chico', m: 'Mediano', l: 'Grande',
  thin: 'Hilo', bow: 'Moño', low: 'Suave', mid: 'Media', high: 'Intensa', chain: 'Cadena', ribbon: 'Listón',
};
const COL = Object.keys(BAUBLE_COLORS);
const color = { label: 'Color', values: COL, swatch: 1 };
const size = { label: 'Tamaño', values: ['s', 'm', 'l'] };
export const OBJECTS = {
  envelope: { label: 'Sobre', icon: '✉️', opts: {
    color, seal: { label: 'Sello', values: ['heart', 'star', 'wax', 'snow'] }, paper: { label: 'Papel', values: ['matte', 'glossy', 'kraft', 'holo'] },
    size, string: { label: 'Cordón', values: ['gold', 'red', 'green', 'white'] } } },
  gift: { label: 'Regalo con peluche', icon: '🎁', opts: {
    shape: { label: 'Forma', values: ['cube', 'tall', 'flat', 'hatbox'] }, material: { label: 'Material', values: ['glossy', 'matte', 'metal', 'holo', 'stripes', 'dots'] },
    color, ribbon: { label: 'Lazo', values: ['gold', 'red', 'green', 'beige', 'none'] }, plush: { label: 'Peluche', values: ['bear', 'reindeer', 'snowman'] } } },
  boot: { label: 'Bota navideña', icon: '🧦', opts: {
    color, cuff: { label: 'Puño', values: ['white', 'beige', 'red'] }, pattern: { label: 'Estampado', values: ['plain', 'stripes', 'dots'] },
    bell: { label: 'Cascabel', values: ['gold', 'silver', 'none'] }, size } },
  bauble: { label: 'Dentro de una esfera', icon: '🔮', opts: {
    color, finish: { label: 'Acabado', values: ['smooth', 'matte', 'faceted', 'holo'] }, size,
    cap: { label: 'Casquillo', values: ['gold', 'silver', 'red'] }, ribbon: { label: 'Cuelgue', values: ['thin', 'bow', 'none'] } } },
  star: { label: 'Estrella colgante', icon: '⭐', opts: {
    color, glow: { label: 'Brillo', values: ['low', 'mid', 'high'] }, size, points: { label: 'Puntas', values: ['5', '6', '8'] },
    tail: { label: 'Cola', values: ['none', 'ribbon', 'chain'] } } },
};
