import type { CSSProperties } from 'react'

/**
 * Sidebar skyline silhouette (240x220) from the prototype, verbatim:
 * Galata Tower, mosque and suspension bridge with twinkling windows.
 * The static root style matches every prototype usage; `opacity` is the
 * only dynamic binding (sidebar collapse fade).
 */
export function SidebarSkyline({
  opacity = 1,
  style,
}: {
  opacity?: number | string
  style?: CSSProperties
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 220"
      preserveAspectRatio="xMidYMax meet"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 90,
        width: '100%',
        height: 244,
        opacity,
        pointerEvents: 'none',
        WebkitMaskImage: 'linear-gradient(180deg,transparent 0%,#000 18%)',
        maskImage: 'linear-gradient(180deg,transparent 0%,#000 18%)',
        transition: 'opacity .3s ease',
        ...style,
      }}
    >
      {/* distant silhouette (light tone) */}
      <g fill="#C8D8D9">
        <rect x="0" y="156" width="20" height="46"></rect><rect x="24" y="150" width="14" height="52"></rect>
        <rect x="64" y="158" width="16" height="44"></rect><rect x="80" y="150" width="12" height="52"></rect>
        <rect x="150" y="156" width="12" height="46"></rect><rect x="190" y="152" width="16" height="50"></rect><rect x="232" y="158" width="8" height="44"></rect>
      </g>
      {/* near silhouette */}
      <g fill="#AFC5C6">
        <rect x="0" y="199" width="240" height="4"></rect>
        {/* Galata Tower */}
        <path d="M38 150 L60 150 L62 199 L36 199 Z"></path>
        <rect x="34.5" y="142" width="29" height="8" rx="1.5"></rect>
        <rect x="33" y="138.5" width="32" height="3.5" rx="1.5"></rect>
        <polygon points="49,120 65,138 33,138"></polygon>
        <circle cx="49" cy="118" r="2.2"></circle><rect x="48.2" y="110" width="1.6" height="8"></rect><circle cx="49" cy="109" r="1.3"></circle><polygon points="49,105 48.3,109 49.7,109"></polygon>
        <g fill="#DCEBD0">
          <path d="M39.5 150 L39.5 147 A1.5 1.5 0 0 1 42.5 147 L42.5 150 Z"></path>
          <path d="M43.5 150 L43.5 147 A1.5 1.5 0 0 1 46.5 147 L46.5 150 Z"></path>
          <path d="M47.5 150 L47.5 147 A1.5 1.5 0 0 1 50.5 147 L50.5 150 Z" style={{ animation: 'twinkleWin 4s ease-in-out 1.1s infinite' }}></path>
          <path d="M51.5 150 L51.5 147 A1.5 1.5 0 0 1 54.5 147 L54.5 150 Z"></path>
          <path d="M55.5 150 L55.5 147 A1.5 1.5 0 0 1 58.5 147 L58.5 150 Z"></path>
          <rect x="41" y="164" width="3" height="5"></rect><rect x="47" y="164" width="3" height="5" style={{ animation: 'twinkleWin 4s ease-in-out 2.4s infinite' }}></rect><rect x="53" y="164" width="3" height="5"></rect>
          <rect x="41" y="180" width="3" height="5"></rect><rect x="53" y="180" width="3" height="5"></rect>
        </g>
        {/* Mosque */}
        <rect x="100" y="168" width="46" height="31"></rect>
        <path d="M104 170 a19 22 0 0 1 38 0z"></path>
        <path d="M96 178 a8 11 0 0 1 16 0z"></path><path d="M134 178 a8 11 0 0 1 16 0z"></path>
        <ellipse cx="123" cy="145.5" rx="1.8" ry="2.3"></ellipse><rect x="122.5" y="136" width="1" height="10"></rect><circle cx="123" cy="141.5" r="1.5"></circle><circle cx="123" cy="138.5" r="1.1"></circle><polygon points="123,134.5 122.3,138 123.7,138"></polygon>
        <g><rect x="94" y="150" width="4" height="49"></rect><polygon points="92,150 100,150 96,140"></polygon><rect x="93" y="166" width="6" height="3"></rect></g>
        <g><rect x="148" y="150" width="4" height="49"></rect><polygon points="146,150 154,150 150,140"></polygon><rect x="147" y="166" width="6" height="3"></rect></g>
        {/* Suspension bridge */}
        <rect x="156" y="177" width="84" height="4"></rect>
        <rect x="176" y="140" width="5" height="59"></rect><rect x="186" y="140" width="5" height="59"></rect>
        <rect x="214" y="140" width="5" height="59"></rect><rect x="224" y="140" width="5" height="59"></rect>
        <rect x="174" y="150" width="19" height="3"></rect><rect x="212" y="150" width="19" height="3"></rect>
      </g>
      {/* window lights */}
      <g fill="#DCEBD0">
        <rect x="108" y="182" width="4" height="9"></rect><rect x="132" y="182" width="4" height="9" style={{ animation: 'twinkleWin 4s ease-in-out 2s infinite' }}></rect>
      </g>
      {/* bridge cables */}
      <g fill="none" stroke="#AFC5C6" strokeWidth="2">
        <path d="M156 178 Q168 150 178 141"></path><path d="M189 141 Q205 174 216 141"></path><path d="M227 141 Q234 160 240 170"></path>
      </g>
      <g fill="none" stroke="#BFD2D3" strokeWidth="0.8">
        <line x1="164" y1="163" x2="164" y2="178"></line><line x1="171" y1="156" x2="171" y2="178"></line><line x1="196" y1="154" x2="196" y2="178"></line><line x1="205" y1="160" x2="205" y2="178"></line><line x1="233" y1="156" x2="233" y2="181"></line>
      </g>
      {/* gulls */}
      <g fill="none" stroke="#9FB8B9" strokeWidth="1.9" strokeLinecap="round">
        <path d="M36 46 q6 -7 12 -1 q6 -7 12 -1" style={{ animation: 'gull 5s ease-in-out 0s infinite' }}></path>
        <path d="M150 40 q5.5 -6.5 11 -1 q5.5 -6.5 11 -1" style={{ animation: 'gullB 6s ease-in-out 0.8s infinite' }}></path>
        <path d="M96 62 q4.5 -5 9 -.8 q4.5 -5 9 -.8" style={{ animation: 'gull 5.6s ease-in-out 1.6s infinite' }}></path>
      </g>
      <g fill="none" stroke="#AEC4C5" strokeWidth="1.5" strokeLinecap="round">
        <path d="M188 56 q4 -4.6 8 -.7 q4 -4.6 8 -.7" style={{ animation: 'gullB 6.4s ease-in-out 2.3s infinite' }}></path>
        <path d="M72 30 q3.4 -4 6.8 -.6 q3.4 -4 6.8 -.6" style={{ animation: 'gull 5.2s ease-in-out 3s infinite' }}></path>
        <path d="M212 78 q3 -3.6 6 -.5 q3 -3.6 6 -.5" style={{ animation: 'gullB 6s ease-in-out 1.1s infinite' }}></path>
      </g>
    </svg>
  )
}
