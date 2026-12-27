import * as THREE from 'three';
import { PaperRectCutout, PaperTrayConfig, SubContainerConfig } from '../types/dieline';
import { resolvePaperTray } from './insertAddonsEngine';

function phaseProgress(t: number, start: number, end: number): number {
  const x = Math.max(0, Math.min(1, (t - start) / Math.max(0.0001, end - start)));
  return x * x * (3 - 2 * x);
}

/**
 * Builds a true hinged Straight Tuck End (STE) sub-container box.
 * At foldProgress = 0, every panel lies flat in the XZ plane like an unfolded dieline sheet.
 * At foldProgress = 100, walls, dust flaps, top tuck cover, and both tuck tongues fold cleanly closed
 * with both tongues tucked INSIDE the front wall (never sticking upward).
 */
export function buildSubContainerGroup3D(sub: SubContainerConfig): THREE.Group {
  const group = new THREE.Group();
  group.name = `subcontainer-${sub.id}`;
  group.userData = { kind: 'subcontainer', id: sub.id };

  const L = Math.max(12, sub.length);
  const W = Math.max(12, sub.width);
  const H = Math.max(12, sub.height);
  const T = Math.max(0.25, Math.min(2.5, sub.boardThickness));
  const foldT = Math.max(0, Math.min(1, (sub.foldProgress ?? 100) / 100));

  // Staggered fold phases prevent self-intersection while unfolding/folding
  const wallT = phaseProgress(foldT, 0.0, 0.52);
  const dustT = phaseProgress(foldT, 0.38, 0.7);
  const lidT = phaseProgress(foldT, 0.58, 0.88);
  const tongueT = phaseProgress(foldT, 0.76, 1.0);

  const bodyColor = new THREE.Color(sub.colorHex || '#d8c5a3');
  const outerMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: bodyColor.clone().multiplyScalar(0.88),
    roughness: 0.88,
    metalness: 0.02,
  });
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x3f3428,
    transparent: true,
    opacity: 0.55,
  });

  const makePanel = (
    pw: number,
    ph: number,
    pd: number,
    px: number,
    py: number,
    pz: number,
    useInner = false
  ) => {
    const geom = new THREE.BoxGeometry(pw, ph, pd);
    const mesh = new THREE.Mesh(geom, useInner ? innerMat : outerMat);
    mesh.position.set(px, py, pz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { kind: 'subcontainer', id: sub.id };
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom), edgeMat));
    return mesh;
  };

  const dustLen = Math.max(6, Math.min(W * 0.52, H * 0.45));
  const tongueH = Math.max(6, Math.min(16, W * 0.38, H * 0.34));
  const glueLap = Math.max(5, Math.min(12, W * 0.35));

  // 1. Anchored Bottom Tuck Cover lying flat on y = T/2 (x in [-L/2, L/2], z in [-W/2, W/2])
  const bottomCover = makePanel(L, T, W, 0, T / 2, 0);
  group.add(bottomCover);

  // 1a. Bottom Tuck Tongue at front edge (+Z): folds UP (+Y) inside front wall via rotateX(-PI/2)
  const bottomTonguePivot = new THREE.Group();
  bottomTonguePivot.position.set(0, T / 2, W / 2);
  bottomTonguePivot.rotation.x = -(Math.PI * 0.5) * tongueT;
  bottomTonguePivot.add(
    makePanel(Math.max(6, L - T * 2.5), T * 0.9, tongueH, 0, 0, tongueH / 2, true)
  );
  group.add(bottomTonguePivot);

  // 2. Back Wall hinged from bottom cover back edge (-Z):
  //    Extends along local -Z from 0 to -H. rotateX(+PI/2) swings -Z straight UP (+Y world).
  //    After +90° X rotation: local -Z -> +Y world (up), local +Y -> -Z world (outward), local -Y -> +Z world (inward).
  const backWallPivot = new THREE.Group();
  backWallPivot.position.set(0, T / 2, -W / 2);
  backWallPivot.rotation.x = (Math.PI * 0.5) * wallT;
  backWallPivot.add(makePanel(L, T, H, 0, 0, -H / 2));
  group.add(backWallPivot);

  // 3. Left Side Wall hinged from Back Wall left edge (-L/2):
  //    In Back Wall local frame (after +90° X): local +Y -> world +Z (INWARD), local -Z -> world +Y (UP).
  //    Extends along local -X from 0 to -W. rotateZ(-PI/2) swings -X toward local +Y (inward +Z world).
  //    After -90° Z rotation: local +Y -> world +X (INWARD into box).
  const leftWallPivot = new THREE.Group();
  leftWallPivot.position.set(-L / 2, 0, 0);
  leftWallPivot.rotation.z = -(Math.PI * 0.5) * wallT;
  leftWallPivot.add(makePanel(W, T, H, -W / 2, 0, -H / 2));
  backWallPivot.add(leftWallPivot);

  // Left Bottom Dust Flap (at z = 0, extends +Z): swings toward local +Y (inward) via rotateX(-PI/2)
  const leftBotDust = new THREE.Group();
  leftBotDust.position.set(-W / 2, 0, 0);
  leftBotDust.rotation.x = -(Math.PI * 0.5) * dustT;
  leftBotDust.add(makePanel(Math.max(4, W - T * 2), T * 0.9, dustLen, 0, 0, dustLen / 2, true));
  leftWallPivot.add(leftBotDust);

  // Left Top Dust Flap (at z = -H, extends -Z): swings toward local +Y (inward) via rotateX(+PI/2)
  const leftTopDust = new THREE.Group();
  leftTopDust.position.set(-W / 2, 0, -H);
  leftTopDust.rotation.x = (Math.PI * 0.5) * dustT;
  leftTopDust.add(makePanel(Math.max(4, W - T * 2), T * 0.9, dustLen, 0, 0, -dustLen / 2, true));
  leftWallPivot.add(leftTopDust);

  // 4. Right Side Wall hinged from Back Wall right edge (+L/2):
  //    Extends along local +X from 0 to +W. rotateZ(+PI/2) swings +X toward local +Y (inward +Z world).
  //    After +90° Z rotation: local +Y -> world -X (INWARD into box).
  const rightWallPivot = new THREE.Group();
  rightWallPivot.position.set(L / 2, 0, 0);
  rightWallPivot.rotation.z = (Math.PI * 0.5) * wallT;
  rightWallPivot.add(makePanel(W, T, H, W / 2, 0, -H / 2));
  backWallPivot.add(rightWallPivot);

  // Right Bottom Dust Flap (at z = 0, extends +Z): swings toward local +Y (inward) via rotateX(-PI/2)
  const rightBotDust = new THREE.Group();
  rightBotDust.position.set(W / 2, 0, 0);
  rightBotDust.rotation.x = -(Math.PI * 0.5) * dustT;
  rightBotDust.add(makePanel(Math.max(4, W - T * 2), T * 0.9, dustLen, 0, 0, dustLen / 2, true));
  rightWallPivot.add(rightBotDust);

  // Right Top Dust Flap (at z = -H, extends -Z): swings toward local +Y (inward) via rotateX(+PI/2)
  const rightTopDust = new THREE.Group();
  rightTopDust.position.set(W / 2, 0, -H);
  rightTopDust.rotation.x = (Math.PI * 0.5) * dustT;
  rightTopDust.add(makePanel(Math.max(4, W - T * 2), T * 0.9, dustLen, 0, 0, -dustLen / 2, true));
  rightWallPivot.add(rightTopDust);

  // 5. Front Wall hinged from Right Side Wall outer edge (+W):
  //    Extends along local +X from 0 to +L. rotateZ(+PI/2) swings +X toward local +Y (across front toward -X world).
  const frontWallPivot = new THREE.Group();
  frontWallPivot.position.set(W, 0, 0);
  frontWallPivot.rotation.z = (Math.PI * 0.5) * wallT;
  const frontPanel = makePanel(L, T, H, L / 2, 0, -H / 2);
  frontWallPivot.add(frontPanel);

  // Subtle thumb notch arc on the outside top edge of the Front panel (local -Y = outward +Z world)
  const notchR = Math.min(5.5, L * 0.14);
  const notchGeom = new THREE.RingGeometry(notchR * 0.72, notchR, 20, 1, 0, Math.PI);
  const notchMesh = new THREE.Mesh(
    notchGeom,
    new THREE.MeshBasicMaterial({ color: 0x3f3428, side: THREE.DoubleSide })
  );
  notchMesh.rotation.x = Math.PI / 2;
  notchMesh.position.set(L / 2, -T * 0.56, -H + 0.15);
  frontWallPivot.add(notchMesh);

  // 5a. Glue Flap hinged from Front Wall outer edge (+L): tucks inside left wall via rotateZ(+PI/2)
  const gluePivot = new THREE.Group();
  gluePivot.position.set(L, 0, 0);
  gluePivot.rotation.z = (Math.PI * 0.5) * wallT;
  gluePivot.add(
    makePanel(glueLap, T * 0.85, Math.max(6, H - T * 2), glueLap / 2, 0, -H / 2, true)
  );
  frontWallPivot.add(gluePivot);
  rightWallPivot.add(frontWallPivot);

  // 6. Top Straight Tuck Cover hinged from Back Wall top edge (-H):
  //    Extends along local -Z from 0 to -W. rotateX(+PI/2) swings -Z toward local +Y (forward over top).
  const topCoverPivot = new THREE.Group();
  topCoverPivot.position.set(0, 0, -H);
  topCoverPivot.rotation.x = (Math.PI * 0.5) * lidT;
  topCoverPivot.add(makePanel(L, T, W, 0, 0, -W / 2));
  backWallPivot.add(topCoverPivot);

  // 6a. Top Tuck Tongue hinged from Top Cover front edge (-W):
  //     After topCover +90° X: local +Y -> world -Y (DOWN inside box!).
  //     rotateX(+PI/2) swings -Z toward local +Y (straight DOWN inside the front wall).
  const topTonguePivot = new THREE.Group();
  topTonguePivot.position.set(0, 0, -W);
  topTonguePivot.rotation.x = (Math.PI * 0.5) * tongueT;
  topTonguePivot.add(
    makePanel(Math.max(6, L - T * 2.5), T * 0.9, tongueH, 0, 0, -tongueH / 2, true)
  );
  topCoverPivot.add(topTonguePivot);

  group.position.set(sub.posX || 0, Math.max(0, sub.posY || 0), sub.posZ || 0);
  group.rotation.set(
    THREE.MathUtils.degToRad(sub.rotationXDeg || 0),
    THREE.MathUtils.degToRad(sub.rotationYDeg || 0),
    THREE.MathUtils.degToRad(sub.rotationZDeg || 0)
  );
  return group;
}

/**
 * Builds Three.js meshes for all arrayed instances of a hanging rectangular paper tray:
 * - Cup hangs downward from `deckY` (so top opening sits right inside the rectangular cutout)
 * - Mandatory 4-sided extended outer rim flange sits flush on top of the deck (`y = deckY`)
 *   so the rectangular cup physically hangs by its rim.
 */
export function buildPaperTrayGroup3D(
  tray: PaperTrayConfig,
  rectCutouts: PaperRectCutout[] | undefined,
  deckY: number
): THREE.Group {
  const resolved = resolvePaperTray(tray, rectCutouts, deckY);
  const group = new THREE.Group();
  group.name = `paper-tray-${tray.id}`;
  group.userData = { kind: 'paper-tray', id: tray.id };

  const W = resolved.innerWidth;
  const D = resolved.innerDepth;
  const H = resolved.cupHeight;
  const R = resolved.rimWidth;
  const T = resolved.boardThickness;

  const baseColor = new THREE.Color(tray.colorHex || '#e6dcc7');
  const cupMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.8,
    metalness: 0.03,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: baseColor.clone().multiplyScalar(1.04),
    roughness: 0.72,
    metalness: 0.04,
  });
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x4b4032,
    transparent: true,
    opacity: 0.48,
  });

  // Shared geometries across all arrayed instances for performance
  const bottomGeom = new THREE.BoxGeometry(W, T, D);
  const fbWallGeom = new THREE.BoxGeometry(W, H, T);
  const lrWallGeom = new THREE.BoxGeometry(T, H, D - T * 2);

  // 4-sided mandatory extended rim flange (continuous rectangular frame sitting ON deckY)
  const rimFBGeom = new THREE.BoxGeometry(W + R * 2, T, R);
  const rimLRGeom = new THREE.BoxGeometry(R, T, D);

  const rimEdgeFB = new THREE.EdgesGeometry(rimFBGeom);
  const rimEdgeLR = new THREE.EdgesGeometry(rimLRGeom);
  const cupEdgeFB = new THREE.EdgesGeometry(fbWallGeom);
  const cupEdgeLR = new THREE.EdgesGeometry(lrWallGeom);
  const bottomEdge = new THREE.EdgesGeometry(bottomGeom);

  for (const inst of resolved.instances) {
    const instGroup = new THREE.Group();
    instGroup.position.set(resolved.cx + inst.dx, deckY, resolved.cz + inst.dz);

    // Cup bottom (hanging below deck at y = -H)
    const bottom = new THREE.Mesh(bottomGeom, cupMat);
    bottom.position.set(0, -H + T / 2, 0);
    bottom.castShadow = true;
    bottom.receiveShadow = true;
    bottom.add(new THREE.LineSegments(bottomEdge, edgeMat));
    instGroup.add(bottom);

    // Front & Back cup walls
    for (const sz of [-1, 1]) {
      const wall = new THREE.Mesh(fbWallGeom, cupMat);
      wall.position.set(0, -H / 2, sz * (D / 2 - T / 2));
      wall.castShadow = true;
      wall.receiveShadow = true;
      wall.add(new THREE.LineSegments(cupEdgeFB, edgeMat));
      instGroup.add(wall);
    }

    // Left & Right cup walls
    for (const sx of [-1, 1]) {
      const wall = new THREE.Mesh(lrWallGeom, cupMat);
      wall.position.set(sx * (W / 2 - T / 2), -H / 2, 0);
      wall.castShadow = true;
      wall.receiveShadow = true;
      wall.add(new THREE.LineSegments(cupEdgeLR, edgeMat));
      instGroup.add(wall);
    }

    // Mandatory 4-sided outer rim flap resting right on top of deckY (y = T/2 + 0.08 z-bias)
    const rimY = T / 2 + 0.08;
    for (const sz of [-1, 1]) {
      const rim = new THREE.Mesh(rimFBGeom, rimMat);
      rim.position.set(0, rimY, sz * (D / 2 + R / 2));
      rim.castShadow = true;
      rim.receiveShadow = true;
      rim.add(new THREE.LineSegments(rimEdgeFB, edgeMat));
      instGroup.add(rim);
    }
    for (const sx of [-1, 1]) {
      const rim = new THREE.Mesh(rimLRGeom, rimMat);
      rim.position.set(sx * (W / 2 + R / 2), rimY, 0);
      rim.castShadow = true;
      rim.receiveShadow = true;
      rim.add(new THREE.LineSegments(rimEdgeLR, edgeMat));
      instGroup.add(rim);
    }

    group.add(instGroup);
  }

  return group;
}
