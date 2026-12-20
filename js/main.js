import { createScene } from './scene.js';
import * as V from './ui.js';
const sc = createScene(document.getElementById('c'));
function route() {
  const m = location.hash.match(/^#\/a\/([a-z2-7]{6})$/);
  if (m) V.publicView(sc, m[1]); else V.createView(sc);
}
addEventListener('hashchange', route);
route();
