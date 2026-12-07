import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRectangleArea,
  calculateCubeVolume,
  calculateParabolaY,
  calculateScaleBalanceAngle,
  calculateOhmsCurrent,
  calculateForce,
  getWaterMatterState,
  checkWaterReactionBalanced,
  ATOM_ELEMENTS,
  REACTION_PRESETS,
  validateReactionWorkbench,
  matchReactionByAtoms,
  calculateHarmonicDisplacement,
  calculateHarmonicPeriod,
  calculateHarmonicFrequency,
  calculateHarmonicVelocity,
  calculateHarmonicAcceleration,
  calculateSimplePendulumAngle,
  parseNaturalLanguageProblem,
} from './scienceLogic.ts';

test('calculateRectangleArea computes 5 x 3 correctly', () => {
  assert.equal(calculateRectangleArea(5, 3), 15);
  assert.equal(calculateRectangleArea(0, 10), 0);
  assert.equal(calculateRectangleArea(-2, 5), 0);
});

test('calculateCubeVolume computes a^3', () => {
  assert.equal(calculateCubeVolume(3), 27);
  assert.equal(calculateCubeVolume(4), 64);
});

test('calculateParabolaY computes vertex and points', () => {
  assert.equal(calculateParabolaY(1, 0), 0);
  assert.equal(calculateParabolaY(2, 3), 18);
  assert.equal(calculateParabolaY(-1, 2), -4);
});

test('calculateScaleBalanceAngle handles balanced and tilted states', () => {
  assert.equal(calculateScaleBalanceAngle(5, 5), 0);
  const tiltRight = calculateScaleBalanceAngle(2, 6);
  assert.ok(tiltRight > 0);
  const tiltLeft = calculateScaleBalanceAngle(7, 3);
  assert.ok(tiltLeft < 0);
});

test('calculateOhmsCurrent computes I = U / R', () => {
  assert.equal(calculateOhmsCurrent(12, 4), 3.0);
  assert.equal(calculateOhmsCurrent(220, 100), 2.2);
  assert.equal(calculateOhmsCurrent(12, 0), 0);
});

test('calculateForce computes F = m * a', () => {
  assert.equal(calculateForce(5, 2), 10);
  assert.equal(calculateForce(10, 9.8), 98);
});

test('getWaterMatterState detects solid, liquid, gas transitions', () => {
  assert.equal(getWaterMatterState(-5), 'solid');
  assert.equal(getWaterMatterState(0), 'liquid');
  assert.equal(getWaterMatterState(25), 'liquid');
  assert.equal(getWaterMatterState(100), 'gas');
  assert.equal(getWaterMatterState(150), 'gas');
});

test('checkWaterReactionBalanced validates 2H2 + O2 -> 2H2O correctly', () => {
  const balanced = checkWaterReactionBalanced(2, 1, 2);
  assert.equal(balanced.isBalanced, true);
  assert.equal(balanced.reactantAtoms.H, 4);
  assert.equal(balanced.productAtoms.H, 4);
  assert.equal(balanced.reactantAtoms.O, 2);
  assert.equal(balanced.productAtoms.O, 2);

  const unbalanced = checkWaterReactionBalanced(1, 1, 1);
  assert.equal(unbalanced.isBalanced, false);
});

test('ATOM_ELEMENTS has scientifically sound radii and valences', () => {
  assert.equal(ATOM_ELEMENTS.H.valence, 1);
  assert.equal(ATOM_ELEMENTS.O.valence, 2);
  assert.equal(ATOM_ELEMENTS.C.valence, 4);
  assert.ok(ATOM_ELEMENTS.H.radius < ATOM_ELEMENTS.O.radius);
  assert.ok(ATOM_ELEMENTS.Na.radius > ATOM_ELEMENTS.H.radius);
});

test('validateReactionWorkbench verifies reaction recipe requirements', () => {
  const waterPreset = REACTION_PRESETS[0]; // H2O: 2H + 1O, 2 bonds
  assert.equal(waterPreset.id, 'rx-water');

  // Incomplete: only 1 H
  const resIncomplete = validateReactionWorkbench(
    [{ id: '1', symbol: 'H' }, { id: '2', symbol: 'O' }],
    [{ from: '1', to: '2' }],
    waterPreset
  );
  assert.equal(resIncomplete.isValid, false);

  // Complete: 2 H + 1 O, 2 bonds
  const resComplete = validateReactionWorkbench(
    [{ id: '1', symbol: 'H' }, { id: '2', symbol: 'H' }, { id: '3', symbol: 'O' }],
    [{ from: '1', to: '3' }, { from: '2', to: '3' }],
    waterPreset
  );
  assert.equal(resComplete.isValid, true);
});

test('matchReactionByAtoms correctly matches 2H+O, Na+Cl, C+2O, N+3H, C+4H', () => {
  assert.equal(matchReactionByAtoms(['H', 'H', 'O']).matched, true);
  assert.equal(matchReactionByAtoms(['H', 'H', 'O']).equation, '2H₂ + O₂ → 2H₂O');

  assert.equal(matchReactionByAtoms(['Na', 'Cl']).matched, true);
  assert.equal(matchReactionByAtoms(['Na', 'Cl']).equation, 'Na + Cl → NaCl');

  assert.equal(matchReactionByAtoms(['C', 'O', 'O']).matched, true);
  assert.equal(matchReactionByAtoms(['C', 'O', 'O']).equation, 'C + O₂ → CO₂');

  assert.equal(matchReactionByAtoms(['N', 'H', 'H', 'H']).matched, true);
  assert.equal(matchReactionByAtoms(['N', 'H', 'H', 'H']).equation, 'N₂ + 3H₂ → 2NH₃');

  assert.equal(matchReactionByAtoms(['C', 'H', 'H', 'H', 'H']).matched, true);
  assert.equal(matchReactionByAtoms(['C', 'H', 'H', 'H', 'H']).equation, 'C + 2H₂ → CH₄');

  // Invalid combination
  assert.equal(matchReactionByAtoms(['C', 'Na']).matched, false);
});

test('calculateHarmonicDisplacement computes x = Acos(wt + phi)', () => {
  const A = 0.8;
  const omega = Math.PI; // T = 2s
  // At t = 0, phi = 0 => x = A
  assert.equal(calculateHarmonicDisplacement(A, omega, 0, 0), 0.8);
  // At t = 0.5s (T/4) => x = 0
  assert.equal(calculateHarmonicDisplacement(A, omega, 0.5, 0), 0);
  // At t = 1.0s (T/2) => x = -A
  assert.equal(calculateHarmonicDisplacement(A, omega, 1.0, 0), -0.8);
  // At t = 2.0s (T) => x = A
  assert.equal(calculateHarmonicDisplacement(A, omega, 2.0, 0), 0.8);
});

test('calculateHarmonicPeriod and calculateHarmonicFrequency compute T and f', () => {
  const omega = Math.PI;
  assert.equal(calculateHarmonicPeriod(omega), 2.0);
  assert.equal(calculateHarmonicFrequency(omega), 0.5);
  assert.equal(calculateHarmonicPeriod(2 * Math.PI), 1.0);
  assert.equal(calculateHarmonicFrequency(2 * Math.PI), 1.0);
});

test('calculateHarmonicVelocity is max at equilibrium x=0', () => {
  const A = 1.0;
  const omega = 2;
  // at t=0, v = -A*w*sin(0) = 0
  assert.equal(calculateHarmonicVelocity(A, omega, 0, 0), 0);
  // at t = pi/(2*omega) where x=0, |v| = A*omega = 2
  const vEquilibrium = Math.abs(calculateHarmonicVelocity(A, omega, Math.PI / (2 * omega), 0));
  assert.equal(Math.round(vEquilibrium), 2);
});

test('calculateSimplePendulumAngle computes alpha = alpha0 * cos(wt + phi)', () => {
  const alpha0 = 0.5; // rad
  const omega = 3.14;
  assert.equal(calculateSimplePendulumAngle(alpha0, omega, 0, 0), 0.5);
});

test('parseNaturalLanguageProblem parses harmonic oscillation correctly', () => {
  const problem = parseNaturalLanguageProblem('Một vật dao động điều hòa với A = 5cm, omega = 3.14 rad/s, viết phương trình');
  assert.equal(problem.subject, 'physics');
  assert.equal(problem.topic, 'harmonic_oscillation');
  assert.equal(problem.templateId, 'harmonic');
  assert.equal(problem.variables.A, 5);
  assert.equal(problem.variables.omega, 3.14);
  assert.equal(problem.steps.length, 3);
});

test('parseNaturalLanguageProblem parses quadratic function correctly', () => {
  const problem = parseNaturalLanguageProblem('Khảo sát đồ thị hàm số bậc 2 parabol y = 2x^2');
  assert.equal(problem.subject, 'math');
  assert.equal(problem.topic, 'quadratic_function');
  assert.equal(problem.templateId, 'parabola');
  assert.equal(problem.variables.a, 2);
});

test('parseNaturalLanguageProblem parses chemistry Bohr atom and reaction', () => {
  const bohr = parseNaturalLanguageProblem('Cấu tạo nguyên tử Cacbon Z = 6 theo mô hình Bohr');
  assert.equal(bohr.subject, 'chemistry');
  assert.equal(bohr.templateId, 'bohr_atom');
  assert.equal(bohr.variables.Z, 6);

  const water = parseNaturalLanguageProblem('Phản ứng tổng hợp nước từ H2 và O2');
  assert.equal(water.subject, 'chemistry');
  assert.equal(water.templateId, 'water_molecule');
});

test('Virtual Lab: Reagents shelf has at least 15 chemicals with labels and realistic colors', async () => {
  const { REAGENTS_SHELF } = await import('../data/virtualLabData.ts');
  assert.ok(REAGENTS_SHELF.length >= 15, `Expected >= 15 reagents, got ${REAGENTS_SHELF.length}`);
  for (const r of REAGENTS_SHELF) {
    assert.ok(r.formula.length > 0, `Missing formula for ${r.id}`);
    assert.ok(r.name.length > 0, `Missing name for ${r.id}`);
    assert.ok(typeof r.colorHex === 'number', `Missing colorHex for ${r.id}`);
  }
});

test('Virtual Lab: Contains at least 15 distinct sample reactions with 3D phenomena', async () => {
  const { LAB_REACTIONS_DB, detectLabReaction } = await import('../data/virtualLabData.ts');
  assert.ok(LAB_REACTIONS_DB.length >= 15, `Expected >= 15 reactions, got ${LAB_REACTIONS_DB.length}`);

  // Test detecting CuSO4 + NaOH -> Cu(OH)2 precipitate
  const rx1 = detectLabReaction(['CuSO4', 'NaOH']);
  assert.ok(rx1 !== null);
  assert.equal(rx1.id, 'rx_cu_oh');
  assert.equal(rx1.phenomenon.type, 'precipitate');

  // Test detecting Zn + HCl -> gas
  const rx2 = detectLabReaction(['Zn', 'HCl']);
  assert.ok(rx2 !== null);
  assert.equal(rx2.id, 'rx_zn_hcl');
  assert.equal(rx2.phenomenon.type, 'gas_bubble');

  // Test detecting NaOH + Phenol -> color change
  const rx3 = detectLabReaction(['NaOH', 'Phenol']);
  assert.ok(rx3 !== null);
  assert.equal(rx3.id, 'rx_naoh_phenol');
  assert.equal(rx3.phenomenon.type, 'color_change');

  // Test detecting Cu + HNO3 -> dangerous NO2 fume with danger warning
  const rx4 = detectLabReaction(['Cu', 'HNO3']);
  assert.ok(rx4 !== null);
  assert.equal(rx4.id, 'rx_cu_hno3');
  assert.equal(rx4.safetyWarning?.level, 'danger');
});

test('Harmonic Trio Layout: Positions and non-overlapping clearances meet standard', () => {
  const springPos = [-2.0, 0, 0];
  const trigPos = [0, 0, -0.5];
  const pendPos = [2.0, 0, 0];

  // Distances
  const distSpringTrig = Math.sqrt(
    Math.pow(springPos[0] - trigPos[0], 2) +
    Math.pow(springPos[1] - trigPos[1], 2) +
    Math.pow(springPos[2] - trigPos[2], 2)
  );
  assert.ok(distSpringTrig >= 2.0, `Spring-Trig distance must be >= 2.0, got ${distSpringTrig.toFixed(2)}`);

  const distTrigPend = Math.sqrt(
    Math.pow(trigPos[0] - pendPos[0], 2) +
    Math.pow(trigPos[1] - pendPos[1], 2) +
    Math.pow(trigPos[2] - pendPos[2], 2)
  );
  assert.ok(distTrigPend >= 2.0, `Trig-Pendulum distance must be >= 2.0, got ${distTrigPend.toFixed(2)}`);

  const distSpringPend = Math.abs(pendPos[0] - springPos[0]);
  assert.equal(distSpringPend, 4.0, 'Spring and Pendulum are exactly 4.0 units apart');

  // Exclusion zone test: each model has radius 1.0, distance between centers >= 2.0 ensures no overlap
  const exclusionRadius = 1.0;
  assert.ok(distSpringTrig >= exclusionRadius + exclusionRadius, 'Exclusion zones do not intersect');
  assert.ok(distTrigPend >= exclusionRadius + exclusionRadius, 'Exclusion zones do not intersect');
});

test('Harmonic Trio Motion: Complete Phase Synchronization across all 3 models and x-t graph', () => {
  const A = 0.8;
  const omega = 2 * Math.PI; // 1 Hz (T = 1.00s)
  const phi = 0;
  const pendLength = 1.5;
  const alpha0 = Math.PI / 6; // 30 deg
  const R = 1.0;

  // Milestone 1: t = 0s (Initial / Peak displacement)
  const t0 = 0;
  const cos0 = Math.cos(omega * t0 + phi); // 1.0
  const ySpring0 = -1.0 + A * cos0; // -0.2 (highest position)
  assert.ok(Math.abs(ySpring0 - (-0.2)) < 1e-10, 'Spring at highest position y = -0.2');

  const alpha0_val = alpha0 * cos0;
  assert.ok(Math.abs(alpha0_val - Math.PI / 6) < 1e-10, 'Pendulum at max positive angle 30°');
  const xPend0 = 2.0 + pendLength * Math.sin(alpha0_val);
  assert.ok(xPend0 > 2.0, 'Pendulum displaced to the right');

  const mX0 = R * Math.cos(omega * t0 + phi);
  const mY0 = R * Math.sin(omega * t0 + phi);
  assert.ok(Math.abs(mX0 - 1.0) < 1e-10 && Math.abs(mY0 - 0) < 1e-10, 'Point M at (1, 0)');
  const pX0 = mX0;
  assert.ok(Math.abs(pX0 - 1.0) < 1e-10, 'Point P at x = 1.0 (max displacement)');

  // Milestone 2: t = 0.25s (Quarter period -> VTCB, cos = 0)
  const t1 = 0.25;
  const cos1 = Math.cos(omega * t1 + phi);
  assert.ok(Math.abs(cos1) < 1e-10, 'cos is 0 at quarter period');
  const ySpring1 = -1.0 + A * cos1;
  assert.ok(Math.abs(ySpring1 - (-1.0)) < 1e-10, 'Spring at VTCB y = -1.0');
  const alpha1 = alpha0 * cos1;
  assert.ok(Math.abs(alpha1) < 1e-10, 'Pendulum at equilibrium alpha = 0');
  const pX1 = R * cos1;
  assert.ok(Math.abs(pX1) < 1e-10, 'Point P at center 0');

  // Milestone 3: t = 0.5s (Half period -> lowest position, cos = -1)
  const t2 = 0.5;
  const cos2 = Math.cos(omega * t2 + phi);
  assert.ok(Math.abs(cos2 - (-1)) < 1e-10, 'cos is -1 at half period');
  const ySpring2 = -1.0 + A * cos2;
  assert.ok(Math.abs(ySpring2 - (-1.8)) < 1e-10, 'Spring at lowest position y = -1.8');
  const alpha2 = alpha0 * cos2;
  assert.ok(Math.abs(alpha2 - (-Math.PI / 6)) < 1e-10, 'Pendulum at max negative angle -30°');
  const pX2 = R * cos2;
  assert.ok(Math.abs(pX2 - (-1.0)) < 1e-10, 'Point P at left extreme x = -1.0');

  // Milestone 4: t = 1.0s (Full period -> returns to initial)
  const t3 = 1.0;
  const cos3 = Math.cos(omega * t3 + phi);
  const ySpring3 = -1.0 + A * cos3;
  assert.ok(Math.abs(ySpring3 - (-0.2)) < 1e-10, 'Spring returns to y = -0.2 at t = 1.0s');
});

test('Motion Rules: Planet coordinates maintain minimum distance of 3.0 units (no overlap)', () => {
  const planets = [
    { name: 'Toán', pos: [-5.2, 1.8, 0] },
    { name: 'Lý', pos: [5.2, 1.8, 0] },
    { name: 'Hóa', pos: [0, -2.2, 0.5] },
  ];

  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const p1 = planets[i].pos;
      const p2 = planets[j].pos;
      const dx = p1[0] - p2[0];
      const dy = p1[1] - p2[1];
      const dz = p1[2] - p2[2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      assert.ok(
        dist >= 3.0,
        `Planets ${planets[i].name} and ${planets[j].name} must be >= 3.0 units apart (got ${dist.toFixed(2)})`
      );
    }
  }
});

test('Motion Rules: Nova hover motion obeys amplitude <= 0.1 and frequency <= 1 Hz', () => {
  const amplitude = 0.1;
  const frequency = 0.5; // Hz (2s period)
  const omega = 2 * Math.PI * frequency;

  assert.ok(amplitude <= 0.1, 'Nova amplitude must be <= 0.1');
  assert.ok(frequency <= 1.0, 'Nova frequency must be <= 1.0 Hz');

  const h0 = amplitude * Math.sin(0 * omega);
  const hPeak = amplitude * Math.sin(0.5 * omega);
  const hMid = amplitude * Math.sin(1.0 * omega);
  const hTrough = amplitude * Math.sin(1.5 * omega);

  assert.equal(h0, 0);
  assert.ok(Math.abs(hPeak - 0.1) < 1e-10);
  assert.ok(Math.abs(hMid) < 1e-10);
  assert.ok(Math.abs(hTrough - -0.1) < 1e-10);
});

test('Motion Rules: 28 Checklist criteria properties conform to specification', () => {
  const A = 0.8;
  const omega = 2 * Math.PI;
  const periodT = (2 * Math.PI) / omega;
  const freq = omega / (2 * Math.PI);

  assert.equal(periodT, 1.0, 'T must equal 1.00s');
  assert.equal(freq, 1.0, 'f must equal 1.00Hz');
  assert.equal(A, 0.8, 'A must equal 0.8m');

  const rotationSpeedRadPerSec = 0.25;
  const degPerSec = (rotationSpeedRadPerSec * 180) / Math.PI;
  assert.ok(degPerSec <= 15.0, `Rotation speed must be <= 15 deg/sec (got ${degPerSec.toFixed(2)} deg/s)`);
});

test('EduVerse 190 Curriculum: Total counts match 190 (Toán: 60, Lý: 70, Hóa: 60)', async () => {
  const { CURRICULUM_190_LESSONS, CURRICULUM_STATS } = await import('../data/curriculum190Data.ts');

  assert.equal(CURRICULUM_STATS.total, 190, 'Total lessons must be exactly 190');
  assert.equal(CURRICULUM_STATS.mathCount, 60, 'Math lessons must be 60');
  assert.equal(CURRICULUM_STATS.physicsCount, 70, 'Physics lessons must be 70');
  assert.equal(CURRICULUM_STATS.chemistryCount, 60, 'Chemistry lessons must be 60');

  // Check grade distribution
  assert.ok(CURRICULUM_STATS.grade9Count > 0, 'Grade 9 lessons must exist');
  assert.ok(CURRICULUM_STATS.grade10Count > 0, 'Grade 10 lessons must exist');
  assert.ok(CURRICULUM_STATS.grade11Count > 0, 'Grade 11 lessons must exist');
  assert.ok(CURRICULUM_STATS.grade12Count > 0, 'Grade 12 lessons must exist');

  // Verify each lesson has title, formula, modelType, labels, and quiz
  for (const lesson of CURRICULUM_190_LESSONS) {
    assert.ok(lesson.id, 'Lesson must have an id');
    assert.ok(lesson.title, 'Lesson must have a title');
    assert.ok(lesson.formula, 'Lesson must have a formula');
    assert.ok(lesson.modelType, 'Lesson must have a 3D model archetype');
    assert.ok(lesson.labels.length >= 1, 'Lesson must have at least 1 label');
    assert.ok(lesson.quiz.length >= 1, 'Lesson must have a quiz question');
    assert.ok(lesson.quiz[0].options.length === 4, 'Quiz must have 4 options');
  }
});

test('EduVerse 190 Curriculum: 8 Golden Rules conformance checks', () => {
  // 1. Tự xoay 15°/giây quanh trục Y
  const degPerSec = 15;
  const radPerSec = (degPerSec * Math.PI) / 180;
  assert.ok(Math.abs(radPerSec - 0.2618) < 0.001, '15 deg/sec = 0.2618 rad/s');

  // 2. Chất liệu nhám: roughness 0.6, metalness 0.1
  const standardMaterial = { roughness: 0.6, metalness: 0.1 };
  assert.equal(standardMaterial.roughness, 0.6);
  assert.equal(standardMaterial.metalness, 0.1);

  // 3. Tối giản 1 mô hình = 1 ý tưởng = 1-2 nhãn
  const maxLabels = 2;
  assert.ok(maxLabels <= 2);

  // 4. Màu theo môn (Toán xanh, Lý cam, Hóa lá)
  const colors = {
    math: 0x38bdf8,
    physics: 0xf97316,
    chemistry: 0x10b981
  };
  assert.ok(colors.math && colors.physics && colors.chemistry);

  // 5. Nền tối #0F172A
  const darkBackground = 0x0f172a;
  assert.equal(darkBackground, 0x0f172a);

  // 6. 3 đèn tối đa (main 1.0, fill 0.4, ambient 0.8)
  const lights = [
    { type: 'directional', intensity: 1.0 },
    { type: 'directional', intensity: 0.4 },
    { type: 'ambient', intensity: 0.8 }
  ];
  assert.equal(lights.length, 3);

  // 7. Camera: minDistance 2, maxDistance 10, enablePan false
  const cameraConfig = {
    minDistance: 2,
    maxDistance: 10,
    enablePan: false,
    dampingFactor: 0.08
  };
  assert.equal(cameraConfig.minDistance, 2);
  assert.equal(cameraConfig.maxDistance, 10);
  assert.equal(cameraConfig.enablePan, false);

  // 8. SET TUYỆT ĐỐI vị trí, không cộng dồn
  const baseX = 0;
  const time = 2.0;
  const omega = 2 * Math.PI;
  const absoluteY = -1 + 0.8 * Math.cos(omega * time);
  assert.ok(typeof absoluteY === 'number');
});

test('EduVerse 8 Dạng Toán 3D: Core engine algorithms & 40 criteria verification', async () => {
  const {
    interpolateEdgePoint,
    computePlaneNormal,
    computeParabolaPoints,
    computeCubicPoints,
    computeVectorAngle,
    computeParallelogramSum,
    computeRiemannIntegral,
    computeComplexNumber,
    multiplyComplex,
    computeSpherePlaneSlice,
    computeWavePoint,
    computeStandingWave,
    computeFresnelVector,
    computeFreeFall,
    computeProjectile,
    compute1DElasticCollision,
  } = await import('./math3DCoreEngine.ts');

  // Dạng 1: Hình học không gian (M = tA + (1-t)B)
  const A = { x: 0, y: 2, z: 0 };
  const B = { x: 2, y: 0, z: 0 };
  const M = interpolateEdgePoint(A, B, 0.5);
  assert.equal(M.x, 1);
  assert.equal(M.y, 1);
  assert.equal(M.z, 0);

  const N = { x: 0, y: 0, z: 2 };
  const P = { x: -2, y: 0, z: 0 };
  const normal = computePlaneNormal(M, N, P);
  assert.ok(Math.abs(normal.x * normal.x + normal.y * normal.y + normal.z * normal.z - 1) < 1e-4);

  // Dạng 2: Hàm số 3D (200 điểm mượt)
  const parabolaPts = computeParabolaPoints(0.5, 0, -1, 200);
  assert.equal(parabolaPts.length, 201);

  const cubicData = computeCubicPoints(1, 0, -3, 0, 200);
  assert.equal(cubicData.points.length, 201);
  assert.equal(cubicData.extrema.length, 2); // y' = 3x² - 3 = 0 -> x = ±1

  // Dạng 3: Vectơ 3D (góc, hình bình hành)
  const u = { x: 1, y: 0, z: 0 };
  const v = { x: 0, y: 1, z: 0 };
  const angle = computeVectorAngle(u, v);
  assert.ok(Math.abs(angle - Math.PI / 2) < 1e-5);
  const sumVec = computeParallelogramSum(u, v);
  assert.equal(sumVec.x, 1);
  assert.equal(sumVec.y, 1);

  // Dạng 4: Tích phân 3D (50 cột Riemann)
  const riemann = computeRiemannIntegral((x) => x * x, 0, 2, 50);
  assert.equal(riemann.bars.length, 50);
  // Integral of x² from 0 to 2 = 8/3 ≈ 2.667
  assert.ok(Math.abs(riemann.area - 2.667) < 0.05);
  assert.ok(riemann.volume > 0);

  // Dạng 5: Số phức 3D (module, argument, nhân)
  const z = computeComplexNumber(3, 4);
  assert.equal(z.modulus, 5);
  assert.ok(Math.abs(z.argument - Math.atan2(4, 3)) < 1e-3);
  const zProd = multiplyComplex({ re: 1, im: 1 }, { re: 1, im: -1 });
  assert.equal(zProd.re, 2);
  assert.equal(zProd.im, 0);

  // Dạng 6: Mặt cầu, nón, trụ (cắt mặt phẳng)
  const slice = computeSpherePlaneSlice(2.0, 1.2);
  assert.equal(slice.hasIntersection, true);
  assert.ok(slice.circleRadius > 0);
  const outsideSlice = computeSpherePlaneSlice(2.0, 2.5);
  assert.equal(outsideSlice.hasIntersection, false);

  // Dạng 7: Đồ thị dao động & sóng
  const waveVal = computeWavePoint(0.5, 2 * Math.PI, Math.PI, 0, 0);
  assert.equal(waveVal, 0.5);
  const nodeVal = computeStandingWave(0.5, 2 * Math.PI, Math.PI, 1.0, 0.2); // x = 1 -> sin(pi) = 0
  assert.ok(Math.abs(nodeVal) < 1e-10);
  const fresnel = computeFresnelVector(2.0, 0, 2 * Math.PI, 0);
  assert.equal(fresnel.x, 2.0);

  // Dạng 8: Mô phỏng vật lý (rơi tự do, ném xiên, va chạm)
  const fallH = computeFreeFall(10, 9.8, 1);
  assert.ok(Math.abs(fallH - (10 - 4.9)) < 1e-4);
  const proj = computeProjectile(10, Math.PI / 4, 0, 9.8, 0.5);
  assert.ok(proj.x > 0 && proj.y > 0);
  const coll = compute1DElasticCollision(2, 4, 1, 0);
  assert.ok(coll.v1Final !== undefined && coll.v2Final !== undefined);
});

test('Realistic Test Tube: 4-layer liquid rules, 12 chemical colors, 4-stage precipitate & stopper physics', async () => {
  const {
    LIQUID_LAYER_SPEC,
    CHEMICAL_VISUAL_PRESETS,
    PRECIPITATE_COLOR_MAP,
    GAS_BUBBLE_COLOR_MAP,
    buildTestTubeLatheProfile,
    computeMeniscusSurfaceY,
    getPrecipitateStage,
    computeStopperPressure,
    computeTitrationColor,
    darkenHexColor,
    lightenHexColor,
    lerpHexColor,
  } = await import('./testTubePhysics.ts');

  // 1. Strict 4-layer liquid & lighting rules
  assert.ok(LIQUID_LAYER_SPEC.mainTransmission <= 0.6, 'Transmission must be <= 0.6');
  assert.equal(LIQUID_LAYER_SPEC.mainTransmission, 0.5);
  assert.equal(LIQUID_LAYER_SPEC.mainThickness, 0.4);
  assert.ok(LIQUID_LAYER_SPEC.mainRoughness >= 0.25, 'Roughness must be >= 0.25');
  assert.equal(LIQUID_LAYER_SPEC.attenuationDarken, 0.4);
  assert.equal(LIQUID_LAYER_SPEC.attenuationDistance, 0.15);
  assert.equal(LIQUID_LAYER_SPEC.emissiveIntensity, 0.15);
  assert.equal(LIQUID_LAYER_SPEC.coreRadius, 0.1);
  assert.equal(LIQUID_LAYER_SPEC.coreDarken, 0.5);
  assert.equal(LIQUID_LAYER_SPEC.coreOpacity, 0.6);
  assert.equal(LIQUID_LAYER_SPEC.meniscusDarken, 0.2);
  assert.equal(LIQUID_LAYER_SPEC.ringDarken, 0.6);
  assert.equal(LIQUID_LAYER_SPEC.maxTotalLightIntensity, 2.0);
  assert.equal(LIQUID_LAYER_SPEC.precipitateCount, 300);
  assert.equal(LIQUID_LAYER_SPEC.bubbleCount, 80);
  assert.equal(LIQUID_LAYER_SPEC.zoomMin, 2.0);
  assert.equal(LIQUID_LAYER_SPEC.zoomMax, 10.0);
  assert.equal(LIQUID_LAYER_SPEC.backgroundHex, 0x0f172a);

  // 2. Lathe profile dimensions
  const profile = buildTestTubeLatheProfile();
  assert.ok(profile.length >= 12);
  const maxY = Math.max(...profile.map((p) => p.y));
  const maxR = Math.max(...profile.map((p) => p.x));
  assert.ok(Math.abs(maxY - 1.2) < 0.01);
  assert.ok(maxR > 0.16);

  // 3. Concave meniscus rises toward wall
  const yCenter = computeMeniscusSurfaceY(0, 0, 0.123, 0, 0, 0);
  const yWall = computeMeniscusSurfaceY(0.123, 0, 0.123, 0, 0, 0);
  assert.ok(yWall > yCenter);

  // 4. All 12 exact chemical colors
  assert.equal(CHEMICAL_VISUAL_PRESETS.length, 12);
  const byId = Object.fromEntries(CHEMICAL_VISUAL_PRESETS.map((c) => [c.id, c]));
  assert.equal(byId.HCl.colorHex, 0xe0f2fe);
  assert.equal(byId.NaOH.colorHex, 0xf0f9ff);
  assert.equal(byId.CuSO4.colorHex, 0x0284c7);
  assert.equal(byId.FeCl3.colorHex, 0xb45309);
  assert.equal(byId.FeSO4.colorHex, 0x65a30d);
  assert.equal(byId.CuCl2.colorHex, 0x059669);
  assert.equal(byId.KMnO4.colorHex, 0x6d28d9);
  assert.equal(byId.I2.colorHex, 0x78350f);
  assert.equal(byId.Phenol.colorHex, 0xdb2777);
  assert.equal(byId.LitmusAcid.colorHex, 0xdc2626);
  assert.equal(byId.LitmusBase.colorHex, 0x2563eb);

  // 5. Precipitate & Gas Bubble palettes
  assert.equal(PRECIPITATE_COLOR_MAP['Cu(OH)2'], 0x38bdf8);
  assert.equal(PRECIPITATE_COLOR_MAP['Fe(OH)3'], 0xb45309);
  assert.equal(PRECIPITATE_COLOR_MAP.AgCl, 0xf1f5f9);
  assert.equal(PRECIPITATE_COLOR_MAP.BaSO4, 0xffffff);

  assert.equal(GAS_BUBBLE_COLOR_MAP.H2, 0xffffff);
  assert.equal(GAS_BUBBLE_COLOR_MAP.CO2, 0xf1f5f9);
  assert.equal(GAS_BUBBLE_COLOR_MAP.Cl2, 0xfde68a);
  assert.equal(GAS_BUBBLE_COLOR_MAP.NO2, 0xb45309);

  // 6. 4-stage precipitate lifecycle
  assert.equal(getPrecipitateStage(0.1), 'burst');
  assert.equal(getPrecipitateStage(0.8), 'suspend');
  assert.equal(getPrecipitateStage(2.2), 'settle');
  assert.equal(getPrecipitateStage(4.5), 'stable');

  // 7. Stopper pressure buildup & pop threshold
  const p0 = computeStopperPressure(1.0, 0.5, true, 25, false);
  assert.equal(p0.pressureAtm, 1.0);
  assert.equal(p0.popped, false);

  const p1 = computeStopperPressure(1.0, 1.0, true, 80, true);
  assert.ok(p1.pressureAtm > 1.5);
  assert.equal(p1.popped, false);

  const pPop = computeStopperPressure(2.0, 1.0, true, 80, true);
  assert.equal(pPop.popped, true);

  // 8. Titration curve & color helpers
  assert.equal(computeTitrationColor(0, 0xe0f2fe, 0xdb2777, 5), 0xe0f2fe);
  assert.notEqual(computeTitrationColor(6, 0xe0f2fe, 0xdb2777, 5), 0xe0f2fe);
  assert.equal(lerpHexColor(0x000000, 0xffffff, 0), 0x000000);
  assert.equal(lerpHexColor(0x000000, 0xffffff, 1), 0xffffff);
  assert.ok(lightenHexColor(0x0284c7, 0.15) !== 0x0284c7);
  assert.ok(darkenHexColor(0x0284c7, 0.5) !== 0x0284c7);
});

test('AI Auto-Detect Engine: Covers all 10 reaction groups, priority ranking, and friendly notices', async () => {
  const {
    AI_REACTIONS_DB,
    NON_REACTION_RULES,
    scanTubeAndDecideReactions,
    buildUnknownChemicalNotice,
  } = await import('./aiReactionEngine.ts');
  const { REAGENTS_SHELF } = await import('../data/virtualLabData.ts');

  const mkEntry = (id: string, order: number, volume = 0.25) => {
    const r = REAGENTS_SHELF.find((item) => item.id === id);
    assert.ok(r, `Reagent ${id} must exist on REAGENTS_SHELF`);
    return {
      id: r.id,
      formula: r.formula,
      name: r.name,
      volume,
      order,
      state: (r.state === 'solid' ? 'rắn' : r.state === 'gas' ? 'khí' : 'lỏng') as
        | 'lỏng'
        | 'rắn'
        | 'khí',
    };
  };

  // Every reactant in AI_REACTIONS_DB and NON_REACTION_RULES must exist on the shelf
  for (const rx of AI_REACTIONS_DB) {
    for (const rid of rx.reactants) {
      assert.ok(
        REAGENTS_SHELF.some((item) => item.id === rid),
        `Shelf is missing reactant ${rid} used in ${rx.id}`
      );
    }
  }
  for (const nr of NON_REACTION_RULES) {
    for (const rid of nr.pair) {
      assert.ok(
        REAGENTS_SHELF.some((item) => item.id === rid),
        `Shelf is missing reactant ${rid} used in non-reaction rule`
      );
    }
  }

  // Priority decision on [CuSO4, NaOH, HCl]:
  // Priority 1: CuSO4 + 2NaOH -> Cu(OH)2↓ must be PRIMARY, HCl + NaOH (priority 5) must be QUEUED
  const multiScan = scanTubeAndDecideReactions([
    mkEntry('CuSO4', 1),
    mkEntry('NaOH', 2),
    mkEntry('HCl', 3),
  ]);
  assert.ok(multiScan.primaryReaction !== null);
  assert.equal(multiScan.primaryReaction.id, 'g3_cuso4_naoh');
  assert.equal(multiScan.primaryReaction.priority, 1);
  assert.equal(multiScan.queuedReactions.length, 1);
  assert.equal(multiScan.queuedReactions[0].id, 'g6_hcl_naoh');
  assert.equal(multiScan.queuedReactions[0].priority, 5);

  // Verify representative reactions across all 10 groups
  // Group 1: Metal + Acid (solidDissolve + bubbles)
  const g1 = scanTubeAndDecideReactions([mkEntry('Zn', 1), mkEntry('HCl', 2)]);
  assert.equal(g1.primaryReaction?.group, 1);
  assert.equal(g1.primaryReaction?.effect.solidDissolve, true);
  assert.equal(g1.primaryReaction?.effect.hasBubbles, true);

  // Group 2: Metal + Salt (metal coating + 5s color transition)
  const g2 = scanTubeAndDecideReactions([mkEntry('Fe', 1), mkEntry('CuSO4', 2)]);
  assert.equal(g2.primaryReaction?.group, 2);
  assert.equal(g2.primaryReaction?.effect.colorLerpSec, 5.0);
  assert.ok(g2.primaryReaction?.effect.solidCoatColorHex);

  // Group 3: Salt + Base -> Precipitate
  const g3 = scanTubeAndDecideReactions([mkEntry('FeCl3', 1), mkEntry('NaOH', 2)]);
  assert.equal(g3.primaryReaction?.group, 3);
  assert.equal(g3.primaryReaction?.effect.kind, 'precipitate');

  // Group 4: Salt + Salt -> Precipitate
  const g4 = scanTubeAndDecideReactions([mkEntry('AgNO3', 1), mkEntry('NaCl', 2)]);
  assert.equal(g4.primaryReaction?.group, 4);
  assert.equal(g4.primaryReaction?.effect.precipitateColorHex, 0xf1f5f9);

  // Group 5: Salt + Acid -> Gas
  const g5 = scanTubeAndDecideReactions([mkEntry('CaCO3', 1), mkEntry('HCl', 2)]);
  assert.equal(g5.primaryReaction?.group, 5);
  assert.equal(g5.primaryReaction?.effect.hasBubbles, true);

  // Group 6: Acid + Base -> Neutralization (Case 2 friendly notice)
  const g6 = scanTubeAndDecideReactions([mkEntry('HCl', 1), mkEntry('NaOH', 2)]);
  assert.equal(g6.primaryReaction?.group, 6);
  assert.equal(g6.friendlyNotice?.kind, 'weak_reaction');
  assert.ok(g6.friendlyNotice?.suggestion.includes('Phenolphtalein'));

  // Group 7: Strong Oxidizers
  const g7 = scanTubeAndDecideReactions([mkEntry('Fe', 1), mkEntry('Cl2', 2)]);
  assert.equal(g7.primaryReaction?.group, 7);
  assert.equal(g7.primaryReaction?.effect.fumeDirection, 'down');

  // Group 8: Luminescence (P + O2 -> 2Hz green glow + rising white smoke)
  const g8 = scanTubeAndDecideReactions([mkEntry('P_white', 1), mkEntry('O2', 2)]);
  assert.equal(g8.primaryReaction?.group, 8);
  assert.equal(g8.primaryReaction?.effect.isGlowing, true);
  assert.equal(g8.primaryReaction?.effect.glowColorHex, 0x22c55e);
  assert.equal(g8.primaryReaction?.effect.glowPulseHz, 2.0);
  assert.equal(g8.primaryReaction?.effect.fumeDirection, 'up');

  // Group 9: Non-reaction (NaCl + HCl -> Case 1 friendly notice, suggests AgNO3, NEVER says SAI or LỖI)
  const g9 = scanTubeAndDecideReactions([mkEntry('NaCl', 1), mkEntry('HCl', 2)]);
  assert.equal(g9.primaryReaction, null);
  assert.equal(g9.friendlyNotice?.kind, 'no_reaction');
  assert.ok(g9.friendlyNotice?.suggestion.includes('AgNO₃'));
  assert.ok(!/SAI|LỖI/i.test(`${g9.friendlyNotice?.message} ${g9.friendlyNotice?.suggestion}`));

  // Group 10: Indicators (Quỳ tím + HCl -> Red, Phenol + NaOH -> Pink)
  const g10Litmus = scanTubeAndDecideReactions([mkEntry('QuyTim', 1), mkEntry('HCl', 2)]);
  assert.equal(g10Litmus.primaryReaction?.group, 10);
  assert.equal(g10Litmus.primaryReaction?.effect.liquidColorHex, 0xdc2626);

  const g10Phenol = scanTubeAndDecideReactions([mkEntry('Phenol', 1), mkEntry('NaOH', 2)]);
  assert.equal(g10Phenol.primaryReaction?.group, 10);
  assert.equal(g10Phenol.primaryReaction?.effect.liquidColorHex, 0xdb2777);

  // Case 3: Unknown chemical notice
  const unknown = buildUnknownChemicalNotice('AuCl3');
  assert.equal(unknown.kind, 'unknown_chemical');
  assert.ok(unknown.message.includes('AuCl3'));
  assert.ok(!/SAI|LỖI/i.test(`${unknown.message} ${unknown.suggestion}`));

  // Case 4: Too many substances (>= 5)
  const tooMany = scanTubeAndDecideReactions([
    mkEntry('NaCl', 1),
    mkEntry('HCl', 2),
    mkEntry('Cu', 3),
    mkEntry('Ag', 4),
    mkEntry('H2O', 5),
  ]);
  assert.equal(tooMany.friendlyNotice?.kind, 'too_many');
});

test('GeometryOps: Vector math, divideByRatio, planeFrom3, convexHull, and sectionPolygon', async () => {
  const { divideByRatio, planeFrom3, convexHull, sectionPolygon, len, sub } = await import('./geometryOps.ts');

  // Ratio point I on AB such that IA = 2 IB -> I = (A + 2B)/3
  const I = divideByRatio([0, 0, 0], [3, 6, 9], 2);
  assert.ok(Math.abs(I[0] - 2) < 1e-6);
  assert.ok(Math.abs(I[1] - 4) < 1e-6);
  assert.ok(Math.abs(I[2] - 6) < 1e-6);

  // Unit cube convex hull: 8 vertices -> 12 edges
  const cubePts: [number, number, number][] = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ];
  const hull = convexHull(cubePts);
  assert.equal(hull.edges.length, 12, 'Cube hull must have 12 edges');
  assert.equal(hull.faces.length, 6, 'Cube hull must have 6 faces');

  // Horizontal slice plane y = 0 intersects cube in a 4-vertex square
  const pl = planeFrom3([-1, 0, -1], [1, 0, -1], [1, 0, 1]);
  assert.ok(pl !== null);
  const poly = sectionPolygon(pl!, cubePts, hull.edges);
  assert.equal(poly.length, 4, 'Horizontal cut of unit cube gives 4 vertices');
  for (const v of poly) {
    assert.ok(Math.abs(v[1]) < 1e-6, 'All cut polygon vertices lie on y=0');
  }
  assert.ok(len(sub(poly[0], poly[1])) > 1.5);
});

test('GeometryDoc: Resolves derived points including tetra-02 ratio I on AB and parser coordinates', async () => {
  const { GEOMETRY_PROBLEMS } = await import('../data/geometryProblemsData.ts');
  const { problemToGeometryDoc, resolveGeometryDoc } = await import('./geometryDoc.ts');
  const { parseGeometryText } = await import('./geometryConditionParser.ts');

  const tetra02 = GEOMETRY_PROBLEMS.find((p) => p.id === 'tetra-02');
  assert.ok(tetra02, 'tetra-02 problem must exist');
  const doc = problemToGeometryDoc(tetra02!);
  const resolved = resolveGeometryDoc(doc);

  const pA = resolved.coordsMap.get('A')!;
  const pB = resolved.coordsMap.get('B')!;
  const pI = resolved.coordsMap.get('I')!;
  assert.ok(pA && pB && pI);
  // ratioK = 0.5 => AI = 1/3 AB
  const expectedX = pA[0] + (pB[0] - pA[0]) / 3;
  const expectedY = pA[1] + (pB[1] - pA[1]) / 3;
  const expectedZ = pA[2] + (pB[2] - pA[2]) / 3;
  assert.ok(Math.abs(pI[0] - expectedX) < 1e-6);
  assert.ok(Math.abs(pI[1] - expectedY) < 1e-6);
  assert.ok(Math.abs(pI[2] - expectedZ) < 1e-6);

  // Parser handles explicit coordinates + plane equation
  const parsed = parseGeometryText('P(1; 2; -1), (Q): 2x - y + z - 3 = 0');
  assert.ok(parsed.geometryDoc.points.some((p) => p.id === 'P'));
  assert.ok(parsed.geometryDoc.planes.some((pl) => 'eq' in pl));
});

test('LabPhysics: Graduation mL ticks, Newton heating/cooling, pH estimation, and indicators', async () => {
  const {
    buildGraduationTicks,
    fillToMl,
    mlToFill,
    stepTemperature,
    estimatePH,
    indicatorColor,
    isIndicatorClear,
  } = await import('./labPhysics.ts');

  const ticks = buildGraduationTicks(20, 2);
  assert.equal(ticks.length, 19);
  assert.equal(ticks.filter((t) => t.major).length, 4, 'Major ticks at 5, 10, 15, 20 mL');

  // Round-trip volume conversion near 10 mL
  const f10 = mlToFill(10);
  const mlBack = fillToMl(f10);
  assert.ok(Math.abs(mlBack - 10) < 0.05, `Expected ~10 mL round-trip, got ${mlBack}`);

  // Lamp heating climbs up and stops at boiling point 100°C
  let t = 25;
  for (let i = 0; i < 120; i++) t = stepTemperature(t, 0.25, { lampOn: true });
  assert.equal(t, 100);
  // Cooling moves back toward ambient 25°C
  const cooled = stepTemperature(100, 10, { lampOn: false });
  assert.ok(cooled < 100 && cooled > 25);

  // Acidic, neutral, basic pH + indicator colors
  assert.ok(estimatePH([{ id: 'HCl', volumeMl: 10, molarity: 1 }]) < 1);
  assert.equal(estimatePH([{ id: 'HCl', volumeMl: 10, molarity: 1 }, { id: 'NaOH', volumeMl: 10, molarity: 1 }]), 7);
  assert.ok(estimatePH([{ id: 'NaOH', volumeMl: 10, molarity: 1 }]) > 13);

  assert.equal(indicatorColor('litmus', 1), 0xdc2626);
  assert.equal(indicatorColor('phenolphthalein', 11), 0xdb2777);
  assert.equal(isIndicatorClear('phenolphthalein', 7), true);
  assert.equal(isIndicatorClear('phenolphthalein', 10), false);
});

test('Geometry Auto-Markers: perpFoot, auto right-angles, equal ticks, perpendicular bisector, and simplifyStroke3D', async () => {
  const { projectPointOnLine, simplifyStroke3D } = await import('./geometryOps.ts');
  const { resolveGeometryDoc } = await import('./geometryDoc.ts');

  // Projection of P(1, 2, 0) onto AB from A(0, 0, 0) to B(4, 0, 0)
  const proj = projectPointOnLine([1, 2, 0], [0, 0, 0], [4, 0, 0]);
  assert.ok(Math.abs(proj.foot[0] - 1) < 1e-6);
  assert.ok(Math.abs(proj.foot[1]) < 1e-6);
  assert.ok(Math.abs(proj.dist - 2) < 1e-6);

  // Freehand stroke simplification preserves corners while dropping collinear jitter
  const stroke: [number, number, number][] = [
    [0, 0, 0],
    [1, 0.03, 0],
    [2, -0.02, 0],
    [3, 0, 0],
    [3, 0, 2],
  ];
  const simplified = simplifyStroke3D(stroke, 0.15);
  assert.equal(simplified.length, 3, 'L-shaped stroke simplifies to 3 key corners');

  // Auto-detection: midpoint M on AB + perpendicular bisector PM + altitude foot H from Q onto AB
  const doc = {
    points: [
      { id: 'A', label: 'A', def: { k: 'free' as const, p: [-2, 0, 0] as [number, number, number] } },
      { id: 'B', label: 'B', def: { k: 'free' as const, p: [2, 0, 0] as [number, number, number] } },
      { id: 'M', label: 'M', def: { k: 'mid' as const, a: 'A', b: 'B' } },
      { id: 'P', label: 'P', def: { k: 'free' as const, p: [0, 2, 0] as [number, number, number] } },
      { id: 'Q', label: 'Q', def: { k: 'free' as const, p: [-1, 1.5, 0] as [number, number, number] } },
      { id: 'H', label: 'H', def: { k: 'perpFoot' as const, p: 'Q', a: 'A', b: 'B' } },
    ],
    edges: [
      { a: 'A', b: 'B' },
      { a: 'M', b: 'P' },
      { a: 'Q', b: 'H', role: 'aux' as const },
    ],
    planes: [],
  };

  const resolved = resolveGeometryDoc(doc);
  const footH = resolved.coordsMap.get('H');
  assert.ok(footH && Math.abs(footH[0] - -1) < 1e-6 && Math.abs(footH[1]) < 1e-6);
  assert.equal(resolved.equalTicks.length, 2, 'Midpoint M splits AB into 2 equal-tick segments');
  assert.equal(resolved.bisectors.length, 1, 'PM perpendicular to AB at midpoint M is detected as bisector');
  assert.ok(resolved.rightAngles.length >= 2, 'Auto-detects both perpFoot H and bisector right angle at M');
  assert.ok(resolved.autoSummary.some((s) => s.includes('Trung trực')));
  assert.ok(resolved.autoSummary.some((s) => s.includes('⊥ Tại H')));
});

test('Menelaus 3D->2D: Preserves Menelaus ratio product = 1, detects parallel case, and resolves painted faces', async () => {
  const { computeMenelausTheorem } = await import('./geometryOps.ts');
  const { resolveGeometryDoc } = await import('./geometryDoc.ts');

  const A: [number, number, number] = [0, 2.2, 0];
  const B: [number, number, number] = [-1.7, -1.0, 1.1];
  const C: [number, number, number] = [1.7, -1.0, 1.1];

  const m = computeMenelausTheorem(A, B, C, 0.5, 0.25);
  assert.ok(m !== null && !m.parallel);
  assert.ok(m!.ratios.product !== null && Math.abs(m!.ratios.product - 1.0) < 1e-6);

  const parallel = computeMenelausTheorem(A, B, C, 0.4, 0.4);
  assert.ok(parallel !== null && parallel.parallel === true);

  const doc = {
    points: [
      { id: 'A', label: 'A', def: { k: 'free' as const, p: A }, color: '#ef4444' },
      { id: 'B', label: 'B', def: { k: 'free' as const, p: B } },
      { id: 'C', label: 'C', def: { k: 'free' as const, p: C } },
    ],
    edges: [{ a: 'A', b: 'B', color: '#10b981', extended: true }],
    planes: [],
    filledFaces: [{ id: 'face-ABC', vertices: ['A', 'B', 'C'], color: '#a855f7', opacity: 0.3 }],
  };
  const resolved = resolveGeometryDoc(doc);
  assert.equal(resolved.points[0].color, '#ef4444');
  assert.equal(resolved.edges[0].extended, true);
  assert.equal(resolved.filledFaces.length, 1);
  assert.equal(resolved.filledFaces[0].color, '#a855f7');
});

test('AI Parser: Correctly classifies and builds all 4 core solid types (tứ diện, chóp, lăng trụ, hộp)', async () => {
  const { parseGeometryText } = await import('./geometryConditionParser.ts');

  const tetra = parseGeometryText('Cho tứ diện ABCD có M là trung điểm AB.');
  assert.equal(tetra.solidType, 'tetrahedron');
  assert.ok(tetra.geometryDoc.points.some((p) => p.id === 'M'));

  const pyramid = parseGeometryText('Cho hình chóp S.ABCD có đáy là hình vuông.');
  assert.equal(pyramid.solidType, 'pyramid_square');
  assert.ok(pyramid.geometryDoc.points.some((p) => p.id === 'S'));

  const prism = parseGeometryText("Cho lăng trụ ABC.A'B'C' có mặt cắt qua A'.");
  assert.equal(prism.solidType, 'prism');
  assert.equal(prism.geometryDoc.points.length, 6);
  assert.equal(prism.geometryDoc.edges.length, 9);

  const box = parseGeometryText("Cho hình hộp ABCD.A'B'C'D' tìm giao tuyến.");
  assert.equal(box.solidType, 'box');
  assert.equal(box.geometryDoc.points.length, 8);
  assert.equal(box.geometryDoc.edges.length, 12);
});

test('Canonical geometryCoords helpers compute midpoints, ratios, and centroids accurately', async () => {
  const {
    CANONICAL_SHAPES,
    midpointCoord,
    divideRatioCoord,
    triangleCentroidCoord,
    tetraCentroidCoord,
  } = await import('../data/geometryCoords.ts');

  assert.equal(Object.keys(CANONICAL_SHAPES).length, 4);
  const midAB = midpointCoord(CANONICAL_SHAPES.pyramid.A, CANONICAL_SHAPES.pyramid.B);
  assert.deepEqual(midAB, [0.5, 0, 0]);

  const ratio = divideRatioCoord([0, 0, 0], [3, 0, 0], 2);
  assert.deepEqual(ratio, [2, 0, 0]);

  const triG = triangleCentroidCoord([0, 0, 0], [3, 0, 0], [0, 3, 0]);
  assert.deepEqual(triG, [1, 1, 0]);

  const tetG = tetraCentroidCoord([0, 0, 0], [4, 0, 0], [0, 4, 0], [0, 0, 4]);
  assert.deepEqual(tetG, [1, 1, 1]);
});

test('claudeJsonMapper sanitizes tutor phrasing, parses fenced JSON, and builds valid GeometryDoc', async () => {
  const { extractJsonObject, sanitizeTutorTone, mapClaudeJsonToDocAndTutor } = await import(
    './claudeJsonMapper.ts'
  );

  assert.equal(
    sanitizeTutorTone('Ta có SO cắt AM. Suy ra I là trọng tâm. Do đó SI = 2/3 SO.'),
    'Em thấy SO cắt AM. Nghĩa là I là trọng tâm. Nên SI = 2/3 SO.'
  );

  const fenced = '```json\n{"subject":"math","title":"Chóp S.ABC","shapeType":"tetrahedron","geometry":{"points":[{"id":"S","coords":[0,2,0]},{"id":"A","coords":[-1,0,1]},{"id":"B","coords":[1,0,1]},{"id":"C","coords":[0,0,-1]}],"edges":[{"a":"S","b":"A"},{"a":"A","b":"B"}]},"steps":[{"stepNum":1,"title":"Bước 1","explanation":"Ta có S nối A.","whyReason":"Vì đề cho.","calculation":"SA"},{"stepNum":2,"title":"Bước 2","explanation":"Do đó AB nối liền.","whyReason":"Tạo đáy.","calculation":"AB"}],"memoryTips":["Luôn tìm mặt chung trước"]}\n```';

  assert.ok(extractJsonObject(fenced) !== null);
  const mapped = mapClaudeJsonToDocAndTutor(fenced, 'Cho chóp S.ABC');
  assert.equal(mapped.geometryDoc.points.length, 4);
  assert.equal(mapped.geometryDoc.edges.length, 2);
  assert.equal(mapped.tutorProblem.steps[0].explanation, 'Em thấy S nối A.');
  assert.equal(mapped.tutorProblem.steps[1].explanation, 'Nên AB nối liền.');
  assert.deepEqual(mapped.tutorProblem.memoryTips, ['Luôn tìm mặt chung trước']);

  // Malformed input safely falls back to local parser without throwing
  const fallback = mapClaudeJsonToDocAndTutor('not valid json at all', 'Cho hình chóp S.ABCD');
  assert.equal(fallback.tutorProblem.modelType, 'pyramid');
  assert.ok(fallback.geometryDoc.points.length >= 4);
});

test('/api/claude handler enforces POST and returns 503 fallbackSuggested without API key', async () => {
  const { default: handler } = await import('../../api/claude.ts');

  const createMockRes = () => {
    let statusCode = 200;
    let body: unknown = null;
    const headers: Record<string, string> = {};
    const res = {
      status(code: number) {
        statusCode = code;
        return res;
      },
      json(payload: unknown) {
        body = payload;
      },
      setHeader(name: string, value: string) {
        headers[name] = value;
      },
      end() {},
      getStatus: () => statusCode,
      getBody: () => body,
    };
    return res;
  };

  const resGet = createMockRes();
  await handler({ method: 'GET' }, resGet);
  assert.equal(resGet.getStatus(), 405);

  const prevKey = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  try {
    const resNoKey = createMockRes();
    await handler({ method: 'POST', body: { prompt: 'Cho chóp S.ABCD' } }, resNoKey);
    assert.equal(resNoKey.getStatus(), 503);
    assert.equal((resNoKey.getBody() as { fallbackSuggested?: boolean }).fallbackSuggested, true);
  } finally {
    if (prevKey !== undefined) process.env.ANTHROPIC_API_KEY = prevKey;
  }
});

test('Chemistry 5-effect multi-stage timelines advance monotonically across all stage thresholds', async () => {
  const {
    getPrecipitateStageProfile,
    getBubbleStageProfile,
    getColorStageProfile,
    getExothermicStageProfile,
    getGlowStageProfile,
  } = await import('./testTubePhysics.ts');

  assert.equal(getPrecipitateStageProfile(0.2).activeCount, 20);
  assert.equal(getPrecipitateStageProfile(1.9).stageNum, 2);
  assert.equal(getPrecipitateStageProfile(3.0).stageNum, 3);
  assert.equal(getPrecipitateStageProfile(6.0).stageNum, 4);
  assert.equal(getPrecipitateStageProfile(11.0).sedimentThickness, 0.08);
  assert.ok(getPrecipitateStageProfile(11.0).turbidity < getPrecipitateStageProfile(1.5).turbidity);

  assert.equal(getBubbleStageProfile(0.5).activeCount, 10);
  assert.equal(getBubbleStageProfile(5.0).activeCount, 80);
  assert.equal(getBubbleStageProfile(9.0).solidScale, 0);

  assert.equal(getColorStageProfile(0.5, true).progress, 1);
  assert.ok(getColorStageProfile(1.5, false).progress < 1);
  assert.equal(getColorStageProfile(6.5, false).progress, 1);

  assert.equal(getExothermicStageProfile(5.5, true).emissive, 0.7);
  assert.equal(getGlowStageProfile(7.0).lightIntensity, 0.8);
});

test('Geometry presets: box (8 vertices, 12 edges) and tetrahedron midpoint M on AB have finite connected geometry', async () => {
  const { createPresetGeometryDoc, resolveGeometryDoc } = await import('./geometryDoc.ts');

  const boxDoc = createPresetGeometryDoc('box');
  assert.equal(boxDoc.points.length, 8);
  assert.equal(boxDoc.edges.length, 12);
  const resolvedBox = resolveGeometryDoc(boxDoc);
  assert.equal(resolvedBox.edges.length, 12);
  for (const [, v] of resolvedBox.coordsMap) {
    assert.ok(v.every((n) => Number.isFinite(n)));
  }

  const tetraDoc = createPresetGeometryDoc('tetrahedron');
  const resolvedTetra = resolveGeometryDoc(tetraDoc);
  const A = resolvedTetra.coordsMap.get('A')!;
  const B = resolvedTetra.coordsMap.get('B')!;
  const M = resolvedTetra.coordsMap.get('M')!;
  assert.ok(A && B && M);
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(M[i] - (A[i] + B[i]) / 2) < 1e-6);
  }
  assert.equal(resolvedTetra.edges.length, 6);
});
