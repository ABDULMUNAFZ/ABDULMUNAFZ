// A small puffy crab of our own that perches on the footer buttons.
// back(): legs and body, drawn before the button. front(): claws and eyes
// gripping the button's top edge, drawn after it. Origin = middle of the edge.

const SHELL = "#FF5A2A";
const SHELL_DARK = "#B8321A";

export const CRAB_CSS = `
.cr-peek{animation:crPeek 4.8s ease-in-out infinite}
@keyframes crPeek{0%,100%{transform:translateY(0)}45%,55%{transform:translateY(-4px)}}
.cr-eye{animation:crBlink 5s infinite;transform-box:fill-box;transform-origin:center}
@keyframes crBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
.cr-look{animation:crLook 6s ease-in-out infinite}
@keyframes crLook{0%,30%,100%{transform:translateX(0)}40%,60%{transform:translateX(-1.6px)}70%,90%{transform:translateX(1.6px)}}
.cr-tapL{animation:crTap 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:80% 20%}
.cr-tapR{animation:crTap 2.4s ease-in-out infinite .6s;transform-box:fill-box;transform-origin:20% 20%}
@keyframes crTap{0%,70%,100%{transform:rotate(0)}80%{transform:rotate(-9deg)}90%{transform:rotate(4deg)}}
.cr-wave{animation:crWave 1.6s ease-in-out infinite;transform-box:fill-box;transform-origin:20% 90%}
@keyframes crWave{0%,100%{transform:rotate(0)}50%{transform:rotate(-26deg)}}
.cr-hop{animation:crHop 1.8s cubic-bezier(.3,0,.3,1) infinite}
@keyframes crHop{0%,60%,100%{transform:translateY(0)}75%{transform:translateY(-9px)}}
.cr-pop{animation:crPop 1.8s ease-out infinite;opacity:0}
@keyframes crPop{0%,70%{opacity:0}78%,92%{opacity:1}100%{opacity:0}}
`;

const claw = (sx) =>
  `<path d="M${sx * 20} -10 C${sx * 26} -4 ${sx * 27} 2 ${sx * 24} 7" stroke="${SHELL}" stroke-width="5.5" fill="none" stroke-linecap="round"/>` +
  `<ellipse cx="${sx * 24}" cy="11" rx="9" ry="7.2" fill="${SHELL}"/>` +
  `<ellipse cx="${sx * 18.5}" cy="13.5" rx="4.2" ry="3.4" fill="${SHELL}"/>` +
  `<path d="M${sx * 21.5} 8.5 L${sx * 18} 12" stroke="${SHELL_DARK}" stroke-width="1.2" stroke-linecap="round"/>`;

export function crab({ x, y, s = 1, pose = "peek" }) {
  const legs = [-1, 1]
    .map((sx) =>
      [0, 1, 2]
        .map((q) => `<path d="M${sx * (22 + q * 3)} ${-14 + q * 3} q${sx * 12} -6 ${sx * (17 + q * 2)} ${10 + q * 2}" stroke="${SHELL_DARK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`)
        .join(""),
    )
    .join("");
  const eyes = [-1, 1]
    .map(
      (sx) =>
        `<rect x="${sx * 9 - 1.6}" y="-35" width="3.2" height="14" rx="1.6" fill="${SHELL}"/>` +
        `<g class="cr-eye"><circle cx="${sx * 9}" cy="-37" r="5.6" fill="#140D0A"/><g class="cr-look"><circle cx="${sx * 9 - 1.6}" cy="-38.8" r="1.8" fill="#fff"/></g></g>`,
    )
    .join("");
  const body =
    `<ellipse cx="0" cy="-12" rx="31" ry="17" fill="${SHELL}"/>` +
    `<ellipse cx="-9" cy="-19" rx="7" ry="3.4" fill="#FF8A5C" opacity=".8"/><ellipse cx="9" cy="-19" rx="7" ry="3.4" fill="#FF8A5C" opacity=".8"/>` +
    `<path d="M-7 -7 q7 4 14 0" stroke="${SHELL_DARK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  const wrap = (cls, inner) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}">${inner}</g></g>`;
  const back = wrap(pose === "hop" ? "cr-hop" : "cr-peek", `<g filter="url(#puff)">${legs}${body}${eyes}</g>`);
  let front;
  if (pose === "wave") front = wrap("cr-peek", `<g filter="url(#puff)"><g class="cr-tapL">${claw(-1)}</g><g class="cr-wave"><g transform="translate(0 -22)">${claw(1)}</g></g></g>`);
  else front = wrap(pose === "hop" ? "cr-hop" : "cr-peek", `<g filter="url(#puff)"><g class="cr-tapL">${claw(-1)}</g><g class="cr-tapR">${claw(1)}</g></g>`);
  const pop =
    pose === "hop"
      ? `<g class="cr-pop" transform="translate(${x} ${y - 52 * s})" stroke="#F4ECDF" stroke-width="1.8" stroke-linecap="round"><path d="M-12 -2l-5 -6M0 -6v-8M12 -2l5 -6"/></g>`
      : "";
  return { back, front: front + pop };
}
