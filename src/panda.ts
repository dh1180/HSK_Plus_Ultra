// Original vector master for the home scene, completion illustration and launcher.
// Keep the face identical across sizes. All visible shapes are local paths.
const ink = '#202522';
const white = '#FFFEF8';
const red = '#F35132';
const gold = '#FFDA50';

const head = (happy: boolean) => `
  <path fill="#C03723" d="M140 48q23-18 51-5l-15 4 6 12q-18-9-42-3"/>
  <path fill="${red}" d="M139 50q17-3 35-25l-2 15 10-2q-16 18-43 19"/>
  <circle cx="57" cy="39" r="21" fill="${ink}"/>
  <circle cx="137" cy="36" r="22" fill="${ink}"/>
  <path fill="${white}" d="M33 86C35 48 58 24 96 24c39 0 61 25 64 58 4 33-27 46-65 46-34 0-65-10-62-42"/>
  <path fill="#E5E0CF" d="M35 99q16 21 62 21 44 0 62-24-9 33-65 33-48-1-59-30"/>
  <path fill="${red}" d="M38 61q5-12 12-20 47-15 99 1 9 11 11 23-59-21-122-4"/>
  <path fill="#CE3622" d="M39 59q54-16 120 3l1 3q-64-19-122-4"/>
  <path fill="${gold}" d="M123 40l6 1-1 5 5 1-1 5-5-1-1 5-5-1 1-5-5-1 1-5 5 1z"/>
  <g fill="${ink}">
    <path d="M49 79c4-11 14-17 23-13 10 4 11 16 3 26-7 10-19 11-25 4-4-4-4-11-1-17"/>
    <path d="M109 70c8-11 24-4 30 9s-1 24-13 22c-12-2-24-20-17-31"/>
  </g>
  ${happy ? `<path d="M55 84q7-12 16-2m44 1q6-12 15 1" stroke="${white}" stroke-width="4.8" stroke-linecap="round" fill="none"/>`
    : `<g fill="${white}"><ellipse cx="67" cy="82" rx="7.4" ry="8.3"/><ellipse cx="119" cy="83" rx="7.4" ry="8.3"/></g>
       <g fill="${ink}"><circle cx="68" cy="84" r="4.8"/><circle cx="118" cy="85" r="4.8"/></g>
       <path d="M63 63l12 5m36 1 12-5" stroke="${ink}" stroke-width="4.3" stroke-linecap="round"/>`}
  <path fill="${ink}" d="M86 89c1-3 13-3 15 0 1 2-4 7-7 7s-9-5-8-7"/>
  <path d="M85 98q9 10 18 0" fill="none" stroke="${ink}" stroke-width="3.7" stroke-linecap="round"/>
  <ellipse cx="53" cy="103" rx="8" ry="4" fill="#FFA184"/>
  <ellipse cx="134" cy="105" rx="9" ry="4" fill="#FFA184"/>
`;

const book = `
  <path d="M42 119Q34 133 43 156L148 157Q154 132 145 119Z" fill="${ink}"/>
  <g transform="rotate(-5 90 134)">
    <path d="M32 104Q54 98 87 116 112 102 145 106L140 147 91 157 39 145Z" fill="#FDFBF1" stroke="#E2DCC6" stroke-width="3"/>
    <path d="M24 110Q56 106 88 118L91 164Q68 153 33 153Z" fill="#188266"/>
    <path d="M88 118Q115 108 151 112L142 155Q113 154 91 164Z" fill="#075B4C"/>
    <path d="M88 119 91 162" stroke="#25483C" stroke-width="5"/>
    <path d="M117 111v16l5-4 5 4 2-17z" fill="${gold}"/>
    <path d="M56 122q-3 13 10 18-1-13-10-18m10 16q1-12 12-13-2 11-12 13" fill="#ACDEBD"/>
    <path d="M68 144l-6-14" stroke="#ACDEBD" stroke-width="2" />
    <path d="M27 124q8-6 16 4c12 12-1 24-13 15-8-6-9-15-3-19" fill="${ink}"/>
    <path d="M35 140l-4-5" stroke="#656A61" stroke-width="2" stroke-linecap="round"/>
    <g transform="rotate(25 151 126)">
      <path d="M145 84h12v52l-6 13-6-13Z" fill="#F5AD23"/>
      <path d="M145 84h6v52h-6Z" fill="${gold}"/>
      <path d="M145 136h12l-6 13Z" fill="#FFDABA"/>
      <path d="M148 142h6l-3 7Z" fill="${ink}"/>
      <rect x="145" y="78" width="12" height="11" rx="3" fill="#F56546"/>
      <path d="M145 87h12v6h-12z" fill="#FFF1CE"/>
    </g>
    <path d="M137 126c9-7 18-4 18 3 1 10-10 20-19 16-9-4-6-14 1-19" fill="${ink}"/>
    <path d="M136 136q1-4 4-5" stroke="#656A61" stroke-width="2" stroke-linecap="round" fill="none"/>
  </g>
`;

const ribbon = `
  <path fill="${ink}" d="M38 112Q6 81 11 67q12-13 23 3L57 111l80 2 22-47c13-16 33-5 24 14l-34 41 3 26H41Z"/>
  <ellipse cx="97" cy="134" rx="41" ry="21" fill="${white}"/>
  <path d="M32 122Q99 144 161 118l-1 28q-61 25-123 2z" fill="${red}"/>
  <path d="M85 140l8 7 14-12" fill="none" stroke="${white}" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/>
  <path d="M4 29l9 14m9-33 5 18m161-13-9 13" stroke="#F6B421" stroke-width="6" stroke-linecap="round"/>
  <path fill="#17866C" d="M14 104l9 4-6 12-9-4m159 9 10-7 6 11-11 6"/>
`;

function vector(body: string, box: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`;
}

export const reading = vector(`
  <ellipse cx="99" cy="158" rx="77" ry="7" fill="#CF8B0A" opacity=".23"/>
  <path d="M32 55 20 45M28 67l-16-4M42 45l-7-14" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g transform="rotate(6 96 88)">${head(false)}</g>
  ${book}`, '2 0 200 170');

export const celebrating = vector(`<circle cx="97" cy="89" r="77" fill="#FFF1A8"/>
  ${ribbon}<g transform="translate(7 -2) rotate(-6 90 87) scale(.91)">${head(true)}</g>`, '0 0 194 170');

export function launcher(kind: 'store' | 'adaptive' | 'splash') {
  const background = kind === 'store' ? '<rect width="1024" height="1024" fill="' + gold + '"/>' : '';
  const scale = kind === 'adaptive' ? 3.75 : 5.35;
  return vector(`${background}<g transform="translate(482 525) rotate(-7) scale(${scale}) translate(-96 -73)">${head(false)}</g>`, '0 0 1024 1024');
}
