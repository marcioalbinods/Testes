/* CODE QUEST — Ilustrações vetoriais originais (SVG)
 * Personagem LUMI, objetivos, terrenos e decorações dos três mundos.
 * Padrão visual: contorno #1b2340 de 3px, cantos arredondados, luz vinda de cima.
 */
(function (root) {
  'use strict';
  var CQ = (root.CQ = root.CQ || {});
  var OL = '#1b2340';
  var SW = 'stroke="' + OL + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

  function rnd(x, y, s) {
    var h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    h = h ^ (h >>> 16);
    return ((h >>> 0) % 10000) / 10000;
  }

  /* ---------- Gradientes compartilhados ---------- */
  function globalDefs() {
    return '<defs>' +
      '<linearGradient id="g-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9e2f5"/></linearGradient>' +
      '<linearGradient id="g-head" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe3f3"/></linearGradient>' +
      '<linearGradient id="g-visor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c3768"/><stop offset="1" stop-color="#0b1730"/></linearGradient>' +
      '<linearGradient id="g-orange" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#ff7a1a"/></linearGradient>' +
      '<linearGradient id="g-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe68a"/><stop offset="1" stop-color="#f0a92e"/></linearGradient>' +
      '<linearGradient id="g-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c47a3c"/><stop offset="1" stop-color="#8a4c22"/></linearGradient>' +
      '<linearGradient id="g-cry-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8fbff"/><stop offset=".5" stop-color="#3fd4ff"/><stop offset="1" stop-color="#1e6fe0"/></linearGradient>' +
      '<linearGradient id="g-cry-green" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2ffd0"/><stop offset=".5" stop-color="#5be38a"/><stop offset="1" stop-color="#14935a"/></linearGradient>' +
      '<linearGradient id="g-cry-purple" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dcff"/><stop offset=".5" stop-color="#b57bff"/><stop offset="1" stop-color="#6a2fd6"/></linearGradient>' +
      '<linearGradient id="g-cry-cyan" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0fffb"/><stop offset=".5" stop-color="#35f0e0"/><stop offset="1" stop-color="#1590c0"/></linearGradient>' +
      '<radialGradient id="g-glow"><stop offset="0" stop-color="#fff7b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff7b0" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="g-glow-cyan"><stop offset="0" stop-color="#7ff9ff" stop-opacity=".85"/><stop offset="1" stop-color="#7ff9ff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="g-core"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#9ffcff"/><stop offset=".75" stop-color="#29b6ff"/><stop offset="1" stop-color="#3a3dd6"/></radialGradient>' +
      '<radialGradient id="g-portal"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#ffe27a"/><stop offset=".65" stop-color="#ff5fd2"/><stop offset="1" stop-color="#5b2bd9"/></radialGradient>' +
      '<linearGradient id="g-path-forest" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe7b8"/><stop offset="1" stop-color="#efcf8c"/></linearGradient>' +
      '<linearGradient id="g-path-temple" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeaa8"/><stop offset="1" stop-color="#e9c167"/></linearGradient>' +
      '<linearGradient id="g-path-fortress" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6ecff"/><stop offset="1" stop-color="#99c4ef"/></linearGradient>' +
      '<linearGradient id="g-path-core" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#ffc861"/></linearGradient>' +
      '<linearGradient id="g-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb4f0"/><stop offset="1" stop-color="#2a7ed1"/></linearGradient>' +
      '<linearGradient id="g-abyss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160b30"/><stop offset="1" stop-color="#2d1660"/></linearGradient>' +
      '<linearGradient id="g-pit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0f5c"/><stop offset="1" stop-color="#6b1fb3"/></linearGradient>' +
      '<linearGradient id="g-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6f9c"/><stop offset="1" stop-color="#2f3e66"/></linearGradient>' +
      '<linearGradient id="g-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a3e6"/><stop offset="1" stop-color="#7d62bd"/></linearGradient>' +
      '</defs>';
  }

  /* Os gradientes ficam em um único <svg> sempre renderizado (ver injectDefs). */
  function defs() { return ''; }
  function injectDefs() {
    if (document.getElementById('cq-defs')) return;
    var d = document.createElement('div');
    d.innerHTML = '<svg id="cq-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">' + globalDefs() + '</svg>';
    document.body.insertBefore(d.firstChild, document.body.firstChild);
  }

  /* ---------- Personagem LUMI ---------- */
  function heroFront() {
    return '<g class="v v-S">' +
      '<rect x="-17" y="25" width="14" height="12" rx="6" fill="#2b3d6e" ' + SW + '/>' +
      '<rect x="3" y="25" width="14" height="12" rx="6" fill="#2b3d6e" ' + SW + '/>' +
      '<g class="arm arm-l"><rect x="-30" y="-3" width="11" height="23" rx="5.5" fill="url(#g-body)" ' + SW + '/></g>' +
      '<g class="arm arm-r"><rect x="19" y="-3" width="11" height="23" rx="5.5" fill="url(#g-body)" ' + SW + '/></g>' +
      '<rect x="-20" y="-9" width="40" height="38" rx="15" fill="url(#g-body)" ' + SW + '/>' +
      '<rect x="-9" y="4" width="18" height="14" rx="5" fill="#1b2b4b"/>' +
      '<circle class="core-light" cx="0" cy="11" r="4" fill="#3ef0ff"/>' +
      '<path d="M-21 -10 Q0 -2 21 -10 L21 -2 Q0 6 -21 -2Z" fill="url(#g-orange)" ' + SW + '/>' +
      '<path d="M7 0 L14 14 L7 15 L3 3Z" fill="#ff8a2a" ' + SW + '/>' +
      '<line x1="0" y1="-50" x2="0" y2="-62" stroke="' + OL + '" stroke-width="3"/>' +
      '<circle class="antenna" cx="0" cy="-65" r="5.5" fill="#ff8a2a" ' + SW + '/>' +
      '<rect x="-28" y="-52" width="56" height="46" rx="20" fill="url(#g-head)" ' + SW + '/>' +
      '<circle cx="-28" cy="-29" r="5" fill="#ff8a2a" ' + SW + '/>' +
      '<circle cx="28" cy="-29" r="5" fill="#ff8a2a" ' + SW + '/>' +
      '<rect x="-21" y="-44" width="42" height="27" rx="12" fill="url(#g-visor)" stroke="' + OL + '" stroke-width="2.5"/>' +
      '<path d="M-16 -40 Q-6 -43 4 -41" stroke="#ffffff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<g class="eyes"><ellipse cx="-9" cy="-31" rx="5" ry="6.5" fill="#5ff6ff"/><ellipse cx="9" cy="-31" rx="5" ry="6.5" fill="#5ff6ff"/>' +
      '<circle cx="-7.5" cy="-33.5" r="1.8" fill="#fff"/><circle cx="10.5" cy="-33.5" r="1.8" fill="#fff"/></g>' +
      '<path d="M-5 -22.5 Q0 -18.5 5 -22.5" stroke="#5ff6ff" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      '</g>';
  }

  function heroSide(cls) {
    return '<g class="v ' + cls + '">' +
      '<rect x="-15" y="25" width="15" height="12" rx="6" fill="#22325c" ' + SW + '/>' +
      '<rect x="2" y="25" width="15" height="12" rx="6" fill="#2b3d6e" ' + SW + '/>' +
      '<rect x="-30" y="-6" width="15" height="29" rx="6" fill="url(#g-orange)" ' + SW + '/>' +
      '<circle cx="-22.5" cy="8" r="3.5" fill="#3ef0ff" class="core-light"/>' +
      '<rect x="-19" y="-9" width="38" height="38" rx="15" fill="url(#g-body)" ' + SW + '/>' +
      '<path d="M-19 -10 Q0 -3 19 -10 L19 -2 Q0 5 -19 -2Z" fill="url(#g-orange)" ' + SW + '/>' +
      '<path class="scarf-tail" d="M-16 -6 Q-30 -4 -36 8 L-30 11 Q-24 2 -14 1Z" fill="#ff8a2a" ' + SW + '/>' +
      '<g class="arm arm-r"><rect x="-4" y="-1" width="11" height="23" rx="5.5" fill="url(#g-body)" ' + SW + '/></g>' +
      '<line x1="-6" y1="-50" x2="-10" y2="-62" stroke="' + OL + '" stroke-width="3"/>' +
      '<circle class="antenna" cx="-11" cy="-65" r="5.5" fill="#ff8a2a" ' + SW + '/>' +
      '<rect x="-27" y="-52" width="54" height="46" rx="20" fill="url(#g-head)" ' + SW + '/>' +
      '<circle cx="-11" cy="-29" r="6" fill="#ff8a2a" ' + SW + '/>' +
      '<rect x="-3" y="-44" width="29" height="27" rx="11" fill="url(#g-visor)" stroke="' + OL + '" stroke-width="2.5"/>' +
      '<path d="M1 -40 Q9 -43 17 -41" stroke="#ffffff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<g class="eyes"><ellipse cx="14" cy="-31" rx="5" ry="6.5" fill="#5ff6ff"/><circle cx="15.5" cy="-33.5" r="1.8" fill="#fff"/></g>' +
      '<path d="M13 -22.5 Q17 -19.5 21 -22.5" stroke="#5ff6ff" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      '</g>';
  }

  function heroBack() {
    return '<g class="v v-N">' +
      '<rect x="-17" y="25" width="14" height="12" rx="6" fill="#22325c" ' + SW + '/>' +
      '<rect x="3" y="25" width="14" height="12" rx="6" fill="#22325c" ' + SW + '/>' +
      '<g class="arm arm-l"><rect x="-30" y="-3" width="11" height="23" rx="5.5" fill="#c3dbef" ' + SW + '/></g>' +
      '<g class="arm arm-r"><rect x="19" y="-3" width="11" height="23" rx="5.5" fill="#c3dbef" ' + SW + '/></g>' +
      '<rect x="-20" y="-9" width="40" height="38" rx="15" fill="#d5e8f7" ' + SW + '/>' +
      '<rect x="-15" y="-5" width="30" height="31" rx="8" fill="url(#g-orange)" ' + SW + '/>' +
      '<rect x="-9" y="2" width="18" height="12" rx="4" fill="#1b2b4b"/>' +
      '<circle class="core-light" cx="0" cy="8" r="4" fill="#3ef0ff"/>' +
      '<path d="M-21 -10 Q0 -2 21 -10 L21 -2 Q0 6 -21 -2Z" fill="#ff8a2a" ' + SW + '/>' +
      '<line x1="0" y1="-50" x2="0" y2="-62" stroke="' + OL + '" stroke-width="3"/>' +
      '<circle class="antenna" cx="0" cy="-65" r="5.5" fill="#ff8a2a" ' + SW + '/>' +
      '<rect x="-28" y="-52" width="56" height="46" rx="20" fill="#e3f0fa" ' + SW + '/>' +
      '<circle cx="-28" cy="-29" r="5" fill="#ff8a2a" ' + SW + '/>' +
      '<circle cx="28" cy="-29" r="5" fill="#ff8a2a" ' + SW + '/>' +
      '<rect x="-15" y="-42" width="30" height="20" rx="8" fill="#b9d3ea" stroke="' + OL + '" stroke-width="2.5"/>' +
      '<path d="M-9 -36 H9 M-9 -31 H9 M-9 -26 H9" stroke="' + OL + '" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>' +
      '</g>';
  }

  /** Personagem completo, centrado em (0,0). A classe do grupo pai define a direção visível. */
  function hero() {
    return '<g class="hero-sprite">' +
      '<ellipse cx="0" cy="37" rx="26" ry="7.5" fill="#000" opacity=".25"/>' +
      heroFront() + heroBack() + heroSide('v-E') +
      '<g transform="scale(-1,1)">' + heroSide('v-W') + '</g>' +
      '</g>';
  }

  /** Indicador de direção no chão (gira junto com o personagem). */
  function heroArrow() {
    return '<g class="hero-arrow"><g class="hero-arrow-rot">' +
      '<ellipse cx="0" cy="0" rx="34" ry="34" fill="none" stroke="#7ff9ff" stroke-width="4" stroke-dasharray="6 9" opacity=".75"/>' +
      '<path d="M0 -50 L14 -34 L5 -34 L5 -28 L-5 -28 L-5 -34 L-14 -34Z" fill="#7ff9ff" stroke="' + OL + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '</g></g>';
  }

  /* ---------- Objetivos ---------- */
  function crystal(color) {
    var g = 'url(#g-cry-' + (color || 'blue') + ')';
    return '<g class="goal-art">' +
      '<ellipse cx="0" cy="30" rx="24" ry="7" fill="#000" opacity=".22"/>' +
      '<circle cx="0" cy="-4" r="36" fill="url(#g-glow-cyan)" opacity=".55" class="goal-glow"/>' +
      '<g class="goal-float">' +
      '<path d="M0 -36 L20 -14 L13 24 L-13 24 L-20 -14Z" fill="' + g + '" ' + SW + '/>' +
      '<path d="M0 -36 L-6 -14 L0 24 M0 -36 L6 -14 L0 24 M-20 -14 H20" stroke="#ffffff" stroke-opacity=".55" stroke-width="2" fill="none"/>' +
      '<path d="M-4 -26 L-11 -14" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M-28 4 L-22 10 L-30 18Z" fill="' + g + '" ' + SW + '/>' +
      '<path d="M26 0 L32 10 L24 14Z" fill="' + g + '" ' + SW + '/>' +
      '</g></g>';
  }

  function battery() {
    return '<g class="goal-art">' +
      '<ellipse cx="0" cy="31" rx="22" ry="6.5" fill="#000" opacity=".22"/>' +
      '<circle cx="0" cy="0" r="36" fill="url(#g-glow)" opacity=".5" class="goal-glow"/>' +
      '<g class="goal-float">' +
      '<rect x="-8" y="-36" width="16" height="9" rx="3" fill="#9aa9c7" ' + SW + '/>' +
      '<rect x="-19" y="-29" width="38" height="56" rx="9" fill="#e9f2ff" ' + SW + '/>' +
      '<rect x="-13" y="-6" width="26" height="27" rx="4" fill="#3ddc84"/>' +
      '<rect x="-13" y="-23" width="26" height="14" rx="4" fill="#b8f5d2" opacity=".6"/>' +
      '<path d="M3 -20 L-8 2 L0 2 L-4 18 L9 -5 L1 -5 Z" fill="#ffe14d" ' + SW + '/>' +
      '</g></g>';
  }

  function robotFriend() {
    return '<g class="goal-art">' +
      '<ellipse cx="0" cy="31" rx="22" ry="6.5" fill="#000" opacity=".22"/>' +
      '<g class="goal-float">' +
      '<line x1="-9" y1="-28" x2="-14" y2="-40" stroke="' + OL + '" stroke-width="3"/><circle cx="-15" cy="-42" r="4" fill="#ff5f7e" ' + SW + '/>' +
      '<line x1="9" y1="-28" x2="14" y2="-40" stroke="' + OL + '" stroke-width="3"/><circle cx="15" cy="-42" r="4" fill="#ff5f7e" ' + SW + '/>' +
      '<rect x="-18" y="8" width="36" height="16" rx="7" fill="#5468a8" ' + SW + '/>' +
      '<circle cx="-10" cy="26" r="6" fill="#2b3d6e" ' + SW + '/><circle cx="10" cy="26" r="6" fill="#2b3d6e" ' + SW + '/>' +
      '<path d="M-24 4 A24 24 0 0 1 24 4 L24 10 L-24 10Z" fill="#ffd23f" ' + SW + '/>' +
      '<circle cx="0" cy="-8" r="13" fill="#1b2b4b" stroke="' + OL + '" stroke-width="2.5"/>' +
      '<circle class="pip-eye" cx="0" cy="-8" r="7" fill="#7dff9b"/><circle cx="2.5" cy="-10.5" r="2.2" fill="#fff"/>' +
      '<rect x="-30" y="-2" width="8" height="14" rx="4" fill="#ffd23f" ' + SW + '/>' +
      '<rect x="22" y="-2" width="8" height="14" rx="4" fill="#ffd23f" ' + SW + '/>' +
      '</g></g>';
  }

  function chest() {
    return '<g class="goal-art">' +
      '<ellipse cx="0" cy="30" rx="30" ry="7" fill="#000" opacity=".25"/>' +
      '<circle cx="0" cy="-6" r="40" fill="url(#g-glow)" opacity=".55" class="goal-glow"/>' +
      '<g class="goal-float">' +
      '<rect x="-30" y="-4" width="60" height="32" rx="5" fill="url(#g-wood)" ' + SW + '/>' +
      '<path d="M-30 -4 Q-30 -30 0 -30 Q30 -30 30 -4Z" fill="url(#g-wood)" ' + SW + '/>' +
      '<path d="M-14 -27 V28 M14 -27 V28" stroke="url(#g-gold)" stroke-width="7"/>' +
      '<path d="M-14 -27 V28 M14 -27 V28" stroke="' + OL + '" stroke-width="1.5" opacity=".35"/>' +
      '<rect x="-30" y="-6" width="60" height="7" fill="url(#g-gold)" ' + SW + '/>' +
      '<rect x="-7" y="-4" width="14" height="15" rx="3" fill="url(#g-gold)" ' + SW + '/>' +
      '<circle cx="0" cy="3" r="2.5" fill="' + OL + '"/>' +
      '<path d="M-20 -36 L-17 -43 L-14 -36 L-17 -33Z M18 -38 L21 -45 L24 -38 L21 -35Z" fill="#fff6b0" class="sparkle"/>' +
      '</g></g>';
  }

  function door(theme) {
    var frame = theme === 'fortress' ? '#4f6aa8' : theme === 'forest' ? '#7a5a3a' : '#8d6fd1';
    var glow = theme === 'fortress' ? '#4ff6ff' : '#ffd86b';
    return '<g class="goal-art">' +
      '<ellipse cx="0" cy="34" rx="32" ry="6" fill="#000" opacity=".22"/>' +
      '<path d="M-32 34 V-14 Q-32 -46 0 -46 Q32 -46 32 -14 V34Z" fill="' + frame + '" ' + SW + '/>' +
      '<path d="M-20 34 V-10 Q-20 -32 0 -32 Q20 -32 20 -10 V34Z" fill="#1a1433" ' + SW + '/>' +
      '<path class="goal-glow" d="M-16 34 V-8 Q-16 -27 0 -27 Q16 -27 16 -8 V34Z" fill="' + glow + '" opacity=".75"/>' +
      '<circle cx="0" cy="-38" r="4.5" fill="' + glow + '" ' + SW + '/>' +
      '<path d="M-27 -6 H-23 M-27 6 H-23 M-27 18 H-23 M23 -6 H27 M23 6 H27 M23 18 H27" stroke="' + glow + '" stroke-width="3" stroke-linecap="round"/>' +
      '</g>';
  }

  function key() {
    return '<g class="goal-art">' +
      '<ellipse cx="0" cy="30" rx="20" ry="6" fill="#000" opacity=".22"/>' +
      '<circle cx="0" cy="-2" r="38" fill="url(#g-glow)" opacity=".6" class="goal-glow"/>' +
      '<g class="goal-float"><g transform="rotate(-35)">' +
      '<circle cx="0" cy="-18" r="15" fill="url(#g-gold)" ' + SW + '/>' +
      '<circle cx="0" cy="-18" r="6" fill="#5b3f8f" ' + SW + '/>' +
      '<rect x="-5" y="-4" width="10" height="38" rx="3" fill="url(#g-gold)" ' + SW + '/>' +
      '<path d="M5 18 H15 V25 H5 M5 28 H12 V34 H5" fill="url(#g-gold)" ' + SW + '/>' +
      '</g></g></g>';
  }

  function ship() {
    return '<g class="goal-art">' +
      '<ellipse cx="0" cy="34" rx="30" ry="6" fill="#000" opacity=".25"/>' +
      '<g class="goal-float">' +
      '<path class="flame" d="M-10 22 Q0 46 10 22Z" fill="#ffb02e" ' + SW + '/>' +
      '<path d="M-14 6 L-30 26 L-12 22Z M14 6 L30 26 L12 22Z" fill="#ff5f7e" ' + SW + '/>' +
      '<path d="M0 -44 Q22 -16 15 22 H-15 Q-22 -16 0 -44Z" fill="#f2f7ff" ' + SW + '/>' +
      '<path d="M0 -44 Q10 -32 13 -22 H-13 Q-10 -32 0 -44Z" fill="#ff5f7e" ' + SW + '/>' +
      '<circle cx="0" cy="-4" r="9" fill="#2a7ed1" ' + SW + '/><circle cx="-3" cy="-7" r="3" fill="#bfe8ff"/>' +
      '</g></g>';
  }

  function core() {
    return '<g class="goal-art">' +
      '<ellipse cx="0" cy="34" rx="26" ry="6" fill="#000" opacity=".25"/>' +
      '<circle cx="0" cy="-4" r="44" fill="url(#g-glow-cyan)" opacity=".7" class="goal-glow"/>' +
      '<g class="goal-float">' +
      '<path d="M-22 30 L-14 14 H14 L22 30Z" fill="url(#g-metal)" ' + SW + '/>' +
      '<g class="spin"><ellipse cx="0" cy="-6" rx="34" ry="11" fill="none" stroke="#7ff9ff" stroke-width="3"/></g>' +
      '<circle cx="0" cy="-6" r="20" fill="url(#g-core)" ' + SW + '/>' +
      '<g class="spin-rev"><ellipse cx="0" cy="-6" rx="11" ry="32" fill="none" stroke="#b57bff" stroke-width="3"/></g>' +
      '<circle cx="-6" cy="-13" r="5" fill="#fff" opacity=".85"/>' +
      '</g></g>';
  }

  function portal() {
    return '<g class="goal-art">' +
      '<ellipse cx="0" cy="36" rx="36" ry="7" fill="#000" opacity=".3"/>' +
      '<circle cx="0" cy="-4" r="52" fill="url(#g-glow)" opacity=".65" class="goal-glow"/>' +
      '<path d="M-34 34 L-26 20 H26 L34 34Z" fill="url(#g-gold)" ' + SW + '/>' +
      '<circle cx="0" cy="-6" r="30" fill="url(#g-portal)" ' + SW + '/>' +
      '<g class="spin"><path d="M0 -30 A24 24 0 0 1 24 -6 M0 18 A24 24 0 0 1 -24 -6" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".85"/></g>' +
      '<g class="spin-rev"><path d="M-14 -6 A14 14 0 0 1 14 -6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></g>' +
      '<path d="M-38 -34 l3 -7 l3 7 l-3 3z M34 -40 l3 -7 l3 7 l-3 3z M40 8 l2 -5 l2 5 l-2 2z" fill="#fff6b0" class="sparkle"/>' +
      '</g>';
  }

  var CRYSTAL_COLOR = { forest: 'blue', temple: 'purple', fortress: 'cyan', core: 'cyan' };
  function goal(type, theme, levelId) {
    switch (type) {
      case 'crystal': return crystal(levelId === 5 ? 'green' : CRYSTAL_COLOR[theme]);
      case 'battery': return battery();
      case 'robot': return robotFriend();
      case 'chest': return chest();
      case 'door': return door(theme);
      case 'key': return key();
      case 'ship': return ship();
      case 'core': return core();
      case 'portal': return portal();
      default: return crystal('blue');
    }
  }

  /* ---------- Decorações por mundo (centradas na casa) ---------- */
  var DECOR = {
    forest: [
      function tree(r) {
        var c1 = r > 0.5 ? '#2fbf71' : '#38c98a';
        return '<rect x="-6" y="4" width="12" height="30" rx="4" fill="#8a5a33" ' + SW + '/>' +
          '<circle cx="-14" cy="-6" r="17" fill="' + c1 + '" ' + SW + '/>' +
          '<circle cx="14" cy="-6" r="17" fill="' + c1 + '" ' + SW + '/>' +
          '<circle cx="0" cy="-22" r="21" fill="#4fd98f" ' + SW + '/>' +
          '<circle cx="-6" cy="-28" r="6" fill="#b8ffd8" opacity=".7"/>' +
          '<circle class="twinkle" cx="10" cy="-12" r="3.5" fill="#7ff9ff"/><circle class="twinkle d2" cx="-15" cy="-2" r="3" fill="#7ff9ff"/>';
      },
      function pine() {
        return '<rect x="-5" y="18" width="10" height="16" rx="3" fill="#7a4d2b" ' + SW + '/>' +
          '<path d="M0 -40 L24 0 H-24Z" fill="#1f9e6a" ' + SW + '/>' +
          '<path d="M0 -22 L30 22 H-30Z" fill="#23b077" ' + SW + '/>' +
          '<path d="M-8 -14 L0 -28" stroke="#9cf5c8" stroke-width="3" stroke-linecap="round"/>';
      },
      function bush() {
        return '<ellipse cx="0" cy="28" rx="30" ry="6" fill="#000" opacity=".15"/>' +
          '<circle cx="-14" cy="12" r="15" fill="#2ba866" ' + SW + '/><circle cx="14" cy="12" r="15" fill="#2ba866" ' + SW + '/>' +
          '<circle cx="0" cy="2" r="18" fill="#3cc47c" ' + SW + '/>' +
          '<circle cx="-6" cy="8" r="3.5" fill="#ff6b8b"/><circle cx="9" cy="0" r="3.5" fill="#ffd23f"/><circle cx="12" cy="16" r="3" fill="#ff6b8b"/>';
      },
      function rock() {
        return '<ellipse cx="0" cy="28" rx="30" ry="6" fill="#000" opacity=".15"/>' +
          '<path d="M-28 26 L-20 -4 L-2 -16 L18 -10 L28 26Z" fill="#9aa7bd" ' + SW + '/>' +
          '<path d="M-20 -4 L-2 -16 L18 -10 L6 2 Z" fill="#c3cede"/>' +
          '<path d="M-24 10 Q-10 4 4 10" stroke="#5fc77f" stroke-width="5" fill="none" stroke-linecap="round"/>';
      },
      function mushroom() {
        return '<rect x="-6" y="4" width="12" height="26" rx="5" fill="#fff1dc" ' + SW + '/>' +
          '<path d="M-26 6 Q-26 -26 0 -26 Q26 -26 26 6Z" fill="#8f5bff" ' + SW + '/>' +
          '<circle class="twinkle" cx="-10" cy="-8" r="4.5" fill="#7ff9ff"/><circle class="twinkle d2" cx="9" cy="-14" r="3.5" fill="#7ff9ff"/><circle cx="12" cy="-2" r="3" fill="#e5d6ff"/>' +
          '<rect x="18" y="16" width="7" height="14" rx="3" fill="#fff1dc" stroke="' + OL + '" stroke-width="2"/><path d="M12 18 Q12 6 21.5 6 Q31 6 31 18Z" fill="#ff8a2a" stroke="' + OL + '" stroke-width="2"/>';
      },
      function flowers() {
        return '<path d="M-20 30 Q-18 10 -14 4 M0 30 Q2 6 4 -4 M18 30 Q16 14 14 8" stroke="#1f8f55" stroke-width="3" fill="none"/>' +
          '<circle cx="-14" cy="2" r="7" fill="#ff6b8b" ' + SW + '/><circle cx="4" cy="-6" r="8" fill="#ffd23f" ' + SW + '/><circle cx="14" cy="6" r="6" fill="#7fb8ff" ' + SW + '/>' +
          '<circle cx="4" cy="-6" r="3" fill="#ff8a2a"/>';
      },
      function sprout() {
        return '<ellipse cx="0" cy="28" rx="24" ry="5" fill="#000" opacity=".12"/>' +
          '<rect x="-18" y="8" width="36" height="20" rx="6" fill="#6b7fae" ' + SW + '/>' +
          '<circle class="twinkle" cx="-8" cy="18" r="3" fill="#7ff9ff"/><circle cx="2" cy="18" r="3" fill="#3ddc84"/><circle cx="12" cy="18" r="3" fill="#ffd23f"/>' +
          '<path d="M0 8 Q-2 -12 -16 -20 Q-2 -22 2 -8 Q6 -26 22 -24 Q8 -14 4 8" fill="#3cc47c" ' + SW + '/>';
      }
    ],
    temple: [
      function pillar() {
        return '<ellipse cx="0" cy="30" rx="26" ry="6" fill="#000" opacity=".2"/>' +
          '<rect x="-22" y="20" width="44" height="12" rx="3" fill="#cdb6ff" ' + SW + '/>' +
          '<rect x="-15" y="-30" width="30" height="52" fill="#b49cf0" ' + SW + '/>' +
          '<path d="M-7 -28 V20 M2 -28 V20" stroke="#8a6fd1" stroke-width="3"/>' +
          '<rect x="-22" y="-40" width="44" height="12" rx="3" fill="#cdb6ff" ' + SW + '/>' +
          '<path d="M-12 -2 L-6 6 L-12 14" stroke="#ffd86b" stroke-width="3" fill="none" opacity=".9"/>';
      },
      function broken() {
        return '<ellipse cx="0" cy="30" rx="28" ry="6" fill="#000" opacity=".2"/>' +
          '<rect x="-22" y="20" width="44" height="12" rx="3" fill="#cdb6ff" ' + SW + '/>' +
          '<path d="M-15 21 V-4 L-6 -12 L2 -4 L9 -14 L15 -6 V21Z" fill="#b49cf0" ' + SW + '/>' +
          '<rect x="10" y="10" width="20" height="12" rx="3" fill="#a58be6" ' + SW + ' transform="rotate(18 20 16)"/>' +
          '<path d="M-24 14 Q-18 2 -10 8" stroke="#5fc77f" stroke-width="4" fill="none" stroke-linecap="round"/>';
      },
      function statue() {
        return '<ellipse cx="0" cy="30" rx="26" ry="6" fill="#000" opacity=".2"/>' +
          '<rect x="-20" y="16" width="40" height="15" rx="3" fill="#a58be6" ' + SW + '/>' +
          '<path d="M-12 16 L-8 -30 L0 -40 L8 -30 L12 16Z" fill="#8f75d8" ' + SW + '/>' +
          '<ellipse cx="0" cy="-12" rx="7" ry="5" fill="#1a1433"/><circle class="twinkle" cx="0" cy="-12" r="3" fill="#ffd86b"/>' +
          '<path d="M-6 2 H6 M-5 8 H5" stroke="#ffd86b" stroke-width="2.5" stroke-linecap="round"/>';
      },
      function brazier() {
        return '<ellipse cx="0" cy="30" rx="22" ry="5" fill="#000" opacity=".2"/>' +
          '<path d="M-6 30 L-3 4 H3 L6 30Z" fill="#8a6fd1" ' + SW + '/>' +
          '<path d="M-20 -2 H20 L14 8 H-14Z" fill="url(#g-gold)" ' + SW + '/>' +
          '<g class="flame"><path d="M0 -36 Q16 -18 10 -4 H-10 Q-16 -18 0 -36Z" fill="#ff8a2a" ' + SW + '/>' +
          '<path d="M0 -24 Q8 -14 5 -4 H-5 Q-8 -14 0 -24Z" fill="#ffe14d"/></g>';
      },
      function vase() {
        return '<ellipse cx="0" cy="30" rx="22" ry="5" fill="#000" opacity=".2"/>' +
          '<path d="M-8 -22 H8 V-16 Q22 -6 18 14 Q14 30 0 30 Q-14 30 -18 14 Q-22 -6 -8 -16Z" fill="#f0a92e" ' + SW + '/>' +
          '<path d="M-16 4 H16" stroke="#5b3f8f" stroke-width="4"/><path d="M-10 -2 L-4 4 L2 -2 L8 4" stroke="#fff3c4" stroke-width="2" fill="none"/>' +
          '<path d="M22 30 Q26 18 30 26" stroke="#5fc77f" stroke-width="4" fill="none" stroke-linecap="round"/>';
      },
      function crystals() {
        return '<ellipse cx="0" cy="30" rx="26" ry="5" fill="#000" opacity=".2"/>' +
          '<path d="M-6 30 L-14 -14 L-2 -30 L6 -10 L4 30Z" fill="url(#g-cry-purple)" ' + SW + '/>' +
          '<path d="M4 30 L12 -2 L22 8 L18 30Z" fill="url(#g-cry-purple)" ' + SW + '/>' +
          '<path d="M-6 30 L-22 4 L-16 30Z" fill="url(#g-cry-purple)" ' + SW + '/>' +
          '<path d="M-6 -16 L-2 -26" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
      },
      function rubble() {
        return '<rect x="-26" y="10" width="26" height="20" rx="3" fill="#a58be6" ' + SW + '/>' +
          '<rect x="0" y="14" width="24" height="16" rx="3" fill="#9479de" ' + SW + '/>' +
          '<rect x="-14" y="-8" width="24" height="18" rx="3" fill="#b49cf0" ' + SW + '/>' +
          '<path d="M-8 -2 L-2 2 L-8 6" stroke="#ffd86b" stroke-width="2.5" fill="none"/>';
      }
    ],
    fortress: [
      function server() {
        return '<ellipse cx="0" cy="32" rx="26" ry="5" fill="#000" opacity=".25"/>' +
          '<rect x="-20" y="-36" width="40" height="68" rx="5" fill="url(#g-metal)" ' + SW + '/>' +
          '<rect x="-14" y="-28" width="28" height="10" rx="2" fill="#0f1a36"/><rect x="-14" y="-12" width="28" height="10" rx="2" fill="#0f1a36"/><rect x="-14" y="4" width="28" height="10" rx="2" fill="#0f1a36"/>' +
          '<circle class="blink" cx="-8" cy="-23" r="2.5" fill="#3ef0ff"/><circle class="blink d2" cx="-1" cy="-7" r="2.5" fill="#3ddc84"/><circle class="blink d3" cx="6" cy="9" r="2.5" fill="#ff5fd2"/>' +
          '<path d="M-10 22 H10" stroke="#7ff9ff" stroke-width="3" stroke-linecap="round" opacity=".7"/>';
      },
      function pylon() {
        return '<ellipse cx="0" cy="32" rx="24" ry="5" fill="#000" opacity=".25"/>' +
          '<path d="M-18 32 L-8 -10 H8 L18 32Z" fill="url(#g-metal)" ' + SW + '/>' +
          '<path d="M-12 14 H12 M-9 0 H9" stroke="#7ff9ff" stroke-width="2.5" opacity=".7"/>' +
          '<circle cx="0" cy="-22" r="16" fill="url(#g-glow-cyan)" class="goal-glow"/>' +
          '<circle class="pulse" cx="0" cy="-22" r="8" fill="#7ff9ff" ' + SW + '/>';
      },
      function crate() {
        return '<ellipse cx="0" cy="30" rx="28" ry="5" fill="#000" opacity=".25"/>' +
          '<rect x="-26" y="-14" width="52" height="44" rx="5" fill="#46598c" ' + SW + '/>' +
          '<path d="M-26 -14 L26 30 M26 -14 L-26 30" stroke="#2f3e66" stroke-width="5"/>' +
          '<rect x="-26" y="-14" width="52" height="44" rx="5" fill="none" ' + SW + '/>' +
          '<rect x="-8" y="2" width="16" height="12" rx="2" fill="#ffd23f" ' + SW + '/>';
      },
      function antenna() {
        return '<ellipse cx="0" cy="32" rx="22" ry="5" fill="#000" opacity=".25"/>' +
          '<rect x="-16" y="18" width="32" height="14" rx="4" fill="url(#g-metal)" ' + SW + '/>' +
          '<path d="M0 18 V-26" stroke="' + OL + '" stroke-width="5"/><path d="M0 18 V-26" stroke="#9fb3d8" stroke-width="2.5"/>' +
          '<path d="M-18 -16 Q0 -40 18 -16" fill="none" stroke="#7ff9ff" stroke-width="3" class="blink"/>' +
          '<circle class="blink d2" cx="0" cy="-30" r="5" fill="#ff5f7e" ' + SW + '/>';
      },
      function terminal() {
        return '<ellipse cx="0" cy="32" rx="26" ry="5" fill="#000" opacity=".25"/>' +
          '<path d="M-24 32 L-20 6 H20 L24 32Z" fill="url(#g-metal)" ' + SW + '/>' +
          '<rect x="-22" y="-30" width="44" height="32" rx="5" fill="#0f1a36" ' + SW + '/>' +
          '<path d="M-14 -20 H6 M-14 -12 H12 M-14 -4 H0" stroke="#3ef0ff" stroke-width="3" stroke-linecap="round" class="blink"/>' +
          '<circle cx="12" cy="20" r="3" fill="#3ddc84"/>';
      },
      function vent() {
        return '<rect x="-30" y="-4" width="60" height="36" rx="6" fill="url(#g-metal)" ' + SW + '/>' +
          '<g class="spin" transform="translate(0 14)"><path d="M0 0 L0 -12 A12 12 0 0 1 10 -6Z M0 0 L10 6 A12 12 0 0 1 -2 12Z M0 0 L-10 6 A12 12 0 0 1 -10 -6Z" fill="#9fb3d8" stroke="' + OL + '" stroke-width="2"/></g>' +
          '<circle cx="0" cy="14" r="15" fill="none" stroke="' + OL + '" stroke-width="3"/>';
      }
    ],
    core: [
      function monolith() {
        return '<ellipse cx="0" cy="32" rx="22" ry="5" fill="#000" opacity=".3"/>' +
          '<path d="M-14 32 L-10 -36 L10 -36 L14 32Z" fill="#2a1a66" ' + SW + '/>' +
          '<path d="M-4 -24 V20 M4 -14 V24" stroke="#ffd86b" stroke-width="3" class="blink"/>';
      },
      function floatCrystal() {
        return '<ellipse cx="0" cy="32" rx="18" ry="4" fill="#000" opacity=".3"/>' +
          '<g class="goal-float"><path d="M0 -30 L14 -6 L0 18 L-14 -6Z" fill="url(#g-cry-purple)" ' + SW + '/>' +
          '<path d="M0 -30 V18 M-14 -6 H14" stroke="#fff" stroke-width="1.5" opacity=".6"/></g>';
      },
      function orb() {
        return '<ellipse cx="0" cy="32" rx="20" ry="4" fill="#000" opacity=".3"/>' +
          '<path d="M-14 32 L-8 10 H8 L14 32Z" fill="url(#g-gold)" ' + SW + '/>' +
          '<circle cx="0" cy="-6" r="16" fill="url(#g-core)" ' + SW + '/>';
      }
    ]
  };

  /* ---------- Terrenos ---------- */
  var GROUND = {
    forest: ['#3fae5a', '#43b55f'],
    temple: ['#4d3582', '#533a8b'],
    fortress: ['#16244d', '#1a2a57'],
    core: ['#1a0d40', '#1f1049']
  };

  function groundCell(theme, x, y) {
    var c = GROUND[theme][(x + y) % 2];
    var X = x * 100, Y = y * 100;
    var s = '<rect x="' + X + '" y="' + Y + '" width="100" height="100" fill="' + c + '"/>';
    var r = rnd(x, y, 7);
    if (theme === 'forest') {
      if (r < 0.5) s += '<path d="M' + (X + 22) + ' ' + (Y + 30) + ' l4 -8 l4 8 M' + (X + 70) + ' ' + (Y + 76) + ' l4 -8 l4 8" stroke="#2c8f47" stroke-width="3" fill="none" stroke-linecap="round"/>';
    } else if (theme === 'temple') {
      s += '<path d="M' + X + ' ' + (Y + 50) + ' H' + (X + 100) + ' M' + (X + (y % 2 ? 30 : 70)) + ' ' + Y + ' V' + (Y + 50) + ' M' + (X + (y % 2 ? 70 : 30)) + ' ' + (Y + 50) + ' V' + (Y + 100) + '" stroke="#3d2970" stroke-width="3"/>';
    } else if (theme === 'fortress') {
      s += '<rect x="' + (X + 6) + '" y="' + (Y + 6) + '" width="88" height="88" rx="6" fill="none" stroke="#24366b" stroke-width="3"/>' +
        '<circle cx="' + (X + 14) + '" cy="' + (Y + 14) + '" r="2.5" fill="#2c4280"/><circle cx="' + (X + 86) + '" cy="' + (Y + 86) + '" r="2.5" fill="#2c4280"/>';
    } else {
      s += '<path d="M' + (X + 50) + ' ' + (Y + 14) + ' L' + (X + 81) + ' ' + (Y + 32) + ' V' + (Y + 68) + ' L' + (X + 50) + ' ' + (Y + 86) + ' L' + (X + 19) + ' ' + (Y + 68) + ' V' + (Y + 32) + 'Z" fill="none" stroke="#3b2287" stroke-width="3"/>';
      if (r < 0.6) s += '<circle class="twinkle' + (r < 0.3 ? ' d2' : '') + '" cx="' + (X + 20 + r * 60) + '" cy="' + (Y + 30 + r * 40) + '" r="2.4" fill="#fff"/>';
    }
    return s;
  }

  function pathTile(theme, x, y, kind) {
    var X = x * 100, Y = y * 100;
    var top = { forest: 'url(#g-path-forest)', temple: 'url(#g-path-temple)', fortress: 'url(#g-path-fortress)', core: 'url(#g-path-core)' }[theme];
    var edge = { forest: '#b98d4f', temple: '#a8792a', fortress: '#4a6ea3', core: '#c98a1c' }[theme];
    var s = '<rect x="' + (X + 4) + '" y="' + (Y + 10) + '" width="92" height="88" rx="14" fill="' + edge + '"/>' +
      '<rect class="tile" data-x="' + x + '" data-y="' + y + '" x="' + (X + 4) + '" y="' + (Y + 3) + '" width="92" height="88" rx="14" fill="' + top + '" stroke="' + OL + '" stroke-opacity=".35" stroke-width="2"/>';
    var r = rnd(x, y, 3);
    if (theme === 'forest') {
      s += '<circle cx="' + (X + 24 + r * 20) + '" cy="' + (Y + 28) + '" r="4" fill="#d9b57a"/><circle cx="' + (X + 70 - r * 16) + '" cy="' + (Y + 66) + '" r="5" fill="#d9b57a"/><circle cx="' + (X + 60) + '" cy="' + (Y + 30 + r * 10) + '" r="2.5" fill="#c9a066"/>';
    } else if (theme === 'temple') {
      s += '<rect x="' + (X + 20) + '" y="' + (Y + 19) + '" width="60" height="56" rx="6" fill="none" stroke="#c9963a" stroke-width="3" opacity=".55"/>' +
        '<circle cx="' + (X + 50) + '" cy="' + (Y + 47) + '" r="6" fill="none" stroke="#c9963a" stroke-width="3" opacity=".5"/>';
    } else if (theme === 'fortress') {
      s += '<path d="M' + (X + 16) + ' ' + (Y + 47) + ' H' + (X + 38) + ' L' + (X + 46) + ' ' + (Y + 30) + ' H' + (X + 84) + '" stroke="#3ab8ff" stroke-width="3" fill="none" opacity=".55"/>' +
        '<circle cx="' + (X + 16) + '" cy="' + (Y + 47) + '" r="4" fill="#3ab8ff" opacity=".7"/><circle cx="' + (X + 84) + '" cy="' + (Y + 30) + '" r="4" fill="#3ab8ff" opacity=".7"/>';
    } else {
      s += '<path d="M' + (X + 50) + ' ' + (Y + 17) + ' L' + (X + 76) + ' ' + (Y + 32) + ' V' + (Y + 62) + ' L' + (X + 50) + ' ' + (Y + 77) + ' L' + (X + 24) + ' ' + (Y + 62) + ' V' + (Y + 32) + 'Z" fill="none" stroke="#e39a1e" stroke-width="3" opacity=".6"/>';
    }
    if (kind === 'D') {
      var col = theme === 'fortress' ? '#4f6aa8' : '#8d6fd1';
      s += '<g class="doorway"><rect x="' + (X + 2) + '" y="' + (Y - 18) + '" width="14" height="96" rx="4" fill="' + col + '" ' + SW + '/>' +
        '<rect x="' + (X + 84) + '" y="' + (Y - 18) + '" width="14" height="96" rx="4" fill="' + col + '" ' + SW + '/>' +
        '<rect x="' + (X - 2) + '" y="' + (Y - 28) + '" width="104" height="16" rx="5" fill="url(#g-gold)" ' + SW + '/>' +
        '<circle cx="' + (X + 50) + '" cy="' + (Y - 20) + '" r="4" fill="#5b3f8f"/></g>';
    }
    return s;
  }

  function waterCell(theme, x, y) {
    var X = x * 100, Y = y * 100;
    var r = rnd(x, y, 11);
    if (theme === 'forest') {
      var s = '<rect x="' + X + '" y="' + Y + '" width="100" height="100" fill="url(#g-water)"/>' +
        '<g class="wave"><path d="M' + (X + 10) + ' ' + (Y + 34) + ' q10 -8 20 0 t20 0 M' + (X + 46) + ' ' + (Y + 70) + ' q10 -8 20 0 t20 0" stroke="#bfe8ff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".8"/></g>';
      if (r < 0.22) s += '<ellipse cx="' + (X + 30 + r * 100) + '" cy="' + (Y + 56) + '" rx="13" ry="8" fill="#3cc47c" ' + SW + '/><circle cx="' + (X + 33 + r * 100) + '" cy="' + (Y + 52) + '" r="3.5" fill="#ff6b8b"/>';
      return s;
    }
    if (theme === 'temple') {
      return '<rect x="' + X + '" y="' + Y + '" width="100" height="100" fill="url(#g-abyss)"/>' +
        '<circle class="twinkle" cx="' + (X + 20 + r * 60) + '" cy="' + (Y + 30) + '" r="2.5" fill="#ffd86b"/><circle class="twinkle d2" cx="' + (X + 70 - r * 40) + '" cy="' + (Y + 72) + '" r="2" fill="#ffd86b"/>';
    }
    return '<rect x="' + X + '" y="' + Y + '" width="100" height="100" fill="url(#g-pit)"/>' +
      '<path class="blink" d="M' + X + ' ' + (Y + 25) + ' H' + (X + 100) + ' M' + X + ' ' + (Y + 50) + ' H' + (X + 100) + ' M' + X + ' ' + (Y + 75) + ' H' + (X + 100) + '" stroke="#ff5fd2" stroke-width="2" opacity=".55"/>';
  }

  function bridgeCell(x, y) {
    var X = x * 100, Y = y * 100;
    var s = waterCell('forest', x, y).replace(/<ellipse[^>]*#3cc47c[^>]*\/><circle[^>]*\/>/, '');
    s += '<rect x="' + (X + 8) + '" y="' + Y + '" width="84" height="100" fill="#8a5a33" stroke="' + OL + '" stroke-width="3"/>';
    for (var i = 0; i < 5; i++) {
      s += '<rect class="tile" data-x="' + x + '" data-y="' + y + '" x="' + (X + 4) + '" y="' + (Y + 3 + i * 19.5) + '" width="92" height="16" rx="4" fill="' + (i % 2 ? '#c98d52' : '#d99a5c') + '" stroke="' + OL + '" stroke-width="2.5"/>';
    }
    return s;
  }

  function laserCell(x, y) {
    var X = x * 100, Y = y * 100;
    return '<rect x="' + X + '" y="' + Y + '" width="100" height="100" fill="#1a1440"/>' +
      '<rect x="' + (X + 4) + '" y="' + (Y + 10) + '" width="12" height="82" rx="4" fill="url(#g-metal)" ' + SW + '/>' +
      '<rect x="' + (X + 84) + '" y="' + (Y + 10) + '" width="12" height="82" rx="4" fill="url(#g-metal)" ' + SW + '/>' +
      '<g class="laser"><path d="M' + (X + 16) + ' ' + (Y + 28) + ' H' + (X + 84) + ' M' + (X + 16) + ' ' + (Y + 50) + ' H' + (X + 84) + ' M' + (X + 16) + ' ' + (Y + 72) + ' H' + (X + 84) + '" stroke="#ff3b6b" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M' + (X + 16) + ' ' + (Y + 28) + ' H' + (X + 84) + ' M' + (X + 16) + ' ' + (Y + 50) + ' H' + (X + 84) + ' M' + (X + 16) + ' ' + (Y + 72) + ' H' + (X + 84) + '" stroke="#ffd1dc" stroke-width="1.5"/></g>';
  }

  function decorFor(theme, x, y, levelId) {
    var list = DECOR[theme];
    var r = rnd(x, y, levelId);
    if (r < 0.3) return '';
    var fn = list[Math.floor(rnd(y, x, levelId + 5) * list.length) % list.length];
    var sc = 0.78 + rnd(x + 3, y, levelId) * 0.14;
    return '<g class="decor" transform="translate(' + (x * 100 + 50) + ' ' + (y * 100 + 52) + ') scale(' + sc.toFixed(2) + ')">' + fn(r) + '</g>';
  }

  /* ---------- Cena da tela inicial ---------- */
  function titleScene() {
    var stars = '';
    for (var i = 0; i < 40; i++) {
      stars += '<circle class="twinkle' + (i % 3 ? ' d2' : '') + '" cx="' + Math.round(rnd(i, 1, 9) * 1600) + '" cy="' + Math.round(rnd(i, 2, 9) * 420) + '" r="' + (1 + rnd(i, 3, 9) * 2).toFixed(1) + '" fill="#fff" opacity="' + (0.4 + rnd(i, 4, 9) * 0.6).toFixed(2) + '"/>';
    }
    return '<svg class="title-scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + defs() +
      '<defs><linearGradient id="t-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1440"/><stop offset=".55" stop-color="#29226e"/><stop offset="1" stop-color="#5a2f8f"/></linearGradient>' +
      '<linearGradient id="t-hill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f8a6a"/><stop offset="1" stop-color="#0f4d47"/></linearGradient>' +
      '<linearGradient id="t-hill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fbf71"/><stop offset="1" stop-color="#17795a"/></linearGradient></defs>' +
      '<rect width="1600" height="900" fill="url(#t-sky)"/>' + stars +
      '<circle cx="1290" cy="170" r="70" fill="#ffe9a8" opacity=".95"/><circle cx="1290" cy="170" r="120" fill="url(#g-glow)" opacity=".5"/>' +
      // Fortaleza ao fundo
      '<g class="far" opacity=".95"><path d="M1060 640 V360 H1110 V300 H1150 V360 H1200 V250 H1260 V360 H1310 V320 H1350 V640Z" fill="#1c2a66" stroke="' + OL + '" stroke-width="4"/>' +
      '<path d="M1215 270 H1245 M1215 300 H1245 M1120 330 H1140" stroke="#3ef0ff" stroke-width="5" class="blink"/>' +
      '<path d="M1230 250 V200" stroke="' + OL + '" stroke-width="5"/><circle class="pulse" cx="1230" cy="192" r="10" fill="#7ff9ff"/></g>' +
      // Templo ao fundo
      '<g class="far"><path d="M300 640 V420 L420 340 L540 420 V640Z" fill="#4d3582" stroke="' + OL + '" stroke-width="4"/>' +
      '<rect x="330" y="440" width="26" height="200" fill="#7d62bd" stroke="' + OL + '" stroke-width="3"/><rect x="484" y="440" width="26" height="200" fill="#7d62bd" stroke="' + OL + '" stroke-width="3"/>' +
      '<path d="M390 640 V500 Q420 470 450 500 V640Z" fill="#ffd86b" opacity=".8" class="goal-glow"/><circle cx="420" cy="390" r="12" fill="#ffd86b"/></g>' +
      // Colinas
      '<path d="M0 640 Q250 540 520 620 T1040 600 T1600 590 V900 H0Z" fill="url(#t-hill1)"/>' +
      '<path d="M0 720 Q300 640 640 700 T1300 690 T1600 680 V900 H0Z" fill="url(#t-hill2)" stroke="' + OL + '" stroke-width="4"/>' +
      // Árvores
      '<g transform="translate(150 700) scale(1.6)">' + DECOR.forest[0](0.2) + '</g>' +
      '<g transform="translate(1480 700) scale(1.5)">' + DECOR.forest[1]() + '</g>' +
      '<g transform="translate(1360 735) scale(1.2)">' + DECOR.forest[2]() + '</g>' +
      '<g transform="translate(270 760) scale(1.1)">' + DECOR.forest[4]() + '</g>' +
      // Trilha de blocos
      '<g opacity=".95"><rect x="560" y="770" width="120" height="44" rx="12" fill="#2f7df6" stroke="' + OL + '" stroke-width="4"/>' +
      '<rect x="700" y="770" width="120" height="44" rx="12" fill="#22a55a" stroke="' + OL + '" stroke-width="4"/>' +
      '<rect x="840" y="770" width="120" height="44" rx="12" fill="#f07a1a" stroke="' + OL + '" stroke-width="4"/>' +
      '<rect x="980" y="770" width="120" height="44" rx="12" fill="#8b5cf6" stroke="' + OL + '" stroke-width="4"/>' +
      '<path d="M620 780 l12 12 h-7 v12 h-10 v-12 h-7z" fill="#fff"/>' +
      '<path d="M772 806 v-10 a6 6 0 0 0 -6 -6 h-6 v-6 l-10 10 l10 10 v-6 h6 v8z" fill="#fff"/>' +
      '<path d="M888 806 v-10 a6 6 0 0 1 6 -6 h6 v-6 l10 10 l-10 10 v-6 h-6 v8z" fill="#fff"/>' +
      '<path d="M1030 784 h14 v-5 l8 8 l-8 8 v-5 h-14 a3 3 0 0 0 -3 3 v3 h-5 v-3 a8 8 0 0 1 8 -8z" fill="#fff"/></g>' +
      '<g transform="translate(90 560) scale(1.1)">' + crystal('cyan') + '</g>' +
      '</svg>';
  }

  function heroBadge(size) {
    return '<svg viewBox="-50 -78 100 122" width="' + (size || 60) + '" height="' + Math.round((size || 60) * 1.22) + '" class="hero-badge" aria-hidden="true">' + defs() +
      '<g class="hero" data-dir="S">' + hero() + '</g></svg>';
  }

  CQ.Art = {
    OL: OL, defs: defs, injectDefs: injectDefs, hero: hero, heroArrow: heroArrow, heroBadge: heroBadge, goal: goal,
    groundCell: groundCell, pathTile: pathTile, waterCell: waterCell, bridgeCell: bridgeCell, laserCell: laserCell,
    decorFor: decorFor, titleScene: titleScene, rnd: rnd, DECOR: DECOR
  };
})(typeof window !== 'undefined' ? window : globalThis);
