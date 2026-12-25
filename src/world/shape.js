// What mesher.js packs, as geometry for three.js. Nothing is copied or worked out again here: the lists go to the graphics card as they are.
import { Box3, BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three';

export function shape(p) {
  const g = new BufferGeometry(), put = (name, list, size, norm) => g.setAttribute(name, new BufferAttribute(list, size, norm));
  put('position', p.P, 3); put('normal', p.N, 4, true); put('aCol', p.C, 4, true); put('aUv', p.U, 2); put('aMat', p.M, 4); if (p.T) put('aStep', p.T, 2);
  g.setIndex(new BufferAttribute(p.I, 1));
  g.boundingBox = new Box3(new Vector3(p.box[0], p.box[1], p.box[2]), new Vector3(p.box[3], p.box[4], p.box[5])); g.boundingSphere = new Sphere(new Vector3(p.ball[0], p.ball[1], p.ball[2]), p.ball[3]);
  return g;
}
// loose lists of numbers as geometry: { name: [list, size] }
export function lines(lists, index) { const g = new BufferGeometry(); for (const k in lists) g.setAttribute(k, new BufferAttribute(lists[k][0], lists[k][1])); if (index) g.setIndex(index); return g; }
