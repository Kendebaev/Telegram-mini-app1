/** The sun by day and the moon at night, both struck as a coin in the user's currency. */
export function CoinArt({ night, symbol }: { night: boolean; symbol: string }) {
  const size = symbol.length > 2 ? 26 : symbol.length > 1 ? 34 : 46;
  const [face, edge, light, mark] = night
    ? ['#dfe3fb', '#aab1dc', '#f7f8ff', '#8189bd']
    : ['#ffcb37', '#f2a81d', '#ffe58f', '#c47a00'];
  return (
    <svg viewBox="0 0 112 112" width="100%" height="100%" aria-hidden="true">
      <circle cx="56" cy="56" r="56" fill={edge} />
      <circle cx="54" cy="53" r="53" fill={face} />
      <circle cx="55" cy="55" r="41" fill="none" stroke={edge} strokeWidth="3" />
      <path d="M12 46a43 43 0 0 1 30-33" fill="none" stroke={light} strokeWidth="6" strokeLinecap="round" />
      {night && (
        <g fill={edge} opacity="0.55">
          <circle cx="30" cy="70" r="7" />
          <circle cx="80" cy="33" r="5" />
          <circle cx="74" cy="84" r="4" />
        </g>
      )}
      <text
        x="54"
        y="56"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={size}
        fontWeight="800"
        fill={mark}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {symbol}
      </text>
    </svg>
  );
}
