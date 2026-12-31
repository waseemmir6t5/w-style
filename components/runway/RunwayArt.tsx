import type { PieceKind, RunwayLook } from "./runway-data";

export function RunwayFigure({
  look,
  alt,
}: {
  look: RunwayLook;
  alt?: string;
}) {
  const { art, outfit } = look;
  const longTop = outfit === "kurta";
  const layered = outfit !== "kurta";

  return (
    <svg
      viewBox="0 0 450 800"
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
      focusable="false"
      className="runway-art-figure"
    >
      {alt && <title>{alt}</title>}
      <defs>
        <linearGradient id={`skin-${look.id}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f3c7aa" stopOpacity=".28" />
          <stop offset=".48" stopColor={art.skin} />
          <stop offset="1" stopColor={art.skin} stopOpacity=".78" />
        </linearGradient>
        <linearGradient id={`cloth-${look.id}`} x1="0" x2="1" y1=".15" y2="1">
          <stop offset="0" stopColor={art.top} />
          <stop offset=".58" stopColor={art.top} stopOpacity=".88" />
          <stop offset="1" stopColor={art.layer} stopOpacity=".72" />
        </linearGradient>
        <linearGradient id={`trouser-${look.id}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={art.trousers} stopOpacity=".84" />
          <stop offset=".5" stopColor={art.trousers} />
          <stop offset="1" stopColor={art.trousers} stopOpacity=".68" />
        </linearGradient>
      </defs>
      <g stroke="#191817" strokeOpacity=".13" strokeWidth="2" strokeLinejoin="round">
        <path
          fill={`url(#skin-${look.id})`}
          d="M167 203c-20 8-33 25-42 51l-35 117c-7 24-2 42 13 47 15 4 25-8 31-26l44-106 10-56zm116 0c20 8 33 25 42 51l35 117c7 24 2 42-13 47-15 4-25-8-31-26l-44-106-10-56z"
        />
        <path fill={`url(#skin-${look.id})`} d="M190 156h70v68h-70z" />
        <path fill={art.hair} d="M185 104c0-45 19-69 45-69 33 0 48 28 45 70-12-8-19-23-20-40-18 17-39 24-68 23z" />
        <path
          fill={`url(#skin-${look.id})`}
          d="M184 103c0-34 16-54 45-54s46 19 46 53v25c0 34-18 54-46 54s-45-21-45-54z"
        />
        <path
          fill={art.hair}
          d="M184 105c-2-42 17-72 49-72 26 0 45 20 45 58-19-7-31-23-34-41-13 17-34 27-60 28z"
        />
        <path fill={art.skin} d="M184 119c-10-2-16 6-15 17 1 13 9 22 18 19zm92 0c10-2 16 6 15 17-1 13-9 22-18 19z" />
        <path fill="none" stroke="#30251f" strokeLinecap="round" strokeOpacity=".72" d="M199 112q12-6 24 0m20 0q12-6 24 0" />
        <path fill="#fff" d="M202 125q9-7 17 0-8 8-17 0zm45 0q9-7 17 0-8 8-17 0z" />
        <ellipse cx="210" cy="125" rx="3" ry="4" fill="#332c29" />
        <ellipse cx="255" cy="125" rx="3" ry="4" fill="#332c29" />
        <path fill="none" stroke="#704937" strokeLinecap="round" strokeOpacity=".55" d="M231 128l-5 25 10 2m-15 11q11 6 22 0" />
        <path fill="#a96f61" stroke="none" d="M220 166q12 5 24 0-12 10-24 0z" />
        <path
          fill={`url(#trouser-${look.id})`}
          d="M177 426h96l-5 159-9 169c-1 16-13 25-30 20l-7-3-10-171-8 171c-19 8-34 1-35-16l-8-173z"
        />
        <path
          fill={`url(#cloth-${look.id})`}
          d={longTop
            ? "M166 198q24-26 59-26t59 26l22 252q-76 25-162 0z"
            : "M166 198q24-26 59-26t59 26l19 241q-77 20-156 0z"}
        />
        {layered && (
          <>
            <path
              fill={art.layer}
              d="M168 194q-18 7-29 31l-23 72 24 11 34-48 18-51zm114 0q18 7 29 31l23 72-24 11-34-48-18-51z"
            />
            <path
              fill={art.layer}
              d="M169 196q23-24 56-24t56 24l21 54-23 23-5 158q-48 18-98 0l-5-158-23-23z"
            />
            <path fill="none" stroke="#fff" strokeOpacity=".24" d="m140 292 21 9m149-9-21 9" />
          </>
        )}
        <path
          fill="none"
          stroke={art.accent}
          strokeOpacity=".8"
          strokeWidth="3"
          d={longTop ? "M225 183v252" : "M225 190v218"}
        />
        <path
          fill={`url(#skin-${look.id})`}
          d="M196 744q16 4 22-4l-1 22q-5 15-30 14l-42-2q-9-2-2-10 20-15 53-20zm61 0q16 4 22-4l1 22q4 15 29 14l42-2q9-2 2-10-20-15-53-20z"
        />
        <path fill={art.shoes} d="M145 766q25 4 50-2l18 11q12 8 9 18H130q-7-4 0-13zm136-2q25 6 50 2l15 14q7 9 0 13h-92q-3-10 9-18z" />
        <path fill="none" stroke="#f1eee7" strokeOpacity=".7" strokeLinecap="round" d="M136 773h66m142 0h66" />
        <path fill="none" stroke={art.skin} strokeOpacity=".28" strokeLinecap="round" d="M103 353q12 8 19-2m216 2q-12 8-19-2" />
        <path fill="none" stroke="#fff" strokeOpacity=".32" d="M224 449l-3 285m-48-282 8 122m72-122-8 122" />
        {longTop && <path fill="none" stroke="#191817" strokeOpacity=".18" d="M189 340h72m-69 13h66" />}
      </g>
    </svg>
  );
}

export function PieceArtwork({
  kind,
  tone,
}: {
  kind: PieceKind;
  tone: string;
}) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false" className="runway-art-piece">
      <ellipse cx="48" cy="82" rx="29" ry="5" fill="var(--ink)" opacity=".08" />
      {kind === "jacket" && (
        <path
          d="M29 19 39 14h18l10 5 12 13-9 9-7-7v35H33V39l-7 2-9-9z"
          fill={tone}
          stroke="var(--ink)"
          strokeOpacity=".24"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      {kind === "shirt" && (
        <path
          d="m31 21 9-6h16l9 6 12 10-8 10-7-6v34H34V35l-7 6-8-10z"
          fill={tone}
          stroke="var(--ink)"
          strokeOpacity=".24"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      {kind === "kurta" && (
        <path
          d="m34 18 7-5h14l7 5 9 10-6 7-5-5v42H36V30l-5 5-6-7z"
          fill={tone}
          stroke="var(--ink)"
          strokeOpacity=".24"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      {kind === "trousers" && (
        <path
          d="M28 17h40l-3 30-4 25H48l-4-25-5 25H25l4-25z"
          fill={tone}
          stroke="var(--ink)"
          strokeOpacity=".24"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      {kind === "shoes" && (
        <g fill={tone} stroke="var(--ink)" strokeOpacity=".24" strokeWidth="1.5">
          <path d="M14 56q12 0 19-10l11 6q2 8 13 12 8 3 8 11H15q-6-2-1-8z" />
          <path d="M52 56q12 0 19-10l11 6q2 8 13 12 8 3 8 11H53q-6-2-1-8z" transform="translate(-8 0)" />
        </g>
      )}
    </svg>
  );
}
