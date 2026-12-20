import * as THREE from 'three';

export function createRodent() {
  const root = new THREE.Group();
  root.scale.setScalar(.25);
  const body = new THREE.Group(); root.add(body);
  const fur = new THREE.MeshStandardMaterial({ color:'#b87943', roughness:1, flatShading:true });
  const belly = new THREE.MeshStandardMaterial({ color:'#ead8bd', roughness:1, flatShading:true });
  const pink = new THREE.MeshStandardMaterial({ color:'#d98d91', roughness:.8 });
  const black = new THREE.MeshStandardMaterial({ color:'#211c20', roughness:.35 });
  const ball = (x,y,z,sx,sy,sz,mat) => {
    const m=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),mat);
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;body.add(m);return m;
  };
  ball(0,.62,0,.66,.55,.82,fur);
  ball(0,.42,.43,.48,.34,.45,belly);
  ball(0,.98,.5,.48,.47,.48,fur);
  for(const side of [-1,1]) {
    ball(side*.29,1.35,.43,.18,.34,.13,pink);
    ball(side*.16,1.05,.91,.065,.07,.045,black);
    ball(side*.3,.78,.82,.14,.1,.08,belly);
    ball(side*.3,.79,.89,.035,.035,.025,black);
    ball(side*.36,.15,.25,.16,.14,.23,belly);
  }
  ball(0,.91,.96,.085,.065,.06,pink);
  ball(0,.35,-.78,.17,.17,.18,fur);
  root.userData.body=body;
  root.userData.walk=0;
  return root;
}
