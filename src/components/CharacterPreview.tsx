import { useState } from 'react';
import { getOptionMeta, VOTING_CATEGORIES } from '../data/categories';
import type { CategoryId, SelectionMap } from '../types';

const STAGE_BACKDROP_URL = '/src/assets/images/character_stage_backdrop_1797846001510.jpg';

interface CharacterPreviewProps {
  selections: SelectionMap;
  title?: string;
  subtitle?: string;
  compact?: boolean;
  highlightCategory?: CategoryId | null;
  showTraitsList?: boolean;
  modeToggle?: {
    mode: 'community' | 'mine';
    onChange: (mode: 'community' | 'mine') => void;
    mineLabel?: string;
  };
}

const HAIR_PALETTES: Record<string, { main: string; shade: string; shine: string }> = {
  cobalt_blue: { main: '#0055D4', shade: '#003285', shine: '#60A5FA' },
  marigold_gold: { main: '#E59A00', shade: '#A16207', shine: '#FDE047' },
  signal_crimson: { main: '#BE123C', shade: '#7F1D1D', shine: '#FB7185' },
  mint_circuit: { main: '#0F766E', shade: '#115E59', shine: '#5EEAD4' },
  chalk_silver: { main: '#CBD5E1', shade: '#64748B', shine: '#FFFFFF' },
  midnight_plum: { main: '#5B21B6', shade: '#2E1065', shine: '#A78BFA' },
};

const SKIN_TONES: Record<string, { face: string; shade: string; muzzle?: string }> = {
  sky_fox: { face: '#FFF1E0', shade: '#F5C7A0', muzzle: '#FFFFFF' },
  clockwork_bot: { face: '#E2E8F0', shade: '#94A3B8', muzzle: '#0B192C' },
  cyber_cat: { face: '#E0E7FF', shade: '#A5B4FC', muzzle: '#FFFFFF' },
  coastal_kid: { face: '#F6CFA8', shade: '#D9A074' },
  reef_frog: { face: '#34D399', shade: '#059669', muzzle: '#ECFDF5' },
  synth_owl: { face: '#F1F5F9', shade: '#94A3B8', muzzle: '#FEF3C7' },
};

export function CharacterPreview({
  selections,
  title = '即時角色原型',
  subtitle,
  compact = false,
  highlightCategory = null,
  showTraitsList = true,
  modeToggle,
}: CharacterPreviewProps) {
  const [imgError, setImgError] = useState(false);

  const hair = HAIR_PALETTES[selections.hairColor] ?? HAIR_PALETTES.cobalt_blue;
  const skin = SKIN_TONES[selections.type] ?? SKIN_TONES.sky_fox;
  const charType = selections.type;
  const hairstyle = selections.hairstyle;
  const eyes = selections.eyes;
  const clothing = selections.clothing;
  const accessory = selections.accessories;
  const ability = selections.abilities;
  const personality = selections.personality;

  const isBot = charType === 'clockwork_bot';
  const isFox = charType === 'sky_fox';
  const isCat = charType === 'cyber_cat';
  const isFrog = charType === 'reef_frog';
  const isOwl = charType === 'synth_owl';

  return (
    <div className="overflow-hidden rounded-lg border border-[#D4DCE7] bg-white">
      {/* Top Preview Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6ECF4] px-4 py-3">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-[#0B192C] truncate">{title}</h3>
          {subtitle && (
            <p className="text-xs text-[#4B5D73] truncate">{subtitle}</p>
          )}
        </div>

        {modeToggle && (
          <div
            role="group"
            aria-label="預覽來源"
            className="flex items-center rounded-md border border-[#D4DCE7] bg-[#F4F6FA] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => modeToggle.onChange('community')}
              className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                modeToggle.mode === 'community'
                  ? 'bg-[#0B192C] text-white'
                  : 'text-[#4B5D73] hover:text-[#0B192C]'
              }`}
            >
              目前領先
            </button>
            <button
              type="button"
              onClick={() => modeToggle.onChange('mine')}
              className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                modeToggle.mode === 'mine'
                  ? 'bg-[#0055D4] text-white'
                  : 'text-[#4B5D73] hover:text-[#0B192C]'
              }`}
            >
              {modeToggle.mineLabel ?? '我的選票'}
            </button>
          </div>
        )}
      </div>

      {/* Stage Viewport */}
      <div
        className={`relative w-full overflow-hidden bg-[#0B192C] ${
          compact ? 'aspect-[4/3]' : 'aspect-[4/3]'
        }`}
      >
        {!imgError ? (
          <img
            src={STAGE_BACKDROP_URL}
            alt="復古街機藍圖展示舞台與聚光燈轉盤"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-center opacity-95"
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_50%_20%,#1E3A5F_0%,#0B192C_70%)] pixel-grid-bg" />
        )}

        {/* Ground contact shadow on pedestal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 bottom-[19%] h-4 w-36 -translate-x-1/2 rounded-full bg-black/35 blur-[3px]"
        />

        {/* Character SVG centered directly over turntable pedestal */}
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-[12%]">
          <svg
            viewBox="0 0 320 340"
            className="h-[88%] w-auto animate-float-gentle drop-shadow-[0_10px_18px_rgba(0,0,0,0.35)]"
            role="img"
            aria-label={`原創角色 ${getOptionMeta('type', charType)?.name ?? '主角'}，身穿${
              getOptionMeta('clothing', clothing)?.name ?? '服裝'
            }`}
          >
            <defs>
              <linearGradient id="visorGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#0B192C" stopOpacity="0.92" />
              </linearGradient>
              <linearGradient id="prismWing" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.8" />
                <stop offset="50%" stopColor="#60A5FA" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#FDE047" stopOpacity="0.8" />
              </linearGradient>
            </defs>

            {/* ===== ABILITY BACK LAYER ===== */}
            {ability === 'dash_bounce' && (
              <g opacity="0.92">
                <path
                  d="M28 190 L86 178 L42 204 L96 196"
                  fill="none"
                  stroke="#60A5FA"
                  strokeWidth="6"
                  strokeLinecap="square"
                />
                <path
                  d="M236 168 L292 156 L248 182 L298 176"
                  fill="none"
                  stroke="#FDE047"
                  strokeWidth="5"
                  strokeLinecap="square"
                />
                <rect x="44" y="136" width="10" height="10" fill="#60A5FA" />
                <rect x="268" y="122" width="12" height="12" fill="#FDE047" />
              </g>
            )}

            {ability === 'soundwave_grapple' && (
              <g fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" className="origin-center animate-ability-ring">
                <circle cx="160" cy="175" r="98" strokeDasharray="16 12" />
                <circle cx="160" cy="175" r="118" strokeOpacity="0.55" strokeDasharray="8 16" />
              </g>
            )}

            {ability === 'time_rewind' && (
              <g>
                <circle cx="160" cy="168" r="102" fill="none" stroke="#F59E0B" strokeWidth="4" strokeDasharray="14 10" opacity="0.85" />
                <polygon points="88,92 104,76 108,100" fill="#FDE047" />
                <rect x="234" y="96" width="24" height="24" rx="4" fill="#0B192C" stroke="#F59E0B" strokeWidth="3" />
                <line x1="246" y1="108" x2="246" y2="100" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="246" y1="108" x2="253" y2="110" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            )}

            {ability === 'rhythm_overdrive' && (
              <g>
                {[0, 1, 2, 3].map((i) => (
                  <rect
                    key={`l-${i}`}
                    x={36 + i * 11}
                    y={210 - (i % 2 === 0 ? 34 : 18)}
                    width="7"
                    height={i % 2 === 0 ? 34 : 18}
                    fill={i % 2 === 0 ? '#FB7185' : '#FDE047'}
                  />
                ))}
                {[0, 1, 2, 3].map((i) => (
                  <rect
                    key={`r-${i}`}
                    x={244 + i * 11}
                    y={210 - (i % 2 === 1 ? 38 : 22)}
                    width="7"
                    height={i % 2 === 1 ? 38 : 22}
                    fill={i % 2 === 1 ? '#FB7185' : '#FDE047'}
                  />
                ))}
              </g>
            )}

            {ability === 'prism_glide' && (
              <g opacity="0.9">
                <polygon points="118,196 28,128 56,226 122,226" fill="url(#prismWing)" stroke="#FFFFFF" strokeWidth="3" />
                <polygon points="202,196 292,128 264,226 198,226" fill="url(#prismWing)" stroke="#FFFFFF" strokeWidth="3" />
              </g>
            )}

            {ability === 'magnet_pull' && (
              <g fill="none" strokeWidth="6" strokeLinecap="round">
                <path d="M58 148 Q38 175 58 202" stroke="#60A5FA" />
                <path d="M262 148 Q282 175 262 202" stroke="#FB7185" />
                <circle cx="72" cy="126" r="7" fill="#FDE047" />
                <circle cx="248" cy="130" r="6" fill="#FDE047" />
                <circle cx="256" cy="218" r="8" fill="#60A5FA" />
              </g>
            )}

            {/* ===== SPECIES TAIL / CAPE ===== */}
            {isFox && (
              <g>
                <path
                  d="M196 244 C252 248 274 202 256 172 C242 184 226 206 190 220 Z"
                  fill={hair.main}
                  stroke="#0B192C"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path
                  d="M256 172 C249 182 241 190 232 197 L251 205 C262 194 264 182 256 172 Z"
                  fill="#FFFFFF"
                />
              </g>
            )}

            {isCat && (
              <path
                d="M194 248 C240 256 268 232 252 198 C244 186 258 176 264 178"
                fill="none"
                stroke="#0B192C"
                strokeWidth="14"
                strokeLinecap="round"
              />
            )}
            {isCat && (
              <path
                d="M194 248 C240 256 268 232 252 198 C244 186 258 176 264 178"
                fill="none"
                stroke={hair.main}
                strokeWidth="7"
                strokeLinecap="round"
              />
            )}

            {isOwl && (
              <g>
                <path d="M108 190 L68 258 L118 252 Z" fill={hair.shade} stroke="#0B192C" strokeWidth="4" strokeLinejoin="round" />
                <path d="M212 190 L252 258 L202 252 Z" fill={hair.shade} stroke="#0B192C" strokeWidth="4" strokeLinejoin="round" />
              </g>
            )}

            {/* Ribbon Scarf back tail */}
            {accessory === 'ribbon_scarf' && (
              <path
                d="M126 196 C84 202 64 228 48 250 L74 248 L64 268 C94 252 114 234 134 218 Z"
                fill="#BE123C"
                stroke="#0B192C"
                strokeWidth="4"
                strokeLinejoin="round"
              />
            )}

            {/* ===== LEGS & SHOES ===== */}
            <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
              {/* Left leg */}
              <rect x="130" y="254" width="22" height="36" rx="8" fill={isBot ? '#64748B' : isFrog ? '#059669' : '#1E293B'} />
              {/* Right leg */}
              <rect x="168" y="254" width="22" height="36" rx="8" fill={isBot ? '#64748B' : isFrog ? '#059669' : '#1E293B'} />

              {/* Left sneaker */}
              <path d="M116 296 Q116 282 138 282 L154 282 Q158 296 154 306 L116 306 Z" fill="#BE123C" />
              <rect x="116" y="299" width="40" height="8" rx="3" fill="#FFFFFF" />
              <line x1="126" y1="286" x2="146" y2="294" stroke="#FFFFFF" strokeWidth="3.5" />

              {/* Right sneaker */}
              <path d="M166 282 L182 282 Q204 282 204 296 L204 306 L166 306 Z" fill="#BE123C" />
              <rect x="164" y="299" width="40" height="8" rx="3" fill="#FFFFFF" />
              <line x1="174" y1="294" x2="194" y2="286" stroke="#FFFFFF" strokeWidth="3.5" />
            </g>

            {/* ===== HAIR BACK LAYER ===== */}
            {hairstyle === 'twin_rockets' && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <path d="M98 106 L52 128 L66 156 L50 176 L104 152 Z" fill={hair.main} />
                <path d="M222 106 L268 128 L254 156 L270 176 L216 152 Z" fill={hair.main} />
                <rect x="92" y="108" width="12" height="22" rx="4" fill="#FDE047" />
                <rect x="216" y="108" width="12" height="22" rx="4" fill="#FDE047" />
              </g>
            )}
            {hairstyle === 'braided_runner' && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <path d="M206 122 C240 132 256 164 246 212 C230 198 220 172 198 158 Z" fill={hair.main} />
                <rect x="228" y="160" width="16" height="8" rx="3" fill="#FDE047" />
                <rect x="234" y="182" width="14" height="8" rx="3" fill="#0055D4" />
              </g>
            )}
            {hairstyle === 'wind_bob' && (
              <path
                d="M94 128 C84 166 86 196 108 202 L212 196 C234 188 232 160 226 126 Z"
                fill={hair.shade}
                stroke="#0B192C"
                strokeWidth="4"
                strokeLinejoin="round"
              />
            )}

            {/* ===== TORSO & CLOTHING ===== */}
            <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
              {/* Arms */}
              <path
                d={
                  personality === 'bold_optimist'
                    ? 'M116 202 L78 168 L90 156 L124 190 Z'
                    : 'M116 200 L88 232 L104 244 L126 216 Z'
                }
                fill={
                  clothing === 'tracksuit_bomber'
                    ? '#FFFFFF'
                    : clothing === 'retro_racing'
                    ? '#BE123C'
                    : clothing === 'harbor_pilot'
                    ? '#1E293B'
                    : clothing === 'arcade_hoodie'
                    ? '#0F766E'
                    : clothing === 'workshop_overalls'
                    ? '#F8FAFC'
                    : '#0284C7'
                }
              />
              <path
                d="M204 200 L232 232 L216 244 L194 216 Z"
                fill={
                  clothing === 'tracksuit_bomber'
                    ? '#FFFFFF'
                    : clothing === 'retro_racing'
                    ? '#BE123C'
                    : clothing === 'harbor_pilot'
                    ? '#1E293B'
                    : clothing === 'arcade_hoodie'
                    ? '#0F766E'
                    : clothing === 'workshop_overalls'
                    ? '#F8FAFC'
                    : '#0284C7'
                }
              />

              {/* Hands / Gloves */}
              <circle
                cx={personality === 'bold_optimist' ? 84 : 96}
                cy={personality === 'bold_optimist' ? 162 : 238}
                r="13"
                fill={isBot ? '#94A3B8' : '#FFFFFF'}
              />
              <circle cx="224" cy="238" r="13" fill={isBot ? '#94A3B8' : '#FFFFFF'} />

              {/* Chrono Wristband */}
              {accessory === 'utility_wristband' && (
                <rect x="206" y="216" width="22" height="12" rx="3" fill="#0F7653" />
              )}

              {/* Torso Outfit */}
              {clothing === 'tracksuit_bomber' && (
                <g>
                  <path d="M114 190 L206 190 L214 258 L106 258 Z" fill="#0055D4" />
                  <path d="M150 190 L170 190 L170 258 L150 258 Z" fill="#FFFFFF" />
                  <rect x="106" y="246" width="108" height="12" rx="3" fill="#0B192C" />
                  <rect x="132" y="210" width="12" height="12" fill="#FDE047" stroke="none" />
                </g>
              )}

              {clothing === 'retro_racing' && (
                <g>
                  <path d="M116 190 L204 190 L210 258 L110 258 Z" fill="#BE123C" />
                  <path d="M146 190 L174 190 L174 258 L146 258 Z" fill="#F8FAFC" />
                  <rect x="116" y="224" width="88" height="10" fill="#0B192C" stroke="none" />
                  <rect x="120" y="224" width="10" height="10" fill="#FFFFFF" stroke="none" />
                  <rect x="140" y="224" width="10" height="10" fill="#FFFFFF" stroke="none" />
                  <rect x="160" y="224" width="10" height="10" fill="#FFFFFF" stroke="none" />
                  <rect x="180" y="224" width="10" height="10" fill="#FFFFFF" stroke="none" />
                </g>
              )}

              {clothing === 'harbor_pilot' && (
                <g>
                  <path d="M112 190 L208 190 L214 254 L106 254 Z" fill="#1E293B" />
                  <polygon points="160,192 140,224 180,224" fill="#E2E8F0" />
                  <line x1="126" y1="218" x2="146" y2="218" stroke="#D99000" strokeWidth="5" />
                  <line x1="174" y1="218" x2="194" y2="218" stroke="#D99000" strokeWidth="5" />
                  <rect x="106" y="242" width="108" height="12" rx="3" fill="#D99000" />
                </g>
              )}

              {clothing === 'arcade_hoodie' && (
                <g>
                  <path d="M112 190 L208 190 L214 260 L106 260 Z" fill="#0F766E" />
                  <polygon points="130,214 160,234 190,214 190,228 160,248 130,228" fill="#FDE047" stroke="none" />
                  <line x1="146" y1="192" x2="146" y2="216" stroke="#FFFFFF" strokeWidth="3.5" />
                  <line x1="174" y1="192" x2="174" y2="216" stroke="#FFFFFF" strokeWidth="3.5" />
                </g>
              )}

              {clothing === 'workshop_overalls' && (
                <g>
                  <path d="M114 190 L206 190 L212 258 L108 258 Z" fill="#F8FAFC" />
                  <path d="M124 190 L142 190 L142 222 L178 222 L178 190 L196 190 L196 258 L124 258 Z" fill="#334155" />
                  <circle cx="133" cy="216" r="5" fill="#F59E0B" stroke="none" />
                  <circle cx="187" cy="216" r="5" fill="#F59E0B" stroke="none" />
                  <rect x="144" y="230" width="32" height="18" rx="3" fill="#475569" />
                </g>
              )}

              {clothing === 'windbreaker_poncho' && (
                <g>
                  <polygon points="160,184 82,254 238,254" fill="#0284C7" />
                  <polygon points="160,184 114,254 206,254" fill="#38BDF8" />
                  <line x1="88" y1="246" x2="232" y2="246" stroke="#E0F2FE" strokeWidth="5" />
                </g>
              )}

              {/* Mini Messenger Satchel */}
              {accessory === 'messenger_satchel' && (
                <g>
                  <line x1="120" y1="192" x2="196" y2="250" stroke="#78350F" strokeWidth="8" />
                  <rect x="180" y="236" width="32" height="26" rx="5" fill="#92400E" />
                  <rect x="192" y="245" width="8" height="7" rx="1" fill="#FDE047" stroke="none" />
                </g>
              )}

              {/* Ribbon Scarf Collar */}
              {accessory === 'ribbon_scarf' && (
                <rect x="116" y="182" width="88" height="20" rx="10" fill="#BE123C" />
              )}
            </g>

            {/* ===== EARS & SPECIES HEADGEAR ===== */}
            {isFox && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <polygon points="98,108 76,34 142,84" fill={hair.main} />
                <polygon points="104,96 90,54 130,86" fill="#FFF1E0" stroke="none" />
                <polygon points="222,108 244,34 178,84" fill={hair.main} />
                <polygon points="216,96 230,54 190,86" fill="#FFF1E0" stroke="none" />
              </g>
            )}

            {isCat && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <polygon points="102,110 88,52 140,86" fill={hair.main} />
                <polygon points="106,96 98,66 126,86" fill="#F97316" stroke="none" />
                <polygon points="218,110 232,52 180,86" fill={hair.main} />
                <polygon points="214,96 222,66 194,86" fill="#F97316" stroke="none" />
              </g>
            )}

            {isBot && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <line x1="160" y1="68" x2="160" y2="38" strokeWidth="5" />
                <circle cx="160" cy="34" r="9" fill="#FDE047" />
                <rect x="78" y="122" width="18" height="34" rx="6" fill="#475569" />
                <rect x="224" y="122" width="18" height="34" rx="6" fill="#475569" />
              </g>
            )}

            {isFrog && (
              <g stroke="#0B192C" strokeWidth="4">
                <circle cx="114" cy="84" r="24" fill="#34D399" />
                <circle cx="206" cy="84" r="24" fill="#34D399" />
              </g>
            )}

            {isOwl && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <polygon points="98,96 86,58 134,82" fill="#334155" />
                <polygon points="222,96 234,58 186,82" fill="#334155" />
              </g>
            )}

            {/* ===== HEAD BASE ===== */}
            <g stroke="#0B192C" strokeWidth="4">
              {isBot ? (
                <rect x="92" y="72" width="136" height="122" rx="34" fill={skin.face} />
              ) : (
                <ellipse cx="160" cy="134" rx="66" ry="60" fill={skin.face} />
              )}

              {/* Optional muzzle/faceplate */}
              {isFox && (
                <path d="M104 146 Q160 124 216 146 Q216 188 160 192 Q104 188 104 146 Z" fill="#FFFFFF" stroke="none" />
              )}
              {isCat && (
                <ellipse cx="160" cy="164" rx="38" ry="24" fill="#FFFFFF" stroke="none" />
              )}
              {isFrog && (
                <ellipse cx="160" cy="168" rx="44" ry="20" fill="#ECFDF5" stroke="none" />
              )}
              {isOwl && (
                <g stroke="none" fill="#FEF3C7">
                  <circle cx="136" cy="138" r="26" />
                  <circle cx="184" cy="138" r="26" />
                </g>
              )}
              {isBot && (
                <rect x="108" y="96" width="104" height="72" rx="18" fill="#0B192C" />
              )}
            </g>

            {/* Human ears */}
            {charType === 'coastal_kid' && (
              <g stroke="#0B192C" strokeWidth="4">
                <circle cx="94" cy="142" r="11" fill={skin.face} />
                <circle cx="226" cy="142" r="11" fill={skin.face} />
              </g>
            )}

            {/* ===== EYES ===== */}
            {eyes === 'determined_diamond' && (
              <g>
                <rect x="122" y="122" width="24" height="30" rx="10" fill={isBot ? '#38BDF8' : '#FFFFFF'} stroke="#0B192C" strokeWidth="3.5" />
                <rect x="174" y="122" width="24" height="30" rx="10" fill={isBot ? '#38BDF8' : '#FFFFFF'} stroke="#0B192C" strokeWidth="3.5" />
                <ellipse cx="136" cy="137" rx="7" ry="10" fill="#0B192C" />
                <ellipse cx="184" cy="137" rx="7" ry="10" fill="#0B192C" />
                <polygon points="136,128 140,133 136,138 132,133" fill="#FFFFFF" />
                <polygon points="184,128 188,133 184,138 180,133" fill="#FFFFFF" />
              </g>
            )}

            {eyes === 'retro_visor' && (
              <g>
                <rect x="110" y="118" width="100" height="34" rx="12" fill="url(#visorGrad)" stroke="#0B192C" strokeWidth="4" />
                <rect x="128" y="128" width="12" height="14" fill="#FDE047" />
                <rect x="180" y="128" width="12" height="14" fill="#FDE047" />
                <line x1="118" y1="126" x2="146" y2="122" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.6" strokeLinecap="round" />
              </g>
            )}

            {eyes === 'amber_spark' && (
              <g>
                <ellipse cx="134" cy="136" rx="13" ry="15" fill="#D99000" stroke="#0B192C" strokeWidth="3.5" />
                <ellipse cx="186" cy="136" rx="13" ry="15" fill="#D99000" stroke="#0B192C" strokeWidth="3.5" />
                <circle cx="136" cy="138" r="6" fill="#0B192C" />
                <circle cx="184" cy="138" r="6" fill="#0B192C" />
                <circle cx="131" cy="130" r="4" fill="#FEF08A" />
                <circle cx="189" cy="130" r="4" fill="#FEF08A" />
              </g>
            )}

            {eyes === 'playful_crescent' && (
              <g fill="none" stroke={isBot ? '#38BDF8' : '#0B192C'} strokeWidth="6" strokeLinecap="round">
                <path d="M120 140 Q134 122 148 140" />
                <path d="M172 140 Q186 122 200 140" />
              </g>
            )}

            {eyes === 'calm_horizon' && (
              <g>
                <rect x="120" y="130" width="26" height="16" rx="6" fill="#FFFFFF" stroke="#0B192C" strokeWidth="3.5" />
                <rect x="174" y="130" width="26" height="16" rx="6" fill="#FFFFFF" stroke="#0B192C" strokeWidth="3.5" />
                <rect x="131" y="133" width="10" height="11" rx="3" fill="#0B192C" />
                <rect x="179" y="133" width="10" height="11" rx="3" fill="#0B192C" />
                <line x1="116" y1="128" x2="148" y2="128" stroke="#0B192C" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="172" y1="128" x2="204" y2="128" stroke="#0B192C" strokeWidth="4.5" strokeLinecap="round" />
              </g>
            )}

            {eyes === 'starlight_sharp' && (
              <g>
                <circle cx="134" cy="136" r="15" fill="#0F7653" stroke="#0B192C" strokeWidth="3.5" />
                <circle cx="186" cy="136" r="15" fill="#0F7653" stroke="#0B192C" strokeWidth="3.5" />
                <circle cx="134" cy="137" r="7" fill="#0B192C" />
                <circle cx="186" cy="137" r="7" fill="#0B192C" />
                <circle cx="129" cy="130" r="4.5" fill="#FFFFFF" />
                <circle cx="181" cy="130" r="4.5" fill="#FFFFFF" />
                <circle cx="140" cy="143" r="2.2" fill="#A7F3D0" />
                <circle cx="192" cy="143" r="2.2" fill="#A7F3D0" />
              </g>
            )}

            {/* Nose / Beak */}
            {(isFox || isCat) && <polygon points="154,154 166,154 160,162" fill="#0B192C" />}
            {isOwl && <polygon points="152,150 168,150 160,164" fill="#D99000" stroke="#0B192C" strokeWidth="3" />}

            {/* Personality Expression Mouth & Brows */}
            {personality === 'bold_optimist' && (
              <g>
                <path d="M144 168 Q160 184 176 168 Z" fill={isBot ? '#38BDF8' : '#BE123C'} stroke="#0B192C" strokeWidth="3" />
                <line x1="120" y1="112" x2="144" y2="118" stroke="#0B192C" strokeWidth="4" strokeLinecap="round" />
                <line x1="200" y1="112" x2="176" y2="118" stroke="#0B192C" strokeWidth="4" strokeLinecap="round" />
              </g>
            )}
            {personality === 'curious_tinkerer' && (
              <g>
                <path d="M146 170 Q162 178 176 166" fill="none" stroke={isBot ? '#FDE047' : '#0B192C'} strokeWidth="4" strokeLinecap="round" />
                <circle cx="122" cy="156" r="6" fill="#FB7185" opacity="0.35" />
                <circle cx="198" cy="156" r="6" fill="#FB7185" opacity="0.35" />
              </g>
            )}
            {personality === 'cool_strategist' && (
              <path d="M146 170 Q162 170 174 165" fill="none" stroke={isBot ? '#38BDF8' : '#0B192C'} strokeWidth="4" strokeLinecap="round" />
            )}
            {personality === 'cheeky_prankster' && (
              <g>
                <path d="M142 167 Q162 182 178 164" fill="none" stroke={isBot ? '#FDE047' : '#0B192C'} strokeWidth="4" strokeLinecap="round" />
                <line x1="178" y1="164" x2="181" y2="169" stroke={isBot ? '#FDE047' : '#0B192C'} strokeWidth="3.5" strokeLinecap="round" />
              </g>
            )}
            {personality === 'loyal_protector' && (
              <path d="M146 170 Q160 178 174 170" fill="none" stroke={isBot ? '#38BDF8' : '#0B192C'} strokeWidth="4" strokeLinecap="round" />
            )}
            {personality === 'dreamy_explorer' && (
              <circle cx="160" cy="171" r="5" fill="none" stroke={isBot ? '#38BDF8' : '#0B192C'} strokeWidth="3.5" />
            )}

            {/* ===== HAIR FRONT LAYER ===== */}
            {hairstyle === 'spiky_arcade' && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <path
                  d="M90 118 L74 86 L112 92 L126 52 L156 80 L192 50 L204 88 L244 82 L226 118 C194 98 128 96 90 118 Z"
                  fill={hair.main}
                />
                <path d="M132 76 L146 86 L162 72" fill="none" stroke={hair.shine} strokeWidth="5" strokeLinecap="round" />
              </g>
            )}

            {hairstyle === 'twin_rockets' && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <path d="M94 118 C100 68 220 68 226 118 L208 106 L176 116 L160 96 L142 116 L112 106 Z" fill={hair.main} />
                <path d="M126 86 Q160 76 194 86" fill="none" stroke={hair.shine} strokeWidth="5" strokeLinecap="round" />
              </g>
            )}

            {hairstyle === 'wind_bob' && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <path d="M90 124 C92 66 226 66 232 126 C210 110 182 100 144 108 L108 134 Z" fill={hair.main} />
                <path d="M130 88 Q168 78 202 92" fill="none" stroke={hair.shine} strokeWidth="5" strokeLinecap="round" />
              </g>
            )}

            {hairstyle === 'pixel_wave' && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="miter">
                <path
                  d="M94 116 L94 82 L120 82 L120 66 L198 66 L198 82 L226 82 L226 116 L204 116 L204 104 L178 104 L178 114 L144 114 L144 104 L116 104 L116 116 Z"
                  fill={hair.main}
                />
                <rect x="130" y="76" width="38" height="8" fill={hair.shine} stroke="none" />
              </g>
            )}

            {hairstyle === 'braided_runner' && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <path d="M96 116 C100 66 218 66 224 118 C196 98 136 96 96 116 Z" fill={hair.main} />
                <path d="M130 84 Q162 76 196 86" fill="none" stroke={hair.shine} strokeWidth="5" strokeLinecap="round" />
              </g>
            )}

            {hairstyle === 'gravity_mohawk' && (
              <g stroke="#0B192C" strokeWidth="4" strokeLinejoin="round">
                <path d="M128 96 L138 38 L166 56 L186 28 L194 94 Z" fill={hair.main} />
                <path d="M100 106 Q160 88 220 106" fill="none" stroke={hair.main} strokeWidth="14" strokeLinecap="round" />
                <path d="M150 56 L160 72" fill="none" stroke={hair.shine} strokeWidth="5" strokeLinecap="round" />
              </g>
            )}

            {/* ===== HEAD ACCESSORIES ===== */}
            {accessory === 'brass_goggles' && (
              <g stroke="#0B192C" strokeWidth="4">
                <rect x="92" y="88" width="136" height="12" rx="4" fill="#78350F" />
                <circle cx="132" cy="94" r="21" fill="#D99000" />
                <circle cx="132" cy="94" r="13" fill="#38BDF8" />
                <circle cx="188" cy="94" r="21" fill="#D99000" />
                <circle cx="188" cy="94" r="13" fill="#38BDF8" />
                <rect x="151" y="90" width="18" height="9" rx="2" fill="#D99000" />
                <circle cx="127" cy="89" r="3.5" fill="#FFFFFF" stroke="none" />
                <circle cx="183" cy="89" r="3.5" fill="#FFFFFF" stroke="none" />
              </g>
            )}

            {accessory === 'hover_headphones' && (
              <g stroke="#0B192C" strokeWidth="4">
                <path d="M88 134 C86 64 234 64 232 134" fill="none" strokeWidth="10" stroke="#0055D4" />
                <rect x="74" y="114" width="24" height="44" rx="10" fill="#0055D4" />
                <rect x="81" y="124" width="10" height="24" rx="5" fill="#FDE047" stroke="none" />
                <rect x="222" y="114" width="24" height="44" rx="10" fill="#0055D4" />
                <rect x="229" y="124" width="10" height="24" rx="5" fill="#FDE047" stroke="none" />
              </g>
            )}

            {accessory === 'pixel_clip' && (
              <g>
                <rect x="184" y="88" width="10" height="10" fill="#FDE047" stroke="#0B192C" strokeWidth="2.5" />
                <rect x="194" y="78" width="10" height="10" fill="#FDE047" stroke="#0B192C" strokeWidth="2.5" />
                <rect x="204" y="88" width="10" height="10" fill="#FDE047" stroke="#0B192C" strokeWidth="2.5" />
                <rect x="194" y="98" width="10" height="10" fill="#FDE047" stroke="#0B192C" strokeWidth="2.5" />
                <rect x="194" y="88" width="10" height="10" fill="#FFFFFF" stroke="none" />
              </g>
            )}
          </svg>
        </div>

        {/* Minimal caption overlay at bottom of stage */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B192C]/90 via-[#0B192C]/50 to-transparent px-4 pt-8 pb-3">
          <div className="flex items-end justify-between gap-2 text-white">
            <div className="min-w-0">
              <div className="font-display text-base font-bold leading-tight truncate">
                {getOptionMeta('type', selections.type)?.name}
              </div>
              <div className="text-xs text-slate-200 truncate">
                {getOptionMeta('abilities', selections.abilities)?.name} ·{' '}
                {getOptionMeta('personality', selections.personality)?.name}
              </div>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#FDE047] whitespace-nowrap shrink-0">
              8/8 特徵
            </span>
          </div>
        </div>
      </div>

      {/* Unboxed Trait Summary Grid */}
      {showTraitsList && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#E6ECF4] bg-white p-4">
          {VOTING_CATEGORIES.map((cat) => {
            const opt = getOptionMeta(cat.id, selections[cat.id]);
            const isHighlighted = highlightCategory === cat.id;
            return (
              <div
                key={cat.id}
                className={`min-w-0 border-b pb-1.5 transition-colors ${
                  isHighlighted ? 'border-[#0055D4]' : 'border-[#EBF0F7]'
                }`}
              >
                <div className="text-[11px] text-[#4B5D73] truncate">{cat.shortLabel}</div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B192C] truncate">
                  {cat.id === 'hairColor' && opt?.swatchHex && (
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 shrink-0 border border-[#0B192C]/30"
                      style={{ backgroundColor: opt.swatchHex }}
                    />
                  )}
                  <span className="truncate">{opt?.name}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
