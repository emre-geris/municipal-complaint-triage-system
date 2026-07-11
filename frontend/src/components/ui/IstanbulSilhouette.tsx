import type { CSSProperties } from 'react'

/**
 * Istanbul skyline silhouette (1440x220) from the prototype, verbatim.
 * Used at the bottom of the landing hero and the auth split panels; the
 * root style differs per usage site, so callers pass the prototype style.
 * Gull/window animations rely on keyframes defined in styles/base.css.
 */
export function IstanbulSilhouette({ style }: { style?: CSSProperties }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax meet" style={style}>
      {/* gulls */}
    <g fill="none" stroke="#9FC0C0" strokeLinecap="round">
      <path d="M250 62 q9 -11 18 -1.5 q9 -11 18 -1.5" strokeWidth="2.6" style={{ animation: 'gullFly 5s ease-in-out 0s infinite' }}></path>
      <path d="M470 44 q8 -9.5 16 -1.3 q8 -9.5 16 -1.3" strokeWidth="2.4" style={{ animation: 'gullFlyB 6s ease-in-out .7s infinite' }}></path>
      <path d="M980 56 q9 -11 18 -1.5 q9 -11 18 -1.5" strokeWidth="2.6" style={{ animation: 'gullFly 5.6s ease-in-out 1.5s infinite' }}></path>
      <path d="M1180 40 q7.5 -9 15 -1.2 q7.5 -9 15 -1.2" strokeWidth="2.2" style={{ animation: 'gullFlyB 6.4s ease-in-out 2.2s infinite' }}></path>
    </g>
    <g fill="none" stroke="#7FA6A8" strokeLinecap="round">
      <path d="M560 78 q6.5 -8 13 -1 q6.5 -8 13 -1" strokeWidth="2" style={{ animation: 'gullFly 5.2s ease-in-out 2.8s infinite' }}></path>
      <path d="M840 30 q6 -7.2 12 -1 q6 -7.2 12 -1" strokeWidth="1.9" style={{ animation: 'gullFlyB 6.8s ease-in-out 1s infinite' }}></path>
      <path d="M1320 66 q7 -8.5 14 -1.1 q7 -8.5 14 -1.1" strokeWidth="2.1" style={{ animation: 'gullFly 5.8s ease-in-out .4s infinite' }}></path>
    </g>
    <g fill="#3A6672" opacity="0.42"><rect x="-20" y="80" width="110" height="140"></rect><rect x="130" y="100" width="92" height="120"></rect><rect x="250" y="70" width="82" height="150"></rect><rect x="420" y="100" width="96" height="120"></rect><rect x="560" y="80" width="120" height="140"></rect><rect x="700" y="70" width="82" height="150"></rect><rect x="840" y="88" width="100" height="132"></rect><rect x="1000" y="74" width="120" height="146"></rect><rect x="1180" y="100" width="112" height="120"></rect><rect x="1300" y="70" width="132" height="150"></rect></g>
    <g fill="#2C505C" opacity="0.5"><rect x="62" y="124" width="46" height="96"></rect><rect x="210" y="136" width="44" height="84"></rect><rect x="500" y="128" width="46" height="92"></rect><rect x="880" y="122" width="44" height="98"></rect></g>
    <g fill="#1B3742"><rect x="0" y="212" width="1440" height="8"></rect><rect x="24" y="104" width="50" height="116"></rect><rect x="92" y="128" width="46" height="92"></rect><rect x="158" y="90" width="38" height="130"></rect><rect x="220" y="134" width="38" height="86"></rect><rect x="476" y="116" width="40" height="104"></rect><rect x="558" y="138" width="44" height="82"></rect><rect x="848" y="108" width="40" height="112"></rect></g>
    <g fill="#35606E"><rect x="32" y="115" width="7" height="11"></rect><rect x="46" y="115" width="7" height="11"></rect><rect x="60" y="115" width="7" height="11"></rect><rect x="32" y="134" width="7" height="11"></rect><rect x="46" y="134" width="7" height="11"></rect><rect x="60" y="134" width="7" height="11"></rect><rect x="32" y="153" width="7" height="11"></rect><rect x="46" y="153" width="7" height="11"></rect><rect x="60" y="153" width="7" height="11"></rect><rect x="32" y="172" width="7" height="11"></rect><rect x="46" y="172" width="7" height="11"></rect><rect x="60" y="172" width="7" height="11"></rect><rect x="105" y="139" width="7" height="11"></rect><rect x="119" y="139" width="7" height="11"></rect><rect x="105" y="158" width="7" height="11"></rect><rect x="119" y="158" width="7" height="11"></rect><rect x="105" y="177" width="7" height="11"></rect><rect x="119" y="177" width="7" height="11"></rect><rect x="167" y="101" width="7" height="11"></rect><rect x="181" y="101" width="7" height="11"></rect><rect x="167" y="120" width="7" height="11"></rect><rect x="181" y="120" width="7" height="11"></rect><rect x="167" y="139" width="7" height="11"></rect><rect x="181" y="139" width="7" height="11"></rect><rect x="167" y="158" width="7" height="11"></rect><rect x="181" y="158" width="7" height="11"></rect><rect x="167" y="177" width="7" height="11"></rect><rect x="181" y="177" width="7" height="11"></rect><rect x="229" y="145" width="7" height="11"></rect><rect x="243" y="145" width="7" height="11"></rect><rect x="229" y="164" width="7" height="11"></rect><rect x="243" y="164" width="7" height="11"></rect><rect x="229" y="183" width="7" height="11"></rect><rect x="243" y="183" width="7" height="11"></rect><rect x="486" y="127" width="7" height="11"></rect><rect x="500" y="127" width="7" height="11"></rect><rect x="486" y="146" width="7" height="11"></rect><rect x="500" y="146" width="7" height="11"></rect><rect x="486" y="165" width="7" height="11"></rect><rect x="500" y="165" width="7" height="11"></rect><rect x="486" y="184" width="7" height="11"></rect><rect x="500" y="184" width="7" height="11"></rect><rect x="570" y="149" width="7" height="11"></rect><rect x="584" y="149" width="7" height="11"></rect><rect x="570" y="168" width="7" height="11"></rect><rect x="584" y="168" width="7" height="11"></rect><rect x="858" y="119" width="7" height="11"></rect><rect x="872" y="119" width="7" height="11"></rect><rect x="858" y="138" width="7" height="11"></rect><rect x="872" y="138" width="7" height="11"></rect><rect x="858" y="157" width="7" height="11"></rect><rect x="872" y="157" width="7" height="11"></rect><rect x="858" y="176" width="7" height="11"></rect><rect x="872" y="176" width="7" height="11"></rect></g>
    <g fill="#CFE9B4"><rect x="32" y="115" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 0s infinite' }}></rect><rect x="46" y="153" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 1.8s infinite' }}></rect><rect x="105" y="139" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 0s infinite' }}></rect><rect x="119" y="177" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 1.8s infinite' }}></rect><rect x="167" y="101" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 0s infinite' }}></rect><rect x="181" y="139" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 1.8s infinite' }}></rect><rect x="229" y="145" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 0s infinite' }}></rect><rect x="243" y="183" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 1.8s infinite' }}></rect><rect x="486" y="127" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 0s infinite' }}></rect><rect x="500" y="165" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 1.8s infinite' }}></rect><rect x="570" y="149" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 0s infinite' }}></rect><rect x="858" y="119" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 0s infinite' }}></rect><rect x="872" y="157" width="7" height="11" style={{ animation: 'twinkleWin 4s ease-in-out 1.8s infinite' }}></rect></g>
    {/* Galata Tower */}
    <g fill="#1B3742">
      <path d="M360 118 L408 118 L411 220 L357 220 Z"></path>
      <rect x="354" y="100" width="60" height="18"></rect>
      <rect x="350" y="96" width="68" height="5" rx="1.5"></rect>
      <polygon points="384,54 419,97 349,97"></polygon>
    </g>
    {/* finial: thin rod + sphere + pointed tip (as in the photo) */}
    <g fill="#1B3742">
      <circle cx="384" cy="52" r="3.3"></circle>
      <rect x="383.1" y="40" width="1.8" height="12"></rect>
      <circle cx="384" cy="39" r="1.8"></circle>
      <polygon points="384,34 383,39 385,39"></polygon>
    </g>
    <g fill="#35606E">
      <path d="M363 116 L363 109 A3 3 0 0 1 369 109 L369 116 Z"></path>
      <path d="M372 116 L372 109 A3 3 0 0 1 378 109 L378 116 Z"></path>
      <path d="M381 116 L381 109 A3 3 0 0 1 387 109 L387 116 Z"></path>
      <path d="M390 116 L390 109 A3 3 0 0 1 396 109 L396 116 Z"></path>
      <path d="M399 116 L399 109 A3 3 0 0 1 405 109 L405 116 Z"></path>
      <rect x="365" y="150" width="5" height="10"></rect><rect x="381" y="150" width="5" height="10"></rect><rect x="397" y="150" width="5" height="10"></rect>
      <rect x="365" y="184" width="5" height="10"></rect><rect x="397" y="184" width="5" height="10"></rect>
    </g>
    <g fill="#CFE9B4">
      <path d="M372 116 L372 109 A3 3 0 0 1 378 109 L378 116 Z" style={{ animation: 'twinkleWin 4s ease-in-out 1.5s infinite' }}></path>
      <rect x="381" y="184" width="5" height="10" style={{ animation: 'twinkleWin 4s ease-in-out .9s infinite' }}></rect>
    </g>
    <g fill="#1B3742">
      <rect x="648" y="180" width="132" height="40"></rect>
      <path d="M632 190 a22 26 0 0 1 44 0z"></path><path d="M752 190 a22 26 0 0 1 44 0z"></path>
      <path d="M656 182 a58 66 0 0 1 116 0z"></path>
      <ellipse cx="714" cy="111" rx="4" ry="5"></ellipse><rect x="713" y="90" width="2" height="22"></rect><circle cx="714" cy="103" r="3"></circle><circle cx="714" cy="97" r="2.2"></circle><circle cx="714" cy="92" r="1.5"></circle><polygon points="714,85 712.7,92 715.3,92"></polygon>
      <g><rect x="640" y="92" width="8" height="128"></rect><polygon points="638,92 650,92 644,70"></polygon><rect x="637" y="132" width="14" height="5"></rect></g>
      <g><rect x="673.5" y="64" width="9" height="156"></rect><polygon points="671.5,64 684.5,64 678,42"></polygon><rect x="669.5" y="112" width="17" height="6"></rect></g>
      <g><rect x="745.5" y="64" width="9" height="156"></rect><polygon points="743.5,64 756.5,64 750,42"></polygon><rect x="741.5" y="112" width="17" height="6"></rect></g>
      <g><rect x="780" y="92" width="8" height="128"></rect><polygon points="778,92 790,92 784,70"></polygon><rect x="777" y="132" width="14" height="5"></rect></g>
    </g>
    <g fill="#1B3742" stroke="#1B3742">
      <rect x="952" y="149" width="488" height="5" stroke="none"></rect>
      <g stroke="none">
        <rect x="1082" y="44" width="10" height="176"></rect><rect x="1102" y="44" width="10" height="176"></rect>
        <rect x="1079" y="80" width="36" height="7"></rect><rect x="1079" y="112" width="36" height="7"></rect>
        <rect x="1288" y="44" width="10" height="176"></rect><rect x="1308" y="44" width="10" height="176"></rect>
        <rect x="1285" y="80" width="36" height="7"></rect><rect x="1285" y="112" width="36" height="7"></rect>
      </g>
      <path d="M958 149 Q1022 98 1097 54" fill="none" strokeWidth="2.6"></path>
      <path d="M1097 54 Q1200 116 1303 54" fill="none" strokeWidth="2.6"></path>
      <path d="M1303 54 Q1372 100 1440 144" fill="none" strokeWidth="2.6"></path>
      <g strokeWidth="1.2">
        <line x1="1128" y1="72" x2="1128" y2="149"></line><line x1="1163" y1="84" x2="1163" y2="149"></line><line x1="1200" y1="88" x2="1200" y2="149"></line><line x1="1237" y1="84" x2="1237" y2="149"></line><line x1="1272" y1="72" x2="1272" y2="149"></line>
        <line x1="1030" y1="92" x2="1030" y2="149"></line><line x1="1065" y1="74" x2="1065" y2="149"></line><line x1="1335" y1="74" x2="1335" y2="149"></line><line x1="1370" y1="92" x2="1370" y2="149"></line>
      </g>
    </g>
    </svg>
  )
}
