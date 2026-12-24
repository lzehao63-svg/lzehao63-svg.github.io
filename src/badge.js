// Collectible drawn at 370×500. Its portrait is a dedicated transparent render
// of the site's LEEZY rig. No game art, team crests or fictional ratings.
let sequence = 0;
const lines = (count, build) => Array.from({ length: count }, (_, i) => build(i)).join('');
const rim =
  'M185 5 L318 22 365 59 V143 L356 154 365 166 V370 L351 412 313 449 185 495 57 449 19 412 5 370 V166 L14 154 5 143 V59 L52 22Z';
const arc = lines(29, (i) => `M${-178 + 8 * i} 380Q${158 + 7 * i} ${182 - 6 * i} 446 ${-166 + 8 * i}`);
const flecks = lines(
  64,
  (i) =>
    `<circle cx="${(38 + i * 163.37) % 370}" cy="${(3.6 * i * i + 27) % 467}" r="${0.45 + (i % 5) * 0.19}" opacity="${0.23 + (i % 7) * 0.087}"/>`,
);

export function badge(lang = 0) {
  const id = 'foil' + ++sequence;
  const label = lang ? 'LEEZY 10 · Li Zehao · AI Product Manager' : 'LEEZY 10 · 李泽昊 · AI 产品经理';
  return `<div class="badge" role="img" aria-label="${label}">
 <svg class="badge-print" viewBox="0 0 370 500" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <path id="QQedge" d="${rim}"/>
 <clipPath id="QQcut"><use href="#QQedge"/></clipPath>
 <linearGradient id="QQmetal" x2=".78" y2="1">
 <stop stop-color="#6a4214"/><stop offset=".13" stop-color="#fff5be"/>
 <stop offset=".23" stop-color="#a26a2c"/><stop offset=".34" stop-color="#eed18a"/>
 <stop offset=".46" stop-color="#fff5cc"/><stop offset=".51" stop-color="#ac6c2c"/>
 <stop offset=".67" stop-color="#fce5a0"/><stop offset=".77" stop-color="#956132"/>
 <stop offset=".9" stop-color="#fbe59f"/><stop offset="1" stop-color="#73411d"/>
 </linearGradient>
 <linearGradient id="QQtitle" x1="0" y1="0" x2=".22" y2="1">
 <stop stop-color="#fffae4"/><stop offset=".42" stop-color="#ffedb8"/><stop offset=".49" stop-color="#f3c973"/><stop offset="1" stop-color="#d39747"/>
 </linearGradient>
 <radialGradient id="QQsun" cx=".61" cy=".4" r=".62">
 <stop stop-color="#fff6be"/><stop offset=".26" stop-color="#d29b52"/><stop offset=".51" stop-color="#584225"/>
 <stop offset=".8" stop-color="#1b1d1d"/><stop offset="1" stop-color="#0d1217"/>
 </radialGradient>
 <linearGradient id="QQblack" x2="0" y2="1">
 <stop stop-color="#090d13" stop-opacity="0"/><stop offset=".23" stop-color="#090d13" stop-opacity=".85"/>
 <stop offset=".58" stop-color="#0b0f14"/><stop offset="1" stop-color="#171715"/>
 </linearGradient>
 <pattern id="QQink" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
 <path stroke="#efce88" opacity=".23" stroke-width=".7" d="M0 0V5"/>
 </pattern>
 <linearGradient id="QQfilm">
 <stop stop-color="#ffead0" stop-opacity="0"/><stop offset=".35" stop-color="#ffdfaa" stop-opacity=".12"/>
 <stop offset=".45" stop-color="#fffceb" stop-opacity=".33"/><stop offset=".46" stop-color="#fff4e1" stop-opacity=".08"/>
 <stop offset=".54" stop-color="#e2f3ff" stop-opacity=".17"/><stop offset="1" stop-color="#fff2ce" stop-opacity="0"/>
 </linearGradient>
 </defs>
 <use href="#QQedge" fill="#111215" stroke="url(#QQmetal)" stroke-width="9" stroke-linejoin="round"/>
 <g clip-path="url(#QQcut)">
 <path fill="url(#QQsun)" d="M0 0H370V500H0z"/>
 <path fill="url(#QQink)" d="M0 0H370V500H0z"/>
 <g stroke="url(#QQmetal)" fill="none" opacity=".6">
 <path d="${arc}" stroke-width=".7"/>
 <path d="${arc}" stroke-width=".62" transform="translate(370 0) scale(-1 1)" opacity=".43"/>
 <circle cx="212" cy="195" r="147" stroke-dasharray="1,4" stroke-width="7"/>
 <circle cx="212" cy="195" r="155" stroke-width="1.2"/>
 <circle cx="212" cy="195" r="141" stroke-width=".5"/>
 </g>
 <path fill="#0b0d11" opacity=".88" d="M0 0H151L91 212 0 290Z"/>
 <path fill="url(#QQmetal)" d="M134 0H139L98 139Z M0 255L77 187 0 267Z M185 0H370V184L275 39Z" opacity=".72"/>
 <g fill="#ffeec3">${flecks}</g>
 <g class="badge-type" text-anchor="middle" fill="url(#QQtitle)">
 <text x="70" y="134" font-size="80" transform="translate(11 0) skewX(-6)">10</text>
 <path d="M43 148H95L94 150H42Z"/>
 <text x="68" y="178" font-size="21" letter-spacing="1">AI PM</text>
 </g>
 <image href="./assets/player19.webp" x="0" y="29" width="456" height="557" preserveAspectRatio="xMidYMid meet"/>
 <rect x="0" y="274" width="370" height="226" fill="url(#QQblack)"/>
 <g fill="url(#QQmetal)">
 <path d="M0 223L40 338 0 312Z M370 215L328 339 370 313Z M0 303L111 447 0 397Z M370 303L259 447 370 397Z"/>
 <path d="M0 262L69 367 0 303Z M370 262L301 367 370 303Z" opacity=".52"/>
 <path d="M0 302L81 420 185 489 289 420 370 302 370 500H0Z" opacity=".45"/>
 <path d="M60 434L185 483 310 434 185 488Z"/>
 <path d="M76 388H293L282 390H87Z"/>
 </g>
 <g text-anchor="middle">
 <text class="badge-type" x="185" y="373" font-size="75" letter-spacing="2.6" transform="translate(43 0) skewX(-7)" fill="url(#QQtitle)">LEEZY</text>
 <text x="185" y="418" font-weight="650" font-size="18.4" letter-spacing="${lang ? 0.8 : 1.15}" fill="#fff4d3">${lang ? 'LI ZEHAO  ·  AI PM' : '李泽昊  ·  AI 产品经理'}</text>
 </g>
 <image href="./assets/mark.svg" x="157" y="435" width="56" height="20"/>
 <g fill="none" stroke="url(#QQmetal)">
 <use href="#QQedge" stroke-width="11"/>
 <use href="#QQedge" stroke-width="5" stroke="#231e1a"/>
 <use href="#QQedge" stroke-width="2"/>
 <use href="#QQedge" transform="translate(9.25 12.5) scale(.95)" stroke-width=".85"/>
 </g>
 <g class="badge-light" style="mix-blend-mode:screen"><rect x="-87" y="-5" width="182" height="515" fill="url(#QQfilm)" transform="skewX(-20)"/></g>
 </g></svg></div>`.replaceAll('QQ', id);
}
export function tiltBadge(element, t) {
  const x = Math.max(0, Math.min(1, t)) - 0.5;
  const sheet = element.querySelector('.badge-print');
  sheet.style.transform = `perspective(980px) translateY(${x * x * 8}%) rotateY(${x * 22 + x ** 3 * 210}deg) rotateX(${1 - x * x * 18}deg) rotateZ(${x * 5 - 2}deg)`;
  element.querySelector('.badge-light').style.transform = `translateX(${87 + x * 235}%)`;
}
