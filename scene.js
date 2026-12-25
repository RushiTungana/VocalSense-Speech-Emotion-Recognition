import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js';

const canvas = document.getElementById('micScene');
if (canvas) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(5.3, 3.0, 8.8);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xe7ddc8, 0x25231d, 1.4));
  const key = new THREE.SpotLight(0xffe2b8, 115, 20, Math.PI / 5, .48, 1.3);
  key.position.set(4, 7, 6); key.target.position.set(0, 1.5, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xb4c0c2, 3.2); rim.position.set(-5, 3, -4); scene.add(rim);
  const warm = new THREE.PointLight(0xb56a45, 18, 9); warm.position.set(-2, 1.2, 3); scene.add(warm);

  const mic = new THREE.Group(); scene.add(mic);
  const black = new THREE.MeshPhysicalMaterial({ color: 0x171918, metalness: .82, roughness: .25, clearcoat: .8, clearcoatRoughness: .18 });
  const darkSteel = new THREE.MeshPhysicalMaterial({ color: 0x3b403d, metalness: .9, roughness: .31 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0x98734d, metalness: .88, roughness: .24, clearcoat: .6 });
  const meshMat = new THREE.MeshStandardMaterial({ color: 0x9b9c91, metalness: .82, roughness: .42, side: THREE.DoubleSide });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x101210, roughness: .86, metalness: .08 });
  const makeCylinder = (r1,r2,h,mat,x,y,z,segments=96) => { const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments,1),mat);m.position.set(x,y,z);mic.add(m);return m; };
  const makeTorus = (radius,tube,y,mat) => {const m=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,12,100),mat);m.rotation.x=Math.PI/2;m.position.y=y;mic.add(m);return m;};

  // Weighted desk base and machined stand.
  makeCylinder(.82,.9,.16,black,0,.08,0,128);
  makeCylinder(.72,.78,.035,brass,0,.17,0,128);
  makeCylinder(.12,.12,1.05,darkSteel,0,.76,0,64);
  makeCylinder(.19,.19,.08,black,0,1.29,0,64);
  makeTorus(.2,.018,1.34,brass);
  // Shock-mount yoke: a curved metal cradle with visible cross braces.
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(.72,.035,16,120,Math.PI*1.5),brass);
  hoop.rotation.set(Math.PI/2,0,Math.PI*.25);hoop.position.set(0,2.05,0);mic.add(hoop);
  for (let a of [-1,1]) { const brace=makeCylinder(.025,.025,.86,darkSteel,a*.43,1.78,0,24);brace.rotation.z=a*.48; }
  // Microphone capsule, turned metal body with rounded shoulder.
  makeCylinder(.43,.43,1.23,black,0,2.18,0,128);
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(.43,64,32,0,Math.PI*2,0,Math.PI/2),darkSteel);shoulder.position.y=2.795;mic.add(shoulder);
  const lowerCap = new THREE.Mesh(new THREE.SphereGeometry(.43,64,32,0,Math.PI*2,Math.PI/2,Math.PI/2),black);lowerCap.position.y=1.565;mic.add(lowerCap);
  makeTorus(.435,.018,1.72,brass);makeTorus(.438,.012,2.62,brass);
  // Fine woven grille: dense longitudinal wires and fine horizontal bands.
  const grilleY=2.82, grilleH=.72, grilleR=.405;
  for(let i=0;i<48;i++){
    const a=i/48*Math.PI*2;const points=[];
    for(let j=0;j<=20;j++){const t=j/20;const y=grilleY-grilleH/2+t*grilleH;const taper=.96+.04*Math.sin(t*Math.PI);points.push(new THREE.Vector3(Math.cos(a)*grilleR*taper,y,Math.sin(a)*grilleR*taper));}
    const curve=new THREE.CatmullRomCurve3(points);const wire=new THREE.Mesh(new THREE.TubeGeometry(curve,40,.0045,5,false),meshMat);mic.add(wire);
  }
  for(let j=0;j<17;j++){const t=j/16;const y=grilleY-grilleH/2+t*grilleH;const radius=grilleR*(.96+.04*Math.sin(t*Math.PI));const band=new THREE.Mesh(new THREE.TorusGeometry(radius,.0035,5,100),meshMat);band.rotation.x=Math.PI/2;band.position.y=y;mic.add(band);}
  // Small machined switch, connector and cable detail.
  const switchPlate=new THREE.Mesh(new THREE.BoxGeometry(.18,.11,.025),brass);switchPlate.position.set(0,1.98,.431);mic.add(switchPlate);
  const switchKnob=new THREE.Mesh(new THREE.SphereGeometry(.035,24,16),rubber);switchKnob.position.set(0,1.98,.46);mic.add(switchKnob);
  makeCylinder(.1,.1,.14,black,0,1.48,0,48);
  // Floating, restrained acoustic rings behind the instrument.
  const rings=new THREE.Group();scene.add(rings);
  for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.55+i*.38,.006,6,140),new THREE.MeshBasicMaterial({color:i===1?0xb87958:0xbab09a,transparent:true,opacity:.23-i*.045}));ring.position.set(0,2.1,-.9-i*.13);rings.add(ring);}
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4,96),new THREE.MeshStandardMaterial({color:0x252720,roughness:.92,metalness:.05}));floor.rotation.x=-Math.PI/2;floor.position.y=-.02;scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.2,64),new THREE.MeshBasicMaterial({color:0x0b0c0a,transparent:true,opacity:.42}));shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.2,.55,1);shadow.position.set(0,.005,0);scene.add(shadow);

  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  const clock=new THREE.Clock();
  function animate(){requestAnimationFrame(animate);const t=clock.getElapsedTime();mic.rotation.y=Math.sin(t*.22)*.16;mic.position.y=Math.sin(t*.8)*.025;mic.rotation.z=Math.sin(t*.31)*.018;rings.rotation.z=Math.sin(t*.08)*.06;camera.position.x=5.3+Math.sin(t*.13)*.16;camera.lookAt(0,1.95,0);renderer.render(scene,camera);}
  animate();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resize();});
}
