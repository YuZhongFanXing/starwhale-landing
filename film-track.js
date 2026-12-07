export function edgeAt(phase, geometry) {
  const a = phase + .26 * Math.sin(phase);
  const s = Math.sin(a), c = Math.cos(a);
  const x = .87*s + .05*Math.sin(2*a);
  const z = .70*c + .11*Math.cos(2*a-.6);
  const y = .225*c - .055*s + .065*Math.cos(2*a+.8) - .048*Math.sin(3*a) - .085;
  // Periodic banking keeps the same edge uppermost around the entire loop.
  const bank = .18 + .78*Math.sin(a-.5) + .37*Math.sin(2*a+.4);
  const half = geometry.thickness;
  const acrossX = -.24*Math.sin(bank)*s;
  const acrossZ = Math.sin(bank);
  const project = side => {
    const distance = z + side*half*acrossZ;
    const perspective = 1/(1-.44*distance);
    return {
      x: (x+side*half*acrossX)*geometry.radius*perspective,
      y: (y*geometry.elevation + side*half*Math.cos(bank)*geometry.radius)*perspective,
    };
  };
  return {top: project(-1), bottom: project(1), z, bank};
}

// Homography from a CSS rectangle to the four projected corners.
// Neighboring slices share an edge, so the photo and both rails bend together.
export function surfaceTransform(left, right, width, height) {
  const {top:a,bottom:d} = left, {top:b,bottom:c} = right;
  const ex=b.x-c.x, fx=d.x-c.x, ey=b.y-c.y, fy=d.y-c.y;
  const sx=a.x-b.x+c.x-d.x, sy=a.y-b.y+c.y-d.y;
  const determinant=ex*fy-fx*ey;
  const g=Math.abs(determinant)>1e-6 ? (sx*fy-fx*sy)/determinant : 0;
  const h=Math.abs(determinant)>1e-6 ? (ex*sy-sx*ey)/determinant : 0;
  // An edge-on fold can cross the projective horizon within a slice.
  // Use its local affine tangent there to keep the thin return bounded.
  if (Math.abs(g) + Math.abs(h) > .40) {
    const ux = ((b.x-a.x)+(c.x-d.x))/(2*width);
    const uy = ((b.y-a.y)+(c.y-d.y))/(2*width);
    return 'matrix('+[ux,uy,(d.x-a.x)/height,(d.y-a.y)/height,a.x,a.y].join(',')+')';
  }
  return 'matrix3d('+[
    (b.x-a.x+g*b.x)/width,(b.y-a.y+g*b.y)/width,0,g/width,
    (d.x-a.x+h*d.x)/height,(d.y-a.y+h*d.y)/height,0,h/height,
    0,0,1,0,a.x,a.y,0,1
  ].join(',')+')';
}



