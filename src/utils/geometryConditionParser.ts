/**
 * AI Geometry Condition Parser for Vietnamese SGK Geometry Problems
 * Parses 15 condition types, detects missing info, surfaces ambiguities,
 * generates confirmation "Tôi hiểu rằng...", and produces 3D visualization objects.
 */

import { resolveGeometryDoc } from './geometryDoc.ts';
import type { DocEdge, DocPlane, DocPoint, DocRightAngle, GeometryDoc } from './geometryDoc.ts';
import type { V3 } from './geometryOps.ts';

export interface ParsedConditionItem {
  id: number;
  type: string;
  category: 'points' | 'lines_planes' | 'relations' | 'solid_base' | 'metrics';
  rawText: string;
  formula: string;
  detectedRelation: string;
  confidence: number;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  reason: string;
  options: string[];
}

export interface ComputedPoint3D {
  name: string;
  coords: [number, number, number];
  role: string;
  formula?: string;
}

export interface ComputedEdge3D {
  from: string;
  to: string;
  dashed?: boolean;
}

export interface ParseResult {
  solidType: 'tetrahedron' | 'pyramid_parallelogram' | 'pyramid_trapezoid' | 'pyramid_square' | 'prism' | 'box' | 'curved' | 'general';
  solidTypeNameVi: string;
  detectedEntities: {
    vertices: string[];
    specialPoints: string[];
    lines: string[];
    planes: string[];
  };
  conditions: ParsedConditionItem[];
  understandingSummary: string[]; // "Tôi hiểu rằng..." statements
  missingInfoQuestions: ClarificationQuestion[]; // "Thiếu thông tin -> Hỏi lại"
  ambiguities: ClarificationQuestion[]; // "Nhiều cách hiểu -> Đưa lựa chọn"
  canGenerate3D: boolean;
  geometryDoc: GeometryDoc;
  computed3DGeometry?: {
    points: { name: string; coords: [number, number, number]; role: string; formula?: string }[];
    edges: { from: string; to: string; dashed?: boolean }[];
    intersectionPlanes?: string[][];
    glowingLines?: [number, number, number][][];
  };
  recommendedSteps: string[];
}

function parseVietnameseNumber(s: string): number {
  return parseFloat(s.replace(',', '.'));
}

export function parseGeometryText(
  text: string,
  clarifications: Record<string, string> = {}
): ParseResult {
  const normalized = text.toLowerCase().trim();
  const conditions: ParsedConditionItem[] = [];
  const understanding: string[] = [];
  const missingQuestions: ClarificationQuestion[] = [];
  const ambiguities: ClarificationQuestion[] = [];

  let solidType: ParseResult['solidType'] = 'general';
  let solidTypeNameVi = 'Hình đa diện không gian';

  // 1. Nhận diện 4 loại hình khối cơ sở (Tứ diện, Chóp, Lăng trụ, Hộp)
  if (normalized.includes('hình hộp') || normalized.includes('hộp chữ nhật') || normalized.includes('lập phương')) {
    solidType = 'box';
    solidTypeNameVi = 'Hình hộp ABCD.A\'B\'C\'D\'';
    understanding.push('Hình học cơ sở là khối hộp (8 đỉnh, 12 cạnh, 6 mặt hình bình hành/chữ nhật).');
  } else if (normalized.includes('lăng trụ')) {
    solidType = 'prism';
    solidTypeNameVi = 'Hình lăng trụ ABC.A\'B\'C\'';
    understanding.push('Hình học cơ sở là khối lăng trụ tam giác có các cạnh bên song song và 2 đáy bằng nhau.');
  } else if (normalized.includes('hình chóp') || normalized.includes('s.abcd') || normalized.includes('s.abc')) {
    if (normalized.includes('hình bình hành') || normalized.includes('bình hành')) {
      solidType = 'pyramid_parallelogram';
      solidTypeNameVi = 'Hình chóp S.ABCD đáy hình bình hành';
      understanding.push('Hình chóp S.ABCD có đỉnh S và đáy ABCD là hình bình hành (AB // CD, AD // BC).');
    } else if (normalized.includes('hình thang') || normalized.includes('thang')) {
      solidType = 'pyramid_trapezoid';
      solidTypeNameVi = 'Hình chóp S.ABCD đáy hình thang';
      understanding.push('Hình chóp S.ABCD có đáy ABCD là hình thang (hai đáy song song với nhau).');
    } else if (normalized.includes('hình vuông') || normalized.includes('chữ nhật')) {
      solidType = 'pyramid_square';
      solidTypeNameVi = 'Hình chóp S.ABCD đáy hình vuông / chữ nhật';
      understanding.push('Hình chóp S.ABCD có đáy là hình vuông hoặc chữ nhật (các góc đáy vuông).');
    } else {
      solidType = 'pyramid_parallelogram';
      solidTypeNameVi = 'Hình chóp S.ABCD';
      understanding.push('Hình chóp S.ABCD với đỉnh S và đáy tứ giác ABCD.');
    }
  } else if (normalized.includes('tứ diện')) {
    solidType = 'tetrahedron';
    solidTypeNameVi = 'Tứ diện ABCD';
    understanding.push('Hình học cơ sở là tứ diện ABCD gồm 4 đỉnh, 6 cạnh và 4 mặt tam giác.');
  } else if (normalized.includes('mặt cầu') || normalized.includes('mặt nón') || normalized.includes('mặt trụ')) {
    solidType = 'curved';
    solidTypeNameVi = 'Mặt cong không gian (Cầu / Nón / Trụ)';
    understanding.push('Bài toán giao tuyến liên quan đến mặt tròn xoay (Cầu / Nón / Trụ).');
  }

  // 2. PARSE 15 DẠNG ĐIỀU KIỆN
  let conditionCount = 0;

  // Dạng 1: Trung điểm M = (A + B) / 2
  const midpointRegex = /trung điểm\s*(?:của)?\s*(?:cạnh|đoạn)?\s*([a-zA-Z]{2})/gi;
  let match: RegExpExecArray | null;
  while ((match = midpointRegex.exec(text)) !== null) {
    conditionCount++;
    const segment = match[1].toUpperCase();
    const p1 = segment[0];
    const p2 = segment[1];
    conditions.push({
      id: conditionCount,
      type: '1. Trung điểm',
      category: 'points',
      rawText: match[0],
      formula: `M = (${p1} + ${p2}) / 2`,
      detectedRelation: `Điểm chia đoạn ${p1}${p2} thành 2 phần bằng nhau`,
      confidence: 0.98,
    });
    understanding.push(`Có trung điểm của cạnh ${p1}${p2}, tọa độ bằng trung bình cộng tọa độ ${p1} và ${p2}.`);
  }

  // Dạng 2 & 3: Trọng tâm tam giác / tứ diện
  if (normalized.includes('trọng tâm tam giác') || normalized.includes('trọng tâm')) {
    conditionCount++;
    const isTetraCentroid = normalized.includes('trọng tâm tứ diện');
    conditions.push({
      id: conditionCount,
      type: isTetraCentroid ? '3. Trọng tâm tứ diện' : '2. Trọng tâm tam giác',
      category: 'points',
      rawText: isTetraCentroid ? 'trọng tâm tứ diện' : 'trọng tâm tam giác',
      formula: isTetraCentroid ? 'G = (A + B + C + D) / 4' : 'G = (A + B + C) / 3',
      detectedRelation: isTetraCentroid ? 'Giao điểm của các đoạn nối đỉnh với trọng tâm mặt đối diện' : 'Giao điểm 3 đường trung tuyến, chia tỉ lệ 2/3',
      confidence: 0.95,
    });
    understanding.push(isTetraCentroid ? 'Trọng tâm tứ diện G: G = (A+B+C+D)/4' : 'Trọng tâm tam giác G: nằm trên trung tuyến, cách đỉnh 2/3 độ dài.');
  }

  // Dạng 4 & 5: Chia tỉ lệ / Thuộc cạnh
  if (normalized.includes('chia') || normalized.includes('sao cho') || normalized.includes('= 2') || normalized.includes('= 3')) {
    conditionCount++;
    conditions.push({
      id: conditionCount,
      type: '4. Chia tỉ lệ / Thuộc cạnh',
      category: 'points',
      rawText: 'Tỉ số phân đoạn điểm trên cạnh',
      formula: 'M = (A + k·B) / (1 + k) hoặc M = t·A + (1-t)·B',
      detectedRelation: 'Điểm M nằm trên đoạn thẳng theo tỉ số k',
      confidence: 0.88,
    });
    understanding.push('Điểm nằm trên cạnh được tham số hóa theo tỉ số đoạn thẳng.');
  }

  // Dạng 9: Song song (3 loại: đường // đường, đường // mp, mp // mp)
  if (normalized.includes('song song') || normalized.includes('//')) {
    conditionCount++;
    conditions.push({
      id: conditionCount,
      type: '9. Quan hệ song song',
      category: 'relations',
      rawText: 'Quan hệ song song',
      formula: 'd₁ // d₂ hoặc d // (P) hoặc (P) // (Q)',
      detectedRelation: 'Giao tuyến cùng phương với các đường thẳng/mặt phẳng song song',
      confidence: 0.96,
    });
    understanding.push('Áp dụng tính chất giao tuyến song song: Nếu hai mặt phẳng chứa hai đường song song thì giao tuyến (nếu có) sẽ song song với chúng.');
  }

  // Dạng 10: Vuông góc (3 loại: đường ⊥ đường, đường ⊥ mp, mp ⊥ mp)
  if (normalized.includes('vuông góc') || normalized.includes('⊥')) {
    conditionCount++;
    conditions.push({
      id: conditionCount,
      type: '10. Quan hệ vuông góc',
      category: 'relations',
      rawText: 'Quan hệ vuông góc',
      formula: 'd ⊥ (P) <=> d ⊥ mọi a ⊂ (P)',
      detectedRelation: 'Vectơ chỉ phương vuông góc với vectơ pháp tuyến',
      confidence: 0.95,
    });
    understanding.push('Có điều kiện vuông góc: Giúp xác định đường cao hình chóp hoặc hình chiếu vuông góc.');
  }

  // Dạng 11: Đáy đặc biệt
  if (normalized.includes('đều') || normalized.includes('thoi') || normalized.includes('vuông')) {
    conditionCount++;
    conditions.push({
      id: conditionCount,
      type: '11. Đáy đặc biệt',
      category: 'solid_base',
      rawText: 'Hình dạng đặc biệt của đáy',
      formula: 'Tính chất đối xứng & góc đặc biệt',
      detectedRelation: 'Các cạnh bằng nhau hoặc các góc 90°',
      confidence: 0.92,
    });
  }

  // Dạng 12: Cạnh bên vuông góc đáy / bằng nhau
  if (normalized.includes('sa vuông góc') || normalized.includes('sa ⊥ đáy') || normalized.includes('cạnh bên vuông góc')) {
    conditionCount++;
    conditions.push({
      id: conditionCount,
      type: '12. Cạnh bên ⊥ đáy',
      category: 'relations',
      rawText: 'Cạnh bên vuông góc đáy',
      formula: 'SA ⊥ (ABCD)',
      detectedRelation: 'SA chính là đường cao của hình chóp, đỉnh S chiếu thẳng đứng xuống A',
      confidence: 0.99,
    });
    understanding.push('Cạnh bên SA vuông góc với đáy (ABCD), nghĩa là chân đường cao hạ từ đỉnh S trùng với điểm A.');
  }

  // Dạng 13 & 14: Góc & Khoảng cách
  if (normalized.includes('góc') || normalized.includes('khoảng cách')) {
    conditionCount++;
    conditions.push({
      id: conditionCount,
      type: normalized.includes('khoảng cách') ? '14. Khoảng cách' : '13. Góc trong không gian',
      category: 'metrics',
      rawText: 'Đại lượng khoảng cách hoặc góc',
      formula: 'd(M, (P)) = |ax₀ + by₀ + cz₀ + d| / √(a² + b² + c²)',
      detectedRelation: 'Độ lớn định lượng hình học',
      confidence: 0.90,
    });
  }

  // Dạng 15: Mặt cầu ngoại / nội tiếp
  if (normalized.includes('mặt cầu ngoại tiếp') || normalized.includes('bán kính mặt cầu')) {
    conditionCount++;
    conditions.push({
      id: conditionCount,
      type: '15. Mặt cầu ngoại / nội tiếp',
      category: 'metrics',
      rawText: 'Mặt cầu ngoại tiếp',
      formula: 'R² = R_đáy² + (h/2)²',
      detectedRelation: 'Tâm mặt cầu cách đều các đỉnh của khối đa diện',
      confidence: 0.93,
    });
  }

  // NGUYÊN TẮC: KIỂM TRA THIẾU THÔNG TIN -> HỎI LẠI
  if (solidType === 'pyramid_trapezoid' && !normalized.includes('đáy lớn') && !normalized.includes('tỉ lệ')) {
    missingQuestions.push({
      id: 'q-trapezoid-ratio',
      question: 'Đáy hình thang ABCD có tỉ lệ giữa 2 cạnh đáy (AB và CD) là bao nhiêu?',
      reason: 'Cần tỉ lệ để xác định giao điểm kéo dài của hai cạnh bên AD và BC trên mặt phẳng 3D.',
      options: ['Đáy lớn AB = 2CD (Chuẩn phổ biến)', 'Đáy lớn CD = 2AB', 'Hai đáy bất kỳ (không song song cắt nhau)']
    });
  }

  if (solidType.startsWith('pyramid') && !normalized.includes('đường cao') && !normalized.includes('vuông góc') && !normalized.includes('đều')) {
    ambiguities.push({
      id: 'q-height-type',
      question: 'Bạn muốn mô phỏng hình chóp theo dạng đường cao nào?',
      reason: 'Đề bài chưa nói rõ vị trí đường cao.',
      options: ['Đỉnh S chiếu thẳng xuống tâm đáy O (Chóp đều)', 'Cạnh bên SA vuông góc với đáy', 'Chóp xiên tổng quát']
    });
  }

  // TẠO CẤU TRÚC GEOMETRYDOC TỪ DỮ KIỆN PARSE ĐƯỢC + CLARIFICATIONS
  const docPoints: DocPoint[] = [];
  const docEdges: DocEdge[] = [];
  const docPlanes: DocPlane[] = [];
  const docRightAngles: DocRightAngle[] = [];

  const upsertPoint = (pt: DocPoint) => {
    const idx = docPoints.findIndex((p) => p.id === pt.id);
    if (idx >= 0) docPoints[idx] = pt;
    else docPoints.push(pt);
  };

  // Kiểm tra tọa độ tường minh A(x; y; z) hoặc A(x, y, z)
  const explicitCoords: { name: string; p: V3 }[] = [];
  const coordRegex = /([A-Z][0-9']?)\s*\(\s*([-+]?\d+(?:[.,]\d+)?)\s*;\s*([-+]?\d+(?:[.,]\d+)?)\s*;\s*([-+]?\d+(?:[.,]\d+)?)\s*\)/g;
  let cm: RegExpExecArray | null;
  while ((cm = coordRegex.exec(text)) !== null) {
    explicitCoords.push({
      name: cm[1],
      p: [parseVietnameseNumber(cm[2]), parseVietnameseNumber(cm[3]), parseVietnameseNumber(cm[4])],
    });
  }
  if (explicitCoords.length === 0) {
    const commaCoordRegex = /([A-Z][0-9']?)\s*\(\s*([-+]?\d+(?:\.\d+)?)\s*,\s*([-+]?\d+(?:\.\d+)?)\s*,\s*([-+]?\d+(?:\.\d+)?)\s*\)/g;
    while ((cm = commaCoordRegex.exec(text)) !== null) {
      explicitCoords.push({
        name: cm[1],
        p: [parseFloat(cm[2]), parseFloat(cm[3]), parseFloat(cm[4])],
      });
    }
  }

  // Kiểm tra số đo cạnh (VD: AB = 4, SA = 5, h = 4)
  const dimMatch = (edgeName: string): number | null => {
    const re = new RegExp(`\\b${edgeName}\\s*=\\s*(\\d+(?:[.,]\\d+)?)`, 'i');
    const hit = text.match(re);
    return hit ? parseVietnameseNumber(hit[1]) : null;
  };
  const scaleFactor = (() => {
    const ab = dimMatch('AB');
    const sa = dimMatch('SA');
    const hVal = dimMatch('h');
    const raw = sa || ab || hVal;
    if (!raw) return 1;
    return Math.max(0.65, Math.min(1.6, raw / 3.5));
  })();

  if (explicitCoords.length >= 3) {
    explicitCoords.forEach((c) => upsertPoint({ id: c.name, label: c.name, def: { k: 'free', p: c.p }, role: 'Tọa độ nhập' }));
    for (let i = 0; i < explicitCoords.length; i++) {
      for (let j = i + 1; j < explicitCoords.length; j++) {
        docEdges.push({ a: explicitCoords[i].name, b: explicitCoords[j].name, role: 'solid' });
      }
    }
    understanding.push(`Nhận diện ${explicitCoords.length} điểm từ tọa độ tường minh (${explicitCoords.map((c) => c.name).join(', ')}).`);
  } else if (solidType === 'tetrahedron') {
    const s = scaleFactor;
    upsertPoint({ id: 'A', label: 'A', def: { k: 'free', p: [0, 2.2 * s, 0] }, role: 'Đỉnh A' });
    upsertPoint({ id: 'B', label: 'B', def: { k: 'free', p: [-1.8 * s, -1.0, 1.2 * s] }, role: 'Đỉnh B' });
    upsertPoint({ id: 'C', label: 'C', def: { k: 'free', p: [1.8 * s, -1.0, 1.2 * s] }, role: 'Đỉnh C' });
    upsertPoint({ id: 'D', label: 'D', def: { k: 'free', p: [0, -1.0, -1.8 * s] }, role: 'Đỉnh D' });
    docEdges.push(
      { a: 'A', b: 'B' },
      { a: 'A', b: 'C' },
      { a: 'A', b: 'D' },
      { a: 'B', b: 'C' },
      { a: 'B', b: 'D' },
      { a: 'C', b: 'D' }
    );
  } else if (solidType === 'box') {
    const s = scaleFactor;
    const isCube = normalized.includes('lập phương') || normalized.includes('chữ nhật');
    const skewX = isCube ? 0 : 0.35 * s;
    const skewZ = isCube ? 0 : 0.25 * s;
    upsertPoint({ id: 'A', label: 'A', def: { k: 'free', p: [-1.4 * s, -1.1, 1.1 * s] } });
    upsertPoint({ id: 'B', label: 'B', def: { k: 'free', p: [1.4 * s, -1.1, 1.1 * s] } });
    upsertPoint({ id: 'C', label: 'C', def: { k: 'free', p: [1.4 * s, -1.1, -1.1 * s] } });
    upsertPoint({ id: 'D', label: 'D', def: { k: 'free', p: [-1.4 * s, -1.1, -1.1 * s] } });
    upsertPoint({ id: "A'", label: "A'", def: { k: 'free', p: [-1.4 * s + skewX, 1.4 * s, 1.1 * s + skewZ] } });
    upsertPoint({ id: "B'", label: "B'", def: { k: 'free', p: [1.4 * s + skewX, 1.4 * s, 1.1 * s + skewZ] } });
    upsertPoint({ id: "C'", label: "C'", def: { k: 'free', p: [1.4 * s + skewX, 1.4 * s, -1.1 * s + skewZ] } });
    upsertPoint({ id: "D'", label: "D'", def: { k: 'free', p: [-1.4 * s + skewX, 1.4 * s, -1.1 * s + skewZ] } });
    docEdges.push(
      { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' },
      { a: "A'", b: "B'" }, { a: "B'", b: "C'" }, { a: "C'", b: "D'" }, { a: "D'", b: "A'" },
      { a: 'A', b: "A'" }, { a: 'B', b: "B'" }, { a: 'C', b: "C'" }, { a: 'D', b: "D'" }
    );
  } else if (solidType === 'prism') {
    const s = scaleFactor;
    upsertPoint({ id: 'A', label: 'A', def: { k: 'free', p: [-1.5 * s, -1.1, 1.0 * s] } });
    upsertPoint({ id: 'B', label: 'B', def: { k: 'free', p: [1.5 * s, -1.1, 1.0 * s] } });
    upsertPoint({ id: 'C', label: 'C', def: { k: 'free', p: [0, -1.1, -1.5 * s] } });
    upsertPoint({ id: "A'", label: "A'", def: { k: 'free', p: [-1.5 * s, 1.7 * s, 1.0 * s] } });
    upsertPoint({ id: "B'", label: "B'", def: { k: 'free', p: [1.5 * s, 1.7 * s, 1.0 * s] } });
    upsertPoint({ id: "C'", label: "C'", def: { k: 'free', p: [0, 1.7 * s, -1.5 * s] } });
    docEdges.push(
      { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' },
      { a: "A'", b: "B'" }, { a: "B'", b: "C'" }, { a: "C'", b: "A'" },
      { a: 'A', b: "A'" }, { a: 'B', b: "B'" }, { a: 'C', b: "C'" }
    );
  } else {
    const s = scaleFactor;
    const heightChoice = clarifications['q-height-type'] || '';
    const trapChoice = clarifications['q-trapezoid-ratio'] || '';
    const isSaPerp =
      normalized.includes('sa vuông góc') ||
      normalized.includes('sa ⊥') ||
      heightChoice.includes('SA vuông góc');
    const isSkew = heightChoice.includes('Chóp xiên');

    const apexX = isSaPerp ? -1.8 * s : isSkew ? 0.55 * s : 0;
    const apexZ = isSaPerp ? 1.2 * s : isSkew ? 0.45 * s : 0;

    let dScale = 1.0;
    let cScale = 1.0;
    if (solidType === 'pyramid_trapezoid') {
      if (trapChoice.includes('CD = 2AB')) {
        dScale = 1.35;
        cScale = 1.35;
      } else {
        dScale = 0.65;
        cScale = 0.65;
      }
    }

    upsertPoint({ id: 'S', label: 'S', def: { k: 'free', p: [apexX, 2.4 * s, apexZ] }, role: 'Đỉnh S' });
    upsertPoint({ id: 'A', label: 'A', def: { k: 'free', p: [-1.8 * s, -1.0, 1.2 * s] }, role: 'Đỉnh A' });
    upsertPoint({ id: 'B', label: 'B', def: { k: 'free', p: [1.6 * s, -1.0, 1.2 * s] }, role: 'Đỉnh B' });
    upsertPoint({
      id: 'C',
      label: 'C',
      def: { k: 'free', p: [1.5 * s * cScale, -1.0, -1.1 * s] },
      role: 'Đỉnh C',
    });
    upsertPoint({
      id: 'D',
      label: 'D',
      def: { k: 'free', p: [-1.4 * s * dScale, -1.0, -1.1 * s] },
      role: 'Đỉnh D',
    });
    upsertPoint({ id: 'O', label: 'O', def: { k: 'mid', a: 'A', b: 'C' }, role: 'Tâm đáy O' });

    docEdges.push(
      { a: 'S', b: 'A' }, { a: 'S', b: 'B' }, { a: 'S', b: 'C' }, { a: 'S', b: 'D' },
      { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' },
      { a: 'A', b: 'C', role: 'aux', forceDashed: true },
      { a: 'B', b: 'D', role: 'aux', forceDashed: true }
    );
    if (isSaPerp) {
      docRightAngles.push({ vertex: 'A', a: 'S', b: 'B' });
    }
  }

  // Luôn nạp thêm hoặc ghi đè các tọa độ tường minh (1-2 điểm như P(0;1.5;1))
  if (explicitCoords.length > 0 && explicitCoords.length < 3) {
    explicitCoords.forEach((c) =>
      upsertPoint({ id: c.name, label: c.name, def: { k: 'free', p: c.p }, role: 'Tọa độ nhập' })
    );
    understanding.push(
      `Nhận diện tọa độ tường minh: ${explicitCoords.map((c) => `${c.name}(${c.p.join('; ')})`).join(', ')}.`
    );
  }

  // Bắt tên trung điểm: "M là trung điểm AB" hoặc "M, N lần lượt là trung điểm AB, CD"
  const singleMidRegex = /([A-Z])\s+là\s+trung\s+điểm\s*(?:của)?\s*(?:cạnh|đoạn)?\s*([A-Z]{2})/g;
  let sm: RegExpExecArray | null;
  while ((sm = singleMidRegex.exec(text)) !== null) {
    const ptName = sm[1];
    const seg = sm[2];
    upsertPoint({
      id: ptName,
      label: ptName,
      def: { k: 'mid', a: seg[0], b: seg[1] },
      role: `Trung điểm ${seg}`,
    });
  }

  const pairMidRegex = /([A-Z])\s*,\s*([A-Z])\s*(?:lần\s+lượt)?\s*là\s*trung\s+điểm\s*(?:của)?\s*([A-Z]{2})\s*,\s*([A-Z]{2})/g;
  while ((sm = pairMidRegex.exec(text)) !== null) {
    upsertPoint({ id: sm[1], label: sm[1], def: { k: 'mid', a: sm[3][0], b: sm[3][1] }, role: `Trung điểm ${sm[3]}` });
    upsertPoint({ id: sm[2], label: sm[2], def: { k: 'mid', a: sm[4][0], b: sm[4][1] }, role: `Trung điểm ${sm[4]}` });
  }

  // Bắt điểm chia tỉ lệ: "IA = 2IB" hoặc "AP = 2PD"
  const segRatioRegex = /([A-Z])([A-Z])\s*=\s*(\d+(?:[.,]\d+)?)\s*\2([A-Z])/g;
  while ((sm = segRatioRegex.exec(text)) !== null) {
    const a = sm[1];
    const pt = sm[2];
    const k = parseVietnameseNumber(sm[3]);
    const b = sm[4];
    upsertPoint({ id: pt, label: pt, def: { k: 'ratio', a, b, ratioK: k }, role: `${a}${pt} = ${k}${pt}${b}` });
  }

  // Bắt trọng tâm: "G là trọng tâm tam giác ABC"
  const centroidRegex = /([A-Z])\s+là\s+trọng\s+tâm\s*(?:tam\s+giác)?\s*([A-Z]{3})/g;
  while ((sm = centroidRegex.exec(text)) !== null) {
    upsertPoint({
      id: sm[1],
      label: sm[1],
      def: { k: 'centroid', of: [sm[2][0], sm[2][1], sm[2][2]] },
      role: `Trọng tâm △${sm[2]}`,
    });
  }

  // Bắt phương trình mặt phẳng: (P): 2x - y + z - 3 = 0
  const planeEqRegex = /(\([A-Z]\)\s*:)?\s*([-+]?\d*(?:[.,]\d+)?)x\s*([-+]\s*\d*(?:[.,]\d+)?)y\s*([-+]\s*\d*(?:[.,]\d+)?)z\s*([-+]\s*\d+(?:[.,]\d+)?)?\s*=\s*0/i;
  const peq = text.match(planeEqRegex);
  if (peq) {
    const parseCoeff = (raw: string | undefined): number => {
      if (!raw) return 0;
      const clean = raw.replace(/\s+/g, '').replace(',', '.');
      if (clean === '' || clean === '+') return 1;
      if (clean === '-') return -1;
      return parseFloat(clean);
    };
    const A = parseCoeff(peq[2]);
    const B = parseCoeff(peq[3]);
    const C = parseCoeff(peq[4]);
    const D = peq[5] ? parseFloat(peq[5].replace(/\s+/g, '').replace(',', '.')) : 0;
    docPlanes.push({ id: 'P-eq', eq: [A, B, C, D], label: `${A}x + ${B}y + ${C}z + ${D} = 0` });
    understanding.push(`Nhận diện phương trình mặt phẳng cắt: ${A}x + ${B}y + ${C}z + ${D} = 0.`);
  }

  // Bắt mặt phẳng cắt theo 3 chữ cái: mp(MNP) hoặc (ABM)
  const planeNameRegex = /(?:mp|mặt\s+phẳng)?\s*\(([A-Z]{3})\)/g;
  const parsedPlanes: string[] = [];
  while ((sm = planeNameRegex.exec(text)) !== null) {
    parsedPlanes.push(sm[1]);
  }
  const availableIds = new Set(docPoints.map((p) => p.id));
  for (const plName of parsedPlanes) {
    const [p1, p2, p3] = [plName[0], plName[1], plName[2]];
    if (availableIds.has(p1) && availableIds.has(p2) && availableIds.has(p3)) {
      docPlanes.push({ id: `plane-${plName}`, through: [p1, p2, p3], label: `(${plName})` });
      break; // Render primary cutting plane clearly
    }
  }

  const geometryDoc: GeometryDoc = {
    points: docPoints,
    edges: docEdges,
    planes: docPlanes,
    rightAngles: docRightAngles,
  };

  const resolved = resolveGeometryDoc(geometryDoc);
  const computedPoints: ComputedPoint3D[] = resolved.points.map((p) => ({
    name: p.label,
    coords: p.coords,
    role: p.role || (p.isDerived ? 'Điểm dựng hình' : 'Đỉnh khối'),
    formula: p.role,
  }));
  const computedEdges: ComputedEdge3D[] = resolved.edges.map((e) => ({
    from: e.a,
    to: e.b,
    dashed: e.forceDashed ?? e.role === 'aux',
  }));

  const recommendedSteps = [
    `Bước 1: Nhận diện cấu trúc ${solidTypeNameVi} và các điểm/mặt phẳng đã cho.`,
    'Bước 2: Tìm điểm chung thứ nhất giữa 2 mặt phẳng (thường là đỉnh chóp hoặc điểm đã nêu rõ).',
    'Bước 3: Tìm điểm chung thứ hai bằng cách xét giao điểm của hai đường thẳng đồng phẳng nằm trong mỗi mặt.',
    'Bước 4: Nối hai điểm chung thu được đường thẳng giao tuyến chính xác.',
    'Bước 5: Mở rộng giao tuyến cắt các cạnh của khối để xác định thiết diện khép kín.'
  ];

  return {
    solidType,
    solidTypeNameVi,
    detectedEntities: {
      vertices: docPoints.filter((p) => p.def.k === 'free').map((p) => p.label),
      specialPoints: docPoints.filter((p) => p.def.k !== 'free').map((p) => p.label),
      lines: docEdges.map((e) => `${e.a}${e.b}`),
      planes: docPlanes.map((pl) => pl.label || pl.id),
    },
    conditions,
    understandingSummary: understanding,
    missingInfoQuestions: missingQuestions,
    ambiguities,
    canGenerate3D: true,
    geometryDoc,
    computed3DGeometry: {
      points: computedPoints,
      edges: computedEdges,
    },
    recommendedSteps,
  };
}
