export function StackArt() {
  return (
    <svg className="art" viewBox="0 0 442 218" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="top" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#e0fff0" />
        </linearGradient>
        <linearGradient id="mint" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#9aedc7" />
          <stop offset="1" stopColor="#49cb9d" />
        </linearGradient>
        <linearGradient id="dark" x1="0" x2="1" y1="0" y2=".5">
          <stop stopColor="#237564" />
          <stop offset="1" stopColor="#0d443d" />
        </linearGradient>
        <pattern id="grid" width="56" height="28" patternUnits="userSpaceOnUse">
          <path d="M0 0 56 28M0 28 56 0" stroke="#92ceb8" strokeWidth=".65" opacity=".6" />
        </pattern>
        <pattern id="points" width="11" height="11" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#148465" opacity=".26" />
        </pattern>
        <radialGradient id="fog">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="fade">
          <ellipse cx="244" cy="131" rx="236" ry="144" fill="url(#fog)" />
        </mask>
        <filter id="shadow" x="-60%" y="-70%" width="220%" height="260%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <g mask="url(#fade)">
        <rect width="442" height="218" fill="url(#grid)" />
        <rect width="442" height="218" fill="url(#points)" />
      </g>
      <g stroke="#77bda6" strokeWidth=".9" strokeDasharray="3 4">
        <path d="M60 116 242 206 417 119M92 159V74L220 10l135 67v74M249 15l140 70v53l-141 70M122 44v94l117 58" />
      </g>
      <g stroke="#66b19a">
        <path d="M64 82h10m-5-5v10M133 26h10m-5-5v10M362 44h10m-5-5v10M341 179h10m-5-5v10M85 148h10m-5-5v10" />
      </g>
      <g fill="#eafff6" stroke="#44a988">
        <circle cx="92" cy="74" r="3" />
        <circle cx="389" cy="138" r="3" />
        <circle cx="122" cy="138" r="3" />
      </g>
      <path d="M115 144 227 91 357 150 250 208Z" fill="#14604c" opacity=".29" filter="url(#shadow)" />
      {['url(#dark)', 'url(#mint)', 'url(#top)'].map((fill, i) => (
        <g key={i} transform={'matrix(.91 .45 -.91 .45 218 ' + (84 - i * 33) + ')'}>
          <rect
            x="4"
            y="4"
            width="150"
            height="120"
            rx="10"
            fill={['#092e29', '#219877', '#7ab9a4'][i]}
            stroke="#206d5d"
            strokeWidth="1.5"
          />
          <rect
            width="150"
            height="120"
            rx="10"
            fill={fill}
            stroke={i === 2 ? '#338875' : '#19755c'}
            strokeWidth="1.5"
          />
          {i === 0 && (
            <g stroke="#62b29d" strokeWidth="1.2">
              <path d="M12 12v96h125V12ZM12 92h125M12 76h125M32 108v-96m20 96V12m20 96V12m20 96V12m20 96V12" />
            </g>
          )}
          {i === 1 && (
            <g fill="#cdfbe4" stroke="#18926d">
              <rect x="12" y="82" width="52" height="26" rx="4" />
              <rect x="70" y="82" width="68" height="26" rx="4" />
              <rect x="12" y="12" width="126" height="63" rx="4" />
            </g>
          )}
          {i === 2 && (
            <>
              <path d="M0 21H150" stroke="#6caa9b" strokeWidth="1.4" />
              {[12, 21, 30].map((x) => (
                <circle key={x} cx={x} cy="11" r="2.6" fill="#418a78" />
              ))}
              <rect x="47" y="8" width="87" height="6" rx="3" fill="#b4e9d8" />
              <rect x="12" y="32" width="126" height="45" rx="4" fill="url(#mint)" stroke="#38977e" />
              <path
                d="M68 45 58 54 68 63M82 45 92 54 82 63M78 42 72 66"
                stroke="#124e41"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="12" y="86" width="40" height="23" rx="3" fill="#297664" />
              <path
                d="M62 88h50M62 97h74M62 105h60"
                stroke="#74b4a1"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </>
          )}
        </g>
      ))}
      <path d="M115 74v67m130-1v65m106-122v60" stroke="#2d8d71" strokeDasharray="3 4" />
      <g
        transform="translate(321 86) rotate(-13)"
        stroke="#f8fffb"
        strokeLinejoin="round"
        strokeWidth="2.4"
      >
        <path d="M0 0v38l9-8 7 15 8-4-7-15h14Z" fill="#133f34" />
      </g>
    </svg>
  )
}
export function Score({ value }: { value: number }) {
  const tone = value >= 80 ? '#0c996a' : value >= 55 ? '#c88023' : '#d05048'
  return (
    <div className="score" aria-label={'Audit score ' + value + ' out of 100'}>
      <svg viewBox="0 0 148 148" fill="none" aria-hidden="true">
        <circle cx="74" cy="74" r="63" stroke="#dceae5" strokeWidth="10" />
        {value > 0 && (
          <circle
            cx="74"
            cy="74"
            r="63"
            stroke={tone}
            strokeWidth="10"
            pathLength="100"
            strokeDasharray={value + ' 100'}
            strokeLinecap="round"
            transform="rotate(-90 74 74)"
          />
        )}
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            d="M74 19v3"
            stroke="#9bb9ad"
            opacity=".75"
            transform={'rotate(' + i * 6 + ' 74 74)'}
          />
        ))}
      </svg>
      <div>
        <strong>{value}</strong>
        <span>Audit score</span>
      </div>
    </div>
  )
}
