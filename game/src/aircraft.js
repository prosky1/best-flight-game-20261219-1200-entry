// Aircraft art: detailed chase-view courier (fuselage, wings, tail, canopy, nav lights,
// exhaust, cargo pod, damage smoke), hangar side profiles, and the 6-part damage diagram.

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export function drawPlaneChase(ctx, cx, cy, scale, f, t) {
  const ac = f.aircraft;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 2.1) * 2.5);
  ctx.rotate(f.roll * 0.82);
  ctx.scale(scale, scale);
  const pitchSquash = 0.8 - f.pitch * 0.28;
  ctx.scale(1, pitchSquash);

  // exhaust flames behind the cowling
  const flame = 14 + f.throttle * 46 + Math.sin(t * 41) * 5;
  for (const sx of [-13, 13]) {
    const g = ctx.createLinearGradient(0, 34, 0, 34 + flame);
    g.addColorStop(0, 'rgba(255,214,120,0.95)');
    g.addColorStop(0.4, 'rgba(255,122,47,0.75)');
    g.addColorStop(1, 'rgba(255,80,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sx - 5, 32); ctx.lineTo(sx + 5, 32); ctx.lineTo(sx, 34 + flame);
    ctx.closePath(); ctx.fill();
  }

  // main wings with dihedral, accent tips and aileron lines
  for (const s of [-1, 1]) {
    const wingDmg = s < 0 ? f.damage.wingL : f.damage.wingR;
    const grad = ctx.createLinearGradient(0, 0, s * 190, 0);
    grad.addColorStop(0, shade(ac.paint, 0.92));
    grad.addColorStop(0.75, shade(ac.paint, 0.72));
    grad.addColorStop(1, shade(ac.accent, 0.9));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(s * 16, -6);
    ctx.lineTo(s * 188, -34);           // leading edge to tip
    ctx.lineTo(s * 196, -18);           // tip cap
    ctx.lineTo(s * 30, 26);             // trailing edge back to root
    ctx.lineTo(s * 14, 16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(24,20,34,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    // rib lines + aileron hinge
    ctx.strokeStyle = 'rgba(24,20,34,0.28)'; ctx.lineWidth = 1.1;
    for (const u of [0.32, 0.52, 0.72]) {
      ctx.beginPath();
      ctx.moveTo(s * (16 + 172 * u), -6 - 28 * u);
      ctx.lineTo(s * (30 + 160 * u), 26 - 42 * u);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(s * 118, 2); ctx.lineTo(s * 190, -20);
    ctx.stroke();
    if (wingDmg > 35) { // scorched patches
      ctx.fillStyle = 'rgba(30,26,30,0.55)';
      ctx.beginPath(); ctx.ellipse(s * 120, -8, 30, 9, s * -0.16, 0, 7); ctx.fill();
    }
    // nav light: red port, green starboard, strobing
    const blink = (t * 1.4 + (s < 0 ? 0 : 0.5)) % 1 < 0.14;
    ctx.fillStyle = s < 0 ? '#ff3b30' : '#2fe673';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = blink ? 22 : 7;
    ctx.beginPath(); ctx.arc(s * 193, -25, blink ? 5 : 3.6, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  }

  // horizontal stabiliser
  for (const s of [-1, 1]) {
    ctx.fillStyle = shade(ac.paint, 0.8);
    ctx.beginPath();
    ctx.moveTo(s * 8, 44); ctx.lineTo(s * 74, 30); ctx.lineTo(s * 78, 42); ctx.lineTo(s * 12, 58);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(24,20,34,0.4)'; ctx.lineWidth = 1.3; ctx.stroke();
  }

  // fuselage: tapered body with dawn rim light
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, shade(ac.paint, 0.62));
  body.addColorStop(0.42, shade(ac.paint, 1.08));
  body.addColorStop(0.72, shade(ac.paint, 0.94));
  body.addColorStop(1, shade(ac.paint, 0.55));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -86);                                   // nose
  ctx.bezierCurveTo(26, -78, 34, -40, 32, 4);
  ctx.bezierCurveTo(30, 38, 20, 58, 9, 66);
  ctx.lineTo(-9, 66);
  ctx.bezierCurveTo(-20, 58, -30, 38, -32, 4);
  ctx.bezierCurveTo(-34, -40, -26, -78, 0, -86);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(24,20,34,0.5)'; ctx.lineWidth = 1.8; ctx.stroke();

  // accent cheatline + guild roundel
  ctx.fillStyle = ac.accent;
  ctx.beginPath();
  ctx.moveTo(-31, 12); ctx.quadraticCurveTo(0, 22, 31, 12);
  ctx.lineTo(30, 24); ctx.quadraticCurveTo(0, 34, -30, 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1b2340';
  ctx.beginPath(); ctx.arc(0, 44, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff7a2f';
  ctx.beginPath();
  ctx.moveTo(0, 37); ctx.lineTo(6, 50); ctx.lineTo(-6, 50);
  ctx.closePath(); ctx.fill();

  // canopy with glass glint and pilot silhouette
  const glass = ctx.createLinearGradient(-16, -70, 16, -26);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(0.45, '#3d6f96'); glass.addColorStop(1, '#16283e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -72);
  ctx.bezierCurveTo(17, -68, 20, -44, 15, -26);
  ctx.quadraticCurveTo(0, -19, -15, -26);
  ctx.bezierCurveTo(-20, -44, -17, -68, 0, -72);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(16,20,38,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  ctx.beginPath(); ctx.ellipse(-6, -58, 4.5, 11, 0.35, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(20,18,30,0.8)';
  ctx.beginPath(); ctx.arc(1, -40, 6.5, 0, 7); ctx.fill(); // pilot helmet

  // vertical fin rising behind the canopy, ember emblem
  ctx.fillStyle = shade(ac.accent, 0.92);
  ctx.beginPath();
  ctx.moveTo(-4, 30); ctx.lineTo(0, -8); ctx.lineTo(5, 30); ctx.lineTo(5, 52); ctx.lineTo(-4, 52);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(24,20,34,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('E', 0.5, 34);

  // cargo pod slung under the belly
  if (f.cargo) {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(-17, 58, 34, 20);
    ctx.strokeStyle = '#3d2a18'; ctx.lineWidth = 2; ctx.strokeRect(-17, 58, 34, 20);
    ctx.beginPath(); ctx.moveTo(-17, 68); ctx.lineTo(17, 68);
    ctx.moveTo(0, 58); ctx.lineTo(0, 78); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.font = '700 9px system-ui, sans-serif';
    ctx.fillText('POST', 0, 66);
  }

  // engine smoke when hurt
  if (f.damage.engine > 30) {
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.9 + i / 6) % 1;
      ctx.fillStyle = `rgba(40,38,44,${0.4 * (1 - u)})`;
      ctx.beginPath();
      ctx.arc(Math.sin(u * 9 + i) * 9, 40 + u * 90, 6 + u * 20, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Side profile for hangar cards.
export function drawPlaneProfile(ctx, cx, cy, scale, ac, selected) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(scale, scale);
  // wing (far), tail, fuselage, wing (near), canopy, prop
  ctx.fillStyle = shade(ac.paint, 0.6);
  ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(38, -26); ctx.lineTo(50, -24); ctx.lineTo(16, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(ac.accent, 0.9);
  ctx.beginPath(); ctx.moveTo(-118, -4); ctx.lineTo(-96, -44); ctx.lineTo(-80, -42); ctx.lineTo(-84, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(ac.paint, 0.78);
  ctx.beginPath(); ctx.moveTo(-120, 2); ctx.lineTo(-84, -8); ctx.lineTo(-82, 4); ctx.lineTo(-116, 10); ctx.closePath(); ctx.fill();
  const body = ctx.createLinearGradient(0, -26, 0, 22);
  body.addColorStop(0, shade(ac.paint, 1.1)); body.addColorStop(1, shade(ac.paint, 0.62));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-124, 0);
  ctx.bezierCurveTo(-70, -20, 40, -24, 104, -12);
  ctx.bezierCurveTo(128, -7, 132, 2, 124, 10);
  ctx.bezierCurveTo(60, 24, -60, 22, -118, 9);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(24,20,34,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = ac.accent;
  ctx.fillRect(-96, 6, 196, 6);
  const glass = ctx.createLinearGradient(0, -34, 0, -8);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(1, '#274b6b');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(8, -14); ctx.quadraticCurveTo(26, -36, 58, -30);
  ctx.quadraticCurveTo(80, -25, 84, -13); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(16,20,38,0.6)'; ctx.stroke();
  ctx.fillStyle = shade(ac.paint, 0.95);
  ctx.beginPath(); ctx.moveTo(-2, 8); ctx.lineTo(52, 34); ctx.lineTo(70, 32); ctx.lineTo(24, 4); ctx.closePath(); ctx.fill();
  ctx.stroke();
  // prop blur + spinner
  ctx.fillStyle = 'rgba(220,228,245,0.28)';
  ctx.beginPath(); ctx.ellipse(134, 0, 5, 44, 0, 0, 7); ctx.fill();
  ctx.fillStyle = ac.accent;
  ctx.beginPath(); ctx.moveTo(126, -7); ctx.lineTo(146, 0); ctx.lineTo(126, 7); ctx.closePath(); ctx.fill();
  // gear
  ctx.strokeStyle = '#22263a'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(52, 16); ctx.lineTo(58, 36); ctx.moveTo(-88, 12); ctx.lineTo(-92, 30); ctx.stroke();
  ctx.fillStyle = '#22263a';
  ctx.beginPath(); ctx.arc(59, 40, 8, 0, 7); ctx.arc(-93, 34, 6, 0, 7); ctx.fill();
  if (selected) {
    ctx.strokeStyle = 'rgba(255,210,63,0.9)'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(-140, -58, 300, 112);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

const PART_SHAPES = {
  engine: (ctx) => { ctx.beginPath(); ctx.ellipse(0, -34, 11, 15, 0, 0, 7); ctx.fill(); },
  wingL: (ctx) => { ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(-62, -20); ctx.lineTo(-64, -10); ctx.lineTo(-10, 6); ctx.closePath(); ctx.fill(); },
  wingR: (ctx) => { ctx.beginPath(); ctx.moveTo(9, -8); ctx.lineTo(62, -20); ctx.lineTo(64, -10); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill(); },
  tail: (ctx) => { ctx.beginPath(); ctx.moveTo(-24, 34); ctx.lineTo(0, 26); ctx.lineTo(24, 34); ctx.lineTo(18, 42); ctx.lineTo(-18, 42); ctx.closePath(); ctx.fill(); },
  gear: (ctx) => { ctx.beginPath(); ctx.arc(-14, 22, 6, 0, 7); ctx.arc(14, 22, 6, 0, 7); ctx.fill(); },
  radio: (ctx) => { ctx.beginPath(); ctx.arc(0, -2, 7, 0, 7); ctx.fill(); },
};

export function damageColor(v) {
  if (v < 18) return '#2fe673';
  if (v < 45) return '#ffd23f';
  if (v < 72) return '#ff8a3d';
  return '#ff3b30';
}

export function drawDamageDiagram(ctx, cx, cy, scale, damage, labels) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(scale, scale);
  // fuselage spine
  ctx.fillStyle = 'rgba(243,233,210,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 2, 10, 46, 0, 0, 7); ctx.fill();
  for (const [part, draw] of Object.entries(PART_SHAPES)) {
    ctx.fillStyle = damageColor(damage[part] || 0);
    ctx.globalAlpha = 0.92;
    draw(ctx);
  }
  ctx.globalAlpha = 1;
  if (labels) {
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = '#f3e9d2'; ctx.textAlign = 'left';
    const rows = [['engine', 16, -38, 'left'], ['wingL', -70, -16, 'right'], ['wingR', 70, -16, 'left'],
      ['radio', 14, 2, 'left'], ['gear', 26, 26, 'left'], ['tail', 30, 40, 'left']];
    for (const [part, x, y, align] of rows) { ctx.textAlign = align;
      ctx.fillText(`${part === 'wingL' ? 'Wing L' : part === 'wingR' ? 'Wing R' : part[0].toUpperCase() + part.slice(1)} ${Math.round(damage[part] || 0)}%`, x, y); }
  }
  ctx.restore();
}
